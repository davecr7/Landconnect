import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import mongoose from 'mongoose'
import { rateLimit } from 'express-rate-limit'
import { getAllowedOrigins } from './config/environment.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { propertyRouter } from './modules/properties/property.routes.js'
import { communityRouter } from './modules/community/community.routes.js'
import { consultantRouter } from './modules/consultants/consultant.routes.js'
import { reportRouter } from './modules/reports/report.routes.js'
import { uploadRouter } from './modules/uploads/upload.routes.js'
import { verificationRouter } from './modules/verifications/verification.routes.js'
import { userRouter } from './modules/users/user.routes.js'
import { errorHandler } from './middleware/error.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({
    origin(origin, callback) {
      if (!origin || getAllowedOrigins().includes(origin)) return callback(null, true)
      const error = new Error('This origin is not allowed')
      error.status = 403
      error.code = 'CORS_ORIGIN_DENIED'
      return callback(error)
    },
    credentials: true
  }))
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-8',
    legacyHeaders: false
  })
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Try again later.', details: [] }
    }
  })

  app.get('/api/v1/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
      }
    })
  })

  app.get('/api/v1/ready', (_req, res) => {
    const connected = mongoose.connection.readyState === 1
    res.status(connected ? 200 : 503).json({
      success: connected,
      data: {
        status: connected ? 'ready' : 'not_ready',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
      }
    })
  })

  app.use('/api/v1', apiLimiter)
  app.use('/api/v1/auth', authLimiter)
  app.use('/api/v1/auth', authRouter)
  app.use('/api/v1', propertyRouter)
  app.use('/api/v1', communityRouter)
  app.use('/api/v1', consultantRouter)
  app.use('/api/v1', reportRouter)
  app.use('/api/v1', uploadRouter)
  app.use('/api/v1', verificationRouter)
  app.use('/api/v1', userRouter)
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'The requested resource was not found', details: [] }
    })
  })
  app.use(errorHandler)
  return app
}
