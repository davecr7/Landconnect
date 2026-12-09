import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import mongoose from 'mongoose'
import { authRouter } from './modules/auth/auth.routes.js'
import { propertyRouter } from './modules/properties/property.routes.js'
import { communityRouter } from './modules/community/community.routes.js'
import { consultantRouter } from './modules/consultants/consultant.routes.js'
import { reportRouter } from './modules/reports/report.routes.js'
import { userRouter } from './modules/users/user.routes.js'
import { errorHandler } from './middleware/error.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true
  }))
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())

  app.get('/api/v1/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
      }
    })
  })

  app.use('/api/v1/auth', authRouter)
  app.use('/api/v1', propertyRouter)
  app.use('/api/v1', communityRouter)
  app.use('/api/v1', consultantRouter)
  app.use('/api/v1', reportRouter)
  app.use('/api/v1', userRouter)
  app.use(errorHandler)
  return app
}
