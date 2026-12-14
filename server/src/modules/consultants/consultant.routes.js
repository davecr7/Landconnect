import { Router } from 'express'
import { z } from 'zod'
import { ConsultantProfile, ConsultationRequest } from '../../models/Consultant.js'
import { AuditLog } from '../../models/AuditLog.js'
import { requireAuth, requireRole } from '../../middleware/auth.js'

export const consultantRouter = Router()
const publicProfileFields = 'headline biography expertise serviceAreas yearsExperience reviewStatus user'

consultantRouter.get('/consultants', async (req, res, next) => {
  try {
    const expertise = typeof req.query.expertise === 'string' ? req.query.expertise : undefined
    const area = typeof req.query.area === 'string' ? req.query.area : undefined
    const filter = { reviewStatus: 'reviewed' }
    if (expertise) filter.expertise = expertise
    if (area) filter.serviceAreas = area
    const items = await ConsultantProfile.find(filter)
      .select(publicProfileFields)
      .populate('user', 'name avatar location')
    res.json({ success: true, data: items, meta: { total: items.length } })
  } catch (error) { next(error) }
})

consultantRouter.get('/consultants/me/profile', requireAuth, async (req, res, next) => {
  try {
    const profile = await ConsultantProfile.findOne({ user: req.user.id })
    res.json({ success: true, data: profile })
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
      { $set: { ...body, reviewStatus: 'pending', reviewNote: '', reviewedBy: null, reviewedAt: null } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )
    res.status(201).json({ success: true, data: profile })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

consultantRouter.get('/consultants/:id', async (req, res, next) => {
  try {
    const id = z.string().regex(/^[a-f\d]{24}$/i).safeParse(req.params.id)
    if (!id.success) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'The consultant reference is invalid', details: [] } })
    const profile = await ConsultantProfile.findOne({ _id: id.data, reviewStatus: 'reviewed' })
      .select(publicProfileFields)
      .populate('user', 'name avatar location')
    if (!profile) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Consultant not found', details: [] } })
    res.json({ success: true, data: profile })
  } catch (error) { next(error) }
})

consultantRouter.get('/admin/consultants/pending', requireAuth, requireRole('moderator', 'admin'), async (_req, res, next) => {
  try {
    const profiles = await ConsultantProfile.find({ reviewStatus: 'pending' })
      .populate('user', 'name email')
      .sort({ updatedAt: 1 })
      .limit(100)
    res.json({ success: true, data: profiles, meta: { total: profiles.length } })
  } catch (error) { next(error) }
})

consultantRouter.patch('/admin/consultants/:id/review', requireAuth, requireRole('moderator', 'admin'), async (req, res, next) => {
  try {
    const id = z.string().regex(/^[a-f\d]{24}$/i).safeParse(req.params.id)
    if (!id.success) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'The consultant reference is invalid', details: [] } })
    const body = z.object({
      reviewStatus: z.enum(['reviewed', 'rejected']),
      reviewNote: z.string().trim().max(2000).optional()
    }).parse(req.body)
    if (body.reviewStatus === 'rejected' && !body.reviewNote) {
      return res.status(400).json({ success: false, error: { code: 'REVIEW_NOTE_REQUIRED', message: 'Add a note explaining what the consultant should update.', details: [] } })
    }
    const profile = await ConsultantProfile.findById(id.data)
    if (!profile) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Consultant profile not found', details: [] } })
    if (profile.reviewStatus !== 'pending') {
      return res.status(409).json({ success: false, error: { code: 'PROFILE_NOT_REVIEWABLE', message: 'This consultant profile is no longer awaiting review.', details: [] } })
    }
    profile.reviewStatus = body.reviewStatus
    profile.reviewNote = body.reviewNote || ''
    profile.reviewedBy = req.user.id
    profile.reviewedAt = new Date()
    await profile.save()
    await AuditLog.create({
      actor: req.user.id,
      action: 'consultant.profile_reviewed',
      targetType: 'consultant',
      target: profile.id,
      reason: profile.reviewNote,
      metadata: { reviewStatus: profile.reviewStatus }
    })
    res.json({ success: true, data: profile })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the review decision', details: error.issues } })
    next(error)
  }
})

consultantRouter.post('/consultants/:id/requests', requireAuth, async (req, res, next) => {
  try {
    const id = z.string().regex(/^[a-f\d]{24}$/i).safeParse(req.params.id)
    if (!id.success) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'The consultant reference is invalid', details: [] } })
    const body = z.object({
      topic: z.string().trim().min(3).max(120),
      message: z.string().trim().max(3000).optional(),
      preferredContactMethod: z.enum(['in_app', 'email', 'phone']).default('in_app')
    }).parse(req.body)
    const profile = await ConsultantProfile.findById(id.data)
    if (!profile || profile.reviewStatus !== 'reviewed') return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Consultant not found', details: [] } })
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
