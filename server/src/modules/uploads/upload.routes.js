import { Router } from 'express'
import multer from 'multer'
import { v2 as cloudinary } from 'cloudinary'
import { requireAuth } from '../../middleware/auth.js'

export const uploadRouter = Router()

const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 12 },
  fileFilter(_req, file, callback) {
    if (!imageTypes.has(file.mimetype)) {
      const error = new Error('Only JPEG, PNG, and WebP images are supported.')
      error.code = 'UNSUPPORTED_IMAGE_TYPE'
      return callback(error)
    }
    callback(null, true)
  }
}).array('images', 12)

function getCloudinaryClient() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) return null

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true
  })
  return cloudinary
}

function uploadImage(client, file) {
  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream({
      folder: 'landconnect/listings',
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
    }, (error, result) => {
      if (error) return reject(error)
      resolve({ url: result.secure_url, publicId: result.public_id })
    })
    stream.end(file.buffer)
  })
}

function parseImages(req, res, next) {
  uploadImages(req, res, error => {
    if (!error) return next()

    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Each image must be 5 MB or smaller.'
      : error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE'
        ? 'Upload no more than 12 images at a time.'
        : error.code === 'UNSUPPORTED_IMAGE_TYPE'
          ? error.message
          : 'The image upload could not be processed.'
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_IMAGE_UPLOAD', message, details: [] }
    })
  })
}

uploadRouter.post('/uploads/images', requireAuth, (req, res, next) => {
  const client = getCloudinaryClient()
  if (!client) {
    return res.status(503).json({
      success: false,
      error: { code: 'IMAGE_STORAGE_NOT_CONFIGURED', message: 'Image uploads are not configured yet.', details: [] }
    })
  }

  parseImages(req, res, async error => {
    if (error) return next(error)
    if (!req.files?.length) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_IMAGE_UPLOAD', message: 'Choose at least one valid image.', details: [] }
      })
    }

    const uploaded = []
    try {
      for (const [position, file] of req.files.entries()) {
        const image = await uploadImage(client, file)
        uploaded.push({ ...image, position })
      }
      return res.status(201).json({ success: true, data: uploaded })
    } catch (error) {
      const cleanup = await Promise.allSettled(uploaded.map(image =>
        client.uploader.destroy(image.publicId, { resource_type: 'image' })
      ))
      cleanup.filter(result => result.status === 'rejected').forEach(result => {
        console.error(`Cloudinary cleanup failed: ${result.reason.message}`)
      })
      return next(error)
    }
  })
})
