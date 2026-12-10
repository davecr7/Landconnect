import { Router } from 'express'
import { z } from 'zod'
import crypto from 'crypto'
import { Report } from '../../models/Report.js'
import { Property } from '../../models/Property.js'
import { User } from '../../models/User.js'
import { AuditLog } from '../../models/AuditLog.js'
import { requireAuth, requireRole } from '../../middleware/auth.js'

export const reportRouter = Router()

reportRouter.post('/reports', requireAuth, async (req, res, next) => {
  try {
    const body = z.object({
      targetType: z.enum(['property', 'post', 'comment', 'user']),
      target: z.string().regex(/^[a-f\d]{24}$/i),
      reason: z.enum(['suspected_fraud', 'misleading_information', 'harassment', 'spam', 'impersonation', 'inappropriate_content', 'other']),
      details: z.string().trim().max(2000).optional()
    }).parse(req.body)
    const report = await Report.create({ ...body, reporter: req.user.id })
    res.status(201).json({ success: true, data: { id: report.id, status: report.status } })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

reportRouter.get('/admin/reports', requireAuth, requireRole('moderator', 'admin'), async (_req, res, next) => {
  try {
    const items = await Report.find().populate('reporter', 'name').sort({ createdAt: -1 })
    res.json({ success: true, data: items, meta: { total: items.length } })
  } catch (error) { next(error) }
})

reportRouter.get('/admin/properties/pending', requireAuth, requireRole('moderator', 'admin'), async (_req, res, next) => {
  try {
    const items = await Property.find({ moderationStatus: 'pending_review' })
      .populate('owner', 'name email')
      .sort({ createdAt: 1 })
    res.json({ success: true, data: items, meta: { total: items.length } })
  } catch (error) { next(error) }
})

reportRouter.patch('/admin/reports/:id', requireAuth, requireRole('moderator', 'admin'), async (req, res, next) => {
  try {
    const body = z.object({ status: z.enum(['open', 'reviewing', 'actioned', 'dismissed']), resolutionNote: z.string().trim().max(2000).optional() }).parse(req.body)
    const report = await Report.findByIdAndUpdate(req.params.id, { $set: body, assignedTo: req.user.id }, { new: true })
    if (!report) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Report not found', details: [] } })
    await AuditLog.create({ actor: req.user.id, action: 'report.resolved', targetType: 'report', target: report.id, reason: body.resolutionNote })
    res.json({ success: true, data: report })
  } catch (error) { next(error) }
})

reportRouter.patch('/admin/properties/:id/review', requireAuth, requireRole('moderator', 'admin'), async (req, res, next) => {
  try {
    const body = z.object({
      moderationStatus: z.enum(['published', 'rejected', 'removed']),
      reviewNote: z.string().trim().max(2000).optional()
    }).parse(req.body)
    const property = await Property.findByIdAndUpdate(req.params.id, { $set: body }, { new: true })
    if (!property) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found', details: [] } })
    await AuditLog.create({ actor: req.user.id, action: 'property.reviewed', targetType: 'property', target: property.id, reason: body.reviewNote })
    res.json({ success: true, data: property })
  } catch (error) { next(error) }
})

reportRouter.patch('/admin/users/:id/status', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const body = z.object({ accountStatus: z.enum(['active', 'suspended', 'deactivated']), reason: z.string().trim().min(3).max(2000) }).parse(req.body)
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { accountStatus: body.accountStatus } }, { new: true })
    if (!user) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found', details: [] } })
    await AuditLog.create({ actor: req.user.id, action: 'user.status_changed', targetType: 'user', target: user.id, reason: body.reason })
    res.json({ success: true, data: { id: user.id, accountStatus: user.accountStatus } })
  } catch (error) { next(error) }
})

reportRouter.get('/admin/audit-logs', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const items = await AuditLog.find().populate('actor', 'name email').sort({ createdAt: -1 }).limit(200)
    res.json({ success: true, data: items, meta: { total: items.length } })
  } catch (error) { next(error) }
})
