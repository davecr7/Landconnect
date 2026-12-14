import { Router } from 'express'
import multer from 'multer'
import { v2 as cloudinary } from 'cloudinary'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { z } from 'zod'
import { Property } from '../../models/Property.js'
import { VerificationRequest } from '../../models/VerificationRequest.js'
import { AuditLog } from '../../models/AuditLog.js'
import { requireAuth, requireRole } from '../../middleware/auth.js'

export const verificationRouter = Router()

const documentTypes = [
  'certificate_of_occupancy',
  'deed_of_assignment',
  'survey_plan',
  'governors_consent',
  'other'
]
const allowedTypes = new Map([
  ['application/pdf', '.pdf'],
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp']
])
const maxDocumentSize = 10 * 1024 * 1024
const maxDocuments = 5

const uploadDocuments = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxDocumentSize, files: maxDocuments },
  fileFilter(_req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase()
    if (allowedTypes.get(file.mimetype) !== extension &&
      !(file.mimetype === 'image/jpeg' && extension === '.jpeg')) {
      const error = new Error('Upload a PDF, JPEG, PNG, or WebP document with a matching file extension.')
      error.code = 'UNSUPPORTED_DOCUMENT_TYPE'
      return callback(error)
    }
    callback(null, true)
  }
}).array('documents', maxDocuments)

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

export function isValidDocumentContent(file) {
  const bytes = file.buffer
  if (file.mimetype === 'application/pdf') return bytes.subarray(0, 5).toString() === '%PDF-'
  if (file.mimetype === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (file.mimetype === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  if (file.mimetype === 'image/webp') return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
  return false
}

function uploadDocument(client, file, requestId) {
  const extension = path.extname(file.originalname).toLowerCase().replace(/^\./, '')
  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream({
      resource_type: 'raw',
      type: 'authenticated',
      folder: 'landconnect/private-verification',
      public_id: `${requestId}_${randomUUID()}.${extension}`,
      use_filename: false
    }, (error, result) => {
      if (error) return reject(error)
      resolve({ publicId: result.public_id, format: result.format || extension })
    })
    stream.end(file.buffer)
  })
}

function parseDocuments(req, res, next) {
  uploadDocuments(req, res, error => {
    if (!error) return next()

    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Each document must be 10 MB or smaller.'
      : error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE'
        ? `Upload no more than ${maxDocuments} documents at a time.`
        : error.code === 'UNSUPPORTED_DOCUMENT_TYPE'
          ? error.message
          : 'The document upload could not be processed.'
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_DOCUMENT_UPLOAD', message, details: [] }
    })
  })
}

function safeDocument(document) {
  return {
    id: document.id || String(document._id),
    documentType: document.documentType,
    originalName: document.originalName,
    mimeType: document.mimeType,
    sizeBytes: document.sizeBytes,
    uploadedAt: document.uploadedAt
  }
}

function safeVerification(request) {
  return {
    id: request.id || String(request._id),
    property: request.property,
    status: request.status,
    submittedAt: request.submittedAt,
    reviewedAt: request.reviewedAt,
    sellerVisibleNotes: request.sellerVisibleNotes,
    documents: request.documents.map(safeDocument)
  }
}

function responseError(res, status, code, message) {
  return res.status(status).json({ success: false, error: { code, message, details: [] } })
}

function isAdmin(user) {
  return user.roles.some(role => role === 'moderator' || role === 'admin')
}

verificationRouter.post('/properties/:id/verification', requireAuth, parseDocuments, async (req, res, next) => {
  let uploaded = []
  let client
  let verificationSaved = false
  try {
    const propertyIdResult = z.string().regex(/^[a-f\d]{24}$/i).safeParse(req.params.id)
    if (!propertyIdResult.success) return responseError(res, 400, 'VALIDATION_ERROR', 'The property reference is invalid.')
    const propertyId = propertyIdResult.data
    if (!req.files?.length) return responseError(res, 400, 'INVALID_DOCUMENT_UPLOAD', 'Choose at least one document.')
    if (req.files.some(file => !isValidDocumentContent(file))) {
      return responseError(res, 400, 'INVALID_DOCUMENT_UPLOAD', 'A document does not match its declared file type.')
    }

    const typesResult = z.array(z.enum(documentTypes)).length(req.files.length).safeParse(
      Array.isArray(req.body.documentTypes) ? req.body.documentTypes : [req.body.documentTypes]
    )
    if (!typesResult.success) return responseError(res, 400, 'VALIDATION_ERROR', 'Choose a valid document type for each uploaded file.')
    const types = typesResult.data
    const property = await Property.findById(propertyId)
    if (!property) return responseError(res, 404, 'NOT_FOUND', 'Property not found.')
    if (String(property.owner) !== String(req.user.id)) {
      return responseError(res, 403, 'FORBIDDEN', 'Only the listing owner can submit documents.')
    }

    let verification = await VerificationRequest.findOne({ property: property.id })
    if (verification && !['more_information_required', 'rejected'].includes(verification.status)) {
      return responseError(res, 409, 'VERIFICATION_ALREADY_SUBMITTED', 'This listing already has a verification request in progress or completed.')
    }

    client = getCloudinaryClient()
    if (!client) return responseError(res, 503, 'DOCUMENT_STORAGE_NOT_CONFIGURED', 'Private document storage is not configured yet.')

    const requestId = verification?.id || randomUUID()
    const newDocuments = []
    for (const [index, file] of req.files.entries()) {
      const stored = await uploadDocument(client, file, requestId)
      uploaded.push(stored)
      newDocuments.push({
        ...stored,
        documentType: types[index],
        originalName: path.basename(file.originalname).slice(0, 200),
        mimeType: file.mimetype,
        sizeBytes: file.size
      })
    }

    if (verification) {
      verification.documents.push(...newDocuments)
      verification.status = 'pending'
      verification.submittedAt = new Date()
      verification.reviewedBy = null
      verification.reviewedAt = null
      verification.sellerVisibleNotes = ''
      await verification.save()
    } else {
      verification = await VerificationRequest.create({
        property: property.id,
        seller: req.user.id,
        documents: newDocuments,
        status: 'pending'
      })
    }
    verificationSaved = true
    property.verificationStatus = 'pending'
    await property.save()
    return res.status(201).json({ success: true, data: safeVerification(verification) })
  } catch (error) {
    if (uploaded.length && client && !verificationSaved) {
      const cleanup = await Promise.allSettled(uploaded.map(document =>
        client.uploader.destroy(document.publicId, { resource_type: 'raw', type: 'authenticated' })
      ))
      cleanup.filter(result => result.status === 'rejected').forEach(result => {
        console.error(`Cloudinary document cleanup failed: ${result.reason.message}`)
      })
    }
    next(error)
  }
})
verificationRouter.get('/users/me/verifications', requireAuth, async (req, res, next) => {
  try {
    const requests = await VerificationRequest.find({ seller: req.user.id })
      .populate('property', 'title location')
      .sort({ submittedAt: -1 })
    res.json({ success: true, data: requests.map(safeVerification), meta: { total: requests.length } })
  } catch (error) { next(error) }
})

verificationRouter.get('/admin/verifications', requireAuth, requireRole('moderator', 'admin'), async (_req, res, next) => {
  try {
    const requests = await VerificationRequest.find({ status: { $in: ['pending', 'under_review'] } })
      .populate('property', 'title location price')
      .populate('seller', 'name email')
      .sort({ submittedAt: 1 })
      .limit(100)
    res.json({ success: true, data: requests.map(request => ({
      ...safeVerification(request),
      seller: request.seller
    })), meta: { total: requests.length } })
  } catch (error) { next(error) }
})

verificationRouter.get('/verifications/:id/documents/:documentId', requireAuth, async (req, res, next) => {
  try {
    const params = z.object({
      id: z.string().regex(/^[a-f\d]{24}$/i),
      documentId: z.string().regex(/^[a-f\d]{24}$/i)
    }).parse(req.params)
    const verification = await VerificationRequest.findById(params.id).select('+documents.publicId')
    if (!verification) return responseError(res, 404, 'NOT_FOUND', 'Verification request not found.')
    if (String(verification.seller) !== String(req.user.id) && !isAdmin(req.user)) {
      return responseError(res, 403, 'FORBIDDEN', 'You cannot access these documents.')
    }
    const document = verification.documents.id(params.documentId)
    if (!document) return responseError(res, 404, 'NOT_FOUND', 'Document not found.')
    const client = getCloudinaryClient()
    if (!client) return responseError(res, 503, 'DOCUMENT_STORAGE_NOT_CONFIGURED', 'Private document storage is not configured yet.')

    const url = client.utils.private_download_url(document.publicId, document.format, {
      resource_type: 'raw',
      type: 'authenticated',
      expires_at: Math.floor(Date.now() / 1000) + 300,
      attachment: true
    })
    res.set('Cache-Control', 'no-store').redirect(302, url)
  } catch (error) {
    if (error instanceof z.ZodError) return responseError(res, 400, 'VALIDATION_ERROR', 'The document reference is invalid.')
    next(error)
  }
})

verificationRouter.patch('/admin/verifications/:id', requireAuth, requireRole('moderator', 'admin'), async (req, res, next) => {
  try {
    const params = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }).parse(req.params)
    const body = z.object({
      status: z.enum(['under_review', 'more_information_required', 'verified', 'rejected']),
      sellerVisibleNotes: z.string().trim().max(2000).optional()
    }).parse(req.body)
    if (['more_information_required', 'rejected'].includes(body.status) && !body.sellerVisibleNotes) {
      return responseError(res, 400, 'REVIEW_NOTE_REQUIRED', 'Add a note for the seller before requesting more information or rejecting the documents.')
    }

    const verification = await VerificationRequest.findById(params.id)
    if (!verification) return responseError(res, 404, 'NOT_FOUND', 'Verification request not found.')
    if (!['pending', 'under_review'].includes(verification.status)) {
      return responseError(res, 409, 'VERIFICATION_NOT_REVIEWABLE', 'This verification request is no longer awaiting review.')
    }

    verification.status = body.status
    verification.reviewedBy = req.user.id
    verification.reviewedAt = new Date()
    verification.sellerVisibleNotes = body.sellerVisibleNotes || ''
    verification.decisionHistory.push({
      status: body.status,
      reviewer: req.user.id,
      sellerVisibleNote: body.sellerVisibleNotes || ''
    })
    await verification.save()
    await Property.updateOne({ _id: verification.property }, { $set: { verificationStatus: body.status } })
    await AuditLog.create({
      actor: req.user.id,
      action: 'property.verification_reviewed',
      targetType: 'verification',
      target: verification.id,
      reason: body.sellerVisibleNotes,
      metadata: { property: String(verification.property), status: body.status }
    })
    res.json({ success: true, data: safeVerification(verification) })
  } catch (error) {
    if (error instanceof z.ZodError) return responseError(res, 400, 'VALIDATION_ERROR', 'Please check the review decision.')
    next(error)
  }
})
