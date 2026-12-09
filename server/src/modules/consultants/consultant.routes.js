import { Router } from 'express'
import { z } from 'zod'
import { ConsultantProfile, ConsultationRequest } from '../../models/Consultant.js'
import { requireAuth } from '../../middleware/auth.js'

export const consultantRouter = Router()

consultantRouter.get('/consultants', async (req, res, next) => {
  try {
    const expertise = typeof req.query.expertise === 'string' ? req.query.expertise : undefined
    const area = typeof req.query.area === 'string' ? req.query.area : undefined
    const filter = { reviewStatus: 'reviewed' }
    if (expertise) filter.expertise = expertise
    if (area) filter.serviceAreas = area
    const items = await ConsultantProfile.find(filter).populate('user', 'name avatar location')
    res.json({ success: true, data: items, meta: { total: items.length } })
  } catch (error) { next(error) }
})

consultantRouter.post('/consultants/profile', requireAuth, async (req, res, next) => {
  try {
    const body = z.object({
      headline: z.string().trim().min(5).max(120),
      biography: z.string().trim().max(2000).optional(),
      expertise: z.array(z.string().trim().max(40)).min(1).max(10),
      serviceAreas: z.array(z.string().trim().max(80)).min(1).max(20),
      yearsExperience: z.coerce.number().min(0).max(80)
    }).parse(req.body)
    const profile = await ConsultantProfile.findOneAndUpdate(
      { user: req.user.id },
      { $set: body },
      { upsert: true, new: true, runValidators: true }
    )
    if (profile.reviewStatus === 'not_submitted') profile.reviewStatus = 'pending'
    await profile.save()
    res.status(201).json({ success: true, data: profile })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

consultantRouter.get('/consultants/:id', async (req, res, next) => {
  try {
    const profile = await ConsultantProfile.findById(req.params.id).populate('user', 'name avatar location')
    if (!profile) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Consultant not found', details: [] } })
    res.json({ success: true, data: profile })
  } catch (error) { next(error) }
})

consultantRouter.post('/consultants/:id/requests', requireAuth, async (req, res, next) => {
  try {
    const body = z.object({
      topic: z.string().trim().min(3).max(120),
      message: z.string().trim().max(3000).optional(),
      preferredContactMethod: z.enum(['in_app', 'email', 'phone']).default('in_app')
    }).parse(req.body)
    const profile = await ConsultantProfile.findById(req.params.id)
    if (!profile) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Consultant not found', details: [] } })
    const request = await ConsultationRequest.create({ ...body, requester: req.user.id, consultant: profile.id })
    res.status(201).json({ success: true, data: request })
  } catch (error) { next(error) }
})

consultantRouter.get('/consultation-requests', requireAuth, async (req, res, next) => {
  try {
    const ownProfiles = await ConsultantProfile.find({ user: req.user.id }).select('_id')
    const ids = ownProfiles.map(profile => profile.id)
    const items = await ConsultationRequest.find({ $or: [{ requester: req.user.id }, { consultant: { $in: ids } }] })
      .populate('requester', 'name')
      .sort({ createdAt: -1 })
    res.json({ success: true, data: items, meta: { total: items.length } })
  } catch (error) { next(error) }
})
