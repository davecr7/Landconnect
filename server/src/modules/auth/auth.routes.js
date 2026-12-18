import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import mongoose from 'mongoose'
import { z } from 'zod'
import { OAuth2Client } from 'google-auth-library'
import { User } from '../../models/User.js'
import { getAllowedOrigins } from '../../config/environment.js'

export const authRouter = Router()

const publicUser = user => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  bio: user.bio,
  location: user.location,
  capabilities: user.capabilities,
  roles: user.roles,
  accountStatus: user.accountStatus,
  createdAt: user.createdAt
})

function issueSession(res, user) {
  const token = jwt.sign({ sub: user.id }, process.env.SESSION_SECRET || 'development-only-secret', { expiresIn: '7d' })
  res.cookie('lc_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
  })
}

function googleOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const callbackUrl = process.env.GOOGLE_CALLBACK_URL ||
    (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5000/api/v1/auth/google/callback')
  if (!clientId || !clientSecret || !callbackUrl) return null
  return { clientId, clientSecret, callbackUrl }
}

function safeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer)
}

function clearGoogleState(res) {
  const options = { path: '/api/v1/auth/google' }
  res.clearCookie('lc_google_state', options)
  res.clearCookie('lc_google_nonce', options)
}

function redirectOAuthError(res, error) {
  const origin = getAllowedOrigins()[0] || 'http://localhost:5173'
  const destination = new URL('/login', origin)
  destination.searchParams.set('oauth_error', error)
  return res.redirect(303, destination.toString())
}

authRouter.get('/google', (req, res) => {
  const config = googleOAuthConfig()
  if (!config) {
    return redirectOAuthError(res, 'not_configured')
  }

  const state = crypto.randomBytes(32).toString('hex')
  const nonce = crypto.randomBytes(32).toString('hex')
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000,
    path: '/api/v1/auth/google'
  }
  res.cookie('lc_google_state', state, cookieOptions)
  res.cookie('lc_google_nonce', nonce, cookieOptions)

  const client = new OAuth2Client(config.clientId, config.clientSecret, config.callbackUrl)
  const authorizationUrl = client.generateAuthUrl({
    access_type: 'online',
    prompt: 'select_account',
    scope: ['openid', 'email', 'profile'],
    state,
    nonce
  })
  return res.redirect(302, authorizationUrl)
})

authRouter.get('/google/callback', async (req, res) => {
  const config = googleOAuthConfig()
  if (!config) {
    clearGoogleState(res)
    return redirectOAuthError(res, 'not_configured')
  }

  const { state, code, error: providerError } = req.query
  const stateCookie = req.cookies?.lc_google_state
  const nonceCookie = req.cookies?.lc_google_nonce
  clearGoogleState(res)

  if (!safeEqual(state, stateCookie) || typeof nonceCookie !== 'string') {
    return redirectOAuthError(res, 'invalid_state')
  }
  if (providerError || typeof code !== 'string') {
    return redirectOAuthError(res, 'cancelled')
  }

  try {
    const client = new OAuth2Client(config.clientId, config.clientSecret, config.callbackUrl)
    const { tokens } = await client.getToken(code)
    if (!tokens.id_token) return redirectOAuthError(res, 'google_login_failed')

    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: config.clientId })
    const profile = ticket.getPayload()
    if (!profile?.sub || !profile.email || profile.email_verified !== true || !safeEqual(profile.nonce, nonceCookie)) {
      return redirectOAuthError(res, 'google_profile_invalid')
    }

    let user = await User.findOne({ googleSubject: profile.sub }).select('+googleSubject')
    if (!user) {
      const email = profile.email.toLowerCase()
      const existingUser = await User.findOne({ email }).select('+googleSubject')
      if (existingUser) return redirectOAuthError(res, 'account_exists')

      try {
        user = await User.create({
          name: profile.name || profile.given_name || email.split('@')[0],
          email,
          avatar: profile.picture,
          googleSubject: profile.sub,
          capabilities: ['buyer']
        })
      } catch (createError) {
        if (createError.code !== 11000) throw createError
        user = await User.findOne({ googleSubject: profile.sub }).select('+googleSubject')
        if (!user) return redirectOAuthError(res, 'account_exists')
      }
    }

    if (user.accountStatus !== 'active') return redirectOAuthError(res, 'account_unavailable')
    issueSession(res, user)
    const origin = getAllowedOrigins()[0] || 'http://localhost:5173'
    return res.redirect(303, new URL('/dashboard', origin).toString())
  } catch {
    return redirectOAuthError(res, 'google_login_failed')
  }
})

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

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('lc_session', {
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
  })
  res.status(204).send()
})

authRouter.get('/me', async (req, res) => {
  const token = req.cookies?.lc_session
  if (!token) return res.json({ success: true, data: null })

  try {
    const payload = jwt.verify(token, process.env.SESSION_SECRET || 'development-only-secret')
    const user = await User.findById(payload.sub)
    if (!user || user.accountStatus !== 'active') return res.json({ success: true, data: null })
    res.json({ success: true, data: publicUser(user) })
  } catch {
    res.json({ success: true, data: null })
  }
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
