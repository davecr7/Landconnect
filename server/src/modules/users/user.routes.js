import { Router } from 'express'
import { z } from 'zod'
import { User } from '../../models/User.js'
import { requireAuth } from '../../middleware/auth.js'

export const userRouter = Router()

userRouter.get('/users/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Profile not found', details: [] } })
    res.json({ success: true, data: {
      id: user.id,
      name: user.name,
      avatar: user.avatar,
      bio: user.bio,
      location: user.location,
      capabilities: user.capabilities,
      createdAt: user.createdAt
    } })
  } catch (error) { next(error) }
})

userRouter.patch('/users/me', requireAuth, async (req, res, next) => {
  try {
    const body = z.object({
      name: z.string().trim().min(2).max(80).optional(),
      avatar: z.string().url().optional().or(z.literal('')),
      bio: z.string().max(500).optional(),
      location: z.object({ state: z.string().max(80).optional(), city: z.string().max(80).optional() }).optional(),
      capabilities: z.array(z.enum(['buyer', 'seller', 'consultant'])).max(3).optional()
    }).parse(req.body)
    Object.assign(req.user, body)
    await req.user.save()
    res.json({ success: true, data: {
      id: req.user.id,
      name: req.user.name,
      avatar: req.user.avatar,
      bio: req.user.bio,
      location: req.user.location,
      capabilities: req.user.capabilities
    } })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

userRouter.delete('/users/me', requireAuth, async (req, res, next) => {
  req.user.accountStatus = 'deactivated'
  await req.user.save()
  res.clearCookie('lc_session')
  res.status(204).send()
})
