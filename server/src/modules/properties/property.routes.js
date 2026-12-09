import { Router } from 'express'
import { z } from 'zod'
import { Property } from '../../models/Property.js'
import { Enquiry } from '../../models/Enquiry.js'
import { SavedProperty } from '../../models/SavedProperty.js'
import { requireAuth, requireRole } from '../../middleware/auth.js'

export const propertyRouter = Router()

const listingSchema = z.object({
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(20).max(4000),
  price: z.coerce.number().min(0).max(100000000000),
  currency: z.literal('NGN').optional(),
  location: z.object({
    country: z.string().default('Nigeria'),
    state: z.string().trim().min(2).max(80),
    city: z.string().trim().min(2).max(80),
    area: z.string().max(80).optional(),
    addressDescription: z.string().max(300).optional()
  }),
  landArea: z.object({
    value: z.coerce.number().min(0.01).max(100000000),
    unit: z.enum(['sqm', 'acre', 'hectare', 'plot'])
  }),
  images: z.array(z.object({
    url: z.string().url(),
    publicId: z.string().optional(),
    caption: z.string().max(120).optional(),
    position: z.number().int().min(0).optional()
  })).max(12).optional()
})

propertyRouter.get('/properties', async (req, res, next) => {
  try {
    const query = z.object({
      keyword: z.string().trim().max(100).optional(),
      state: z.string().trim().max(80).optional(),
      city: z.string().trim().max(80).optional(),
      minPrice: z.coerce.number().min(0).optional(),
      maxPrice: z.coerce.number().min(0).optional(),
      minArea: z.coerce.number().min(0).optional(),
      maxArea: z.coerce.number().min(0).optional(),
      sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(12)
    }).parse(req.query)
    const filter = { moderationStatus: 'published', listingStatus: { $ne: 'archived' } }
    if (query.keyword) filter.$text = { $search: query.keyword }
    if (query.state) filter['location.state'] = query.state
    if (query.city) filter['location.city'] = query.city
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filter.price = {}
      if (query.minPrice !== undefined) filter.price.$gte = query.minPrice
      if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice
    }
    if (query.minArea !== undefined || query.maxArea !== undefined) {
      filter['landArea.value'] = {}
      if (query.minArea !== undefined) filter['landArea.value'].$gte = query.minArea
      if (query.maxArea !== undefined) filter['landArea.value'].$lte = query.maxArea
    }
    const sort = query.sort === 'price_asc' ? { price: 1 } : query.sort === 'price_desc' ? { price: -1 } : { createdAt: -1 }
    const [items, total] = await Promise.all([
      Property.find(filter).populate('owner', 'name avatar').sort(sort).skip((query.page - 1) * query.limit).limit(query.limit),
      Property.countDocuments(filter)
    ])
    res.json({ success: true, data: items, meta: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the filters', details: error.issues } })
    next(error)
  }
})

propertyRouter.post('/properties', requireAuth, async (req, res, next) => {
  try {
    const body = listingSchema.parse(req.body)
    const property = await Property.create({ ...body, owner: req.user.id, moderationStatus: 'draft' })
    res.status(201).json({ success: true, data: property })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

propertyRouter.get('/users/me/properties', requireAuth, async (req, res, next) => {
  try {
    const items = await Property.find({ owner: req.user.id }).sort({ createdAt: -1 })
    res.json({ success: true, data: items, meta: { total: items.length } })
  } catch (error) { next(error) }
})

propertyRouter.get('/properties/:id', async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id).populate('owner', 'name avatar bio location')
    if (!property) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found', details: [] } })
    if (property.moderationStatus !== 'published') {
      if (!req.user?.id || (String(property.owner._id) !== String(req.user.id) && !req.user.roles.some(r => r === 'moderator' || r === 'admin'))) {
        return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found', details: [] } })
      }
    }
    res.json({ success: true, data: property })
  } catch (error) { next(error) }
})

propertyRouter.patch('/properties/:id', requireAuth, async (req, res, next) => {
  try {
    const body = listingSchema.partial().parse(req.body)
    const property = await Property.findById(req.params.id)
    if (!property) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found', details: [] } })
    const isModerator = req.user.roles.some(role => role === 'moderator' || role === 'admin')
    if (String(property.owner) !== String(req.user.id) && !isModerator) return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'You cannot edit this listing', details: [] } })
    if (['title', 'description', 'price', 'location', 'landArea'].some(field => field in body) && property.moderationStatus === 'published') {
      property.moderationStatus = 'pending_review'
      property.reviewNote = 'Changes to key listing facts require re-review.'
    }
    Object.assign(property, body)
    await property.save()
    res.json({ success: true, data: property })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

propertyRouter.post('/properties/:id/submit', requireAuth, async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id)
    if (!property) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found', details: [] } })
    if (String(property.owner) !== String(req.user.id)) return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only the owner can submit this listing', details: [] } })
    property.moderationStatus = 'pending_review'
    await property.save()
    res.json({ success: true, data: property })
  } catch (error) { next(error) }
})

propertyRouter.post('/properties/:id/enquiries', requireAuth, async (req, res, next) => {
  try {
    const body = z.object({ message: z.string().trim().min(10).max(2000) }).parse(req.body)
    const property = await Property.findById(req.params.id)
    if (!property || property.moderationStatus !== 'published' || property.listingStatus !== 'available') return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Listing is not available for enquiry', details: [] } })
    if (String(property.owner) === String(req.user.id)) return res.status(422).json({ success: false, error: { code: 'INVALID_ENQUIRY', message: 'You cannot enquire on your own listing', details: [] } })
    const enquiry = await Enquiry.create({ property: property.id, buyer: req.user.id, seller: property.owner, message: body.message })
    res.status(201).json({ success: true, data: enquiry })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

propertyRouter.delete('/properties/:id', requireAuth, async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id)
    if (!property) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found', details: [] } })
    const isModerator = req.user.roles.some(role => role === 'moderator' || role === 'admin')
    if (String(property.owner) !== String(req.user.id) && !isModerator) return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'You cannot archive this listing', details: [] } })
    property.listingStatus = 'archived'
    await property.save()
    res.status(204).send()
  } catch (error) { next(error) }
})

propertyRouter.get('/enquiries', requireAuth, async (req, res, next) => {
  try {
    const items = await Enquiry.find({ $or: [{ buyer: req.user.id }, { seller: req.user.id }] })
      .populate('property', 'title location price')
      .populate('buyer', 'name')
      .populate('seller', 'name')
      .sort({ createdAt: -1 })
    res.json({ success: true, data: items, meta: { total: items.length } })
  } catch (error) { next(error) }
})

propertyRouter.patch('/enquiries/:id', requireAuth, async (req, res, next) => {
  try {
    const body = z.object({ status: z.enum(['new', 'responded', 'closed', 'spam']).optional(), message: z.string().max(2000).optional() }).parse(req.body)
    const enquiry = await Enquiry.findById(req.params.id)
    if (!enquiry) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Enquiry not found', details: [] } })
    if (![String(enquiry.buyer), String(enquiry.seller)].includes(String(req.user.id))) return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'You cannot access this enquiry', details: [] } })
    if (body.status) enquiry.status = body.status
    if (body.message) {
      if (String(enquiry.seller) !== String(req.user.id)) return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only the seller can respond', details: [] } })
      enquiry.status = 'responded'
    }
    await enquiry.save()
    res.json({ success: true, data: enquiry })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

propertyRouter.post('/properties/:id/save', requireAuth, async (req, res, next) => {
  try {
    await SavedProperty.updateOne(
      { user: req.user.id, property: req.params.id },
      { $setOnInsert: { user: req.user.id, property: req.params.id } },
      { upsert: true }
    )
    res.status(201).json({ success: true, data: { saved: true } })
  } catch (error) { next(error) }
})

propertyRouter.delete('/properties/:id/save', requireAuth, async (req, res, next) => {
  try {
    await SavedProperty.deleteOne({ user: req.user.id, property: req.params.id })
    res.status(204).send()
  } catch (error) { next(error) }
})

propertyRouter.get('/users/me/saved-properties', requireAuth, async (req, res, next) => {
  try {
    const items = await SavedProperty.find({ user: req.user.id }).populate({
      path: 'property',
      populate: { path: 'owner', select: 'name avatar' }
    }).sort({ createdAt: -1 })
    res.json({ success: true, data: items.map(item => item.property).filter(Boolean), meta: { total: items.length } })
  } catch (error) { next(error) }
})
