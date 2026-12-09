import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import mongoose from 'mongoose'
import { z } from 'zod'
import { User } from '../../models/User.js'
import { requireAuth } from '../../middleware/auth.js'

export const authRouter = Router()

const publicUser = user => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  bio: user.bio,
  location: user.location,
  capabilities: user.capabilities,
  accountStatus: user.accountStatus,
  createdAt: user.createdAt
})

function issueSession(res, user) {
  const token = jwt.sign({ sub: user.id }, process.env.SESSION_SECRET || 'development-only-secret', { expiresIn: '7d' })
  res.cookie('lc_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  })
}

authRouter.post('/register', async (req, res, next) => {
  try {
    const body = z.object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().email().transform(value => value.toLowerCase()),
      password: z.string().min(8).max(128),
      capabilities: z.array(z.enum(['buyer', 'seller', 'consultant'])).max(3).optional()
    }).parse(req.body)
    const exists = await User.findOne({ email: body.email })
    if (exists) return res.status(409).json({ success: false, error: { code: 'EMAIL_EXISTS', message: 'An account could not be created with those details', details: [] } })
    const user = await User.create({
      name: body.name,
      email: body.email,
      passwordHash: await bcrypt.hash(body.password, 12),
      capabilities: body.capabilities || ['buyer']
    })
    issueSession(res, user)
    res.status(201).json({ success: true, data: publicUser(user) })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

authRouter.post('/login', async (req, res, next) => {
  try {
    const body = z.object({ email: z.string().email(), password: z.string().min(1).max(128) }).parse(req.body)
    const user = await User.findOne({ email: body.email.toLowerCase() }).select('+passwordHash')
    if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
      return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect', details: [] } })
    }
    if (user.accountStatus !== 'active') return res.status(403).json({ success: false, error: { code: 'ACCOUNT_UNAVAILABLE', message: 'This account is unavailable', details: [] } })
    issueSession(res, user)
    res.json({ success: true, data: publicUser(user) })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

authRouter.post('/logout', requireAuth, (_req, res) => {
  res.clearCookie('lc_session')
  res.status(204).send()
})

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, data: publicUser(req.user) })
})

const resetTokens = new mongoose.model('PasswordResetToken', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tokenHash: { type: String, required: true },
  expiresAt: { type: Date, required: true, expires: 0 }
}))

authRouter.post('/forgot-password', async (req, res, next) => {
  try {
    z.object({ email: z.string().email() }).parse(req.body)
    const user = await User.findOne({ email: req.body.email.toLowerCase() })
    if (user) {
      const token = crypto.randomBytes(32).toString('hex')
      await resetTokens.deleteMany({ user: user.id })
      await resetTokens.create({ user: user.id, tokenHash: crypto.createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + 30 * 60 * 1000) })
      if (process.env.NODE_ENV !== 'production') console.info(`Password reset token for development: ${token}`)
    }
    res.json({ success: true, message: 'If an account exists, reset instructions have been sent' })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

authRouter.post('/reset-password', async (req, res, next) => {
  try {
    const body = z.object({ token: z.string().min(32), password: z.string().min(8).max(128) }).parse(req.body)
    const tokenHash = crypto.createHash('sha256').update(body.token).digest('hex')
    const reset = await resetTokens.findOne({ tokenHash, expiresAt: { $gt: new Date() } })
    if (!reset) return res.status(400).json({ success: false, error: { code: 'INVALID_RESET_TOKEN', message: 'This reset link is invalid or has expired', details: [] } })
    const user = await User.findById(reset.user).select('+passwordHash')
    if (!user) return res.status(400).json({ success: false, error: { code: 'INVALID_RESET_TOKEN', message: 'This reset link is invalid or has expired', details: [] } })
    user.passwordHash = await bcrypt.hash(body.password, 12)
    await user.save()
    await resetTokens.deleteMany({ user: user.id })
    res.json({ success: true, message: 'Password has been reset' })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})
