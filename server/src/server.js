import 'dotenv/config'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { connectDatabase } from './config/db.js'
import { validateProductionEnvironment } from './config/environment.js'

const port = Number(process.env.PORT || 5000)

async function start() {
  validateProductionEnvironment()
  await connectDatabase()
  console.log('MongoDB connected')

  const server = createApp().listen(port, () => {
    console.log(`LandConnect API listening on http://localhost:${port}`)
  })

  const shutdown = signal => {
    console.log(`${signal} received; closing server`)
    server.close(async error => {
      if (error) {
        console.error('HTTP server shutdown failed')
        process.exitCode = 1
      }
      await mongoose.disconnect()
    })
  }

  process.once('SIGTERM', () => shutdown('SIGTERM'))
  process.once('SIGINT', () => shutdown('SIGINT'))
}

start().catch(error => {
  console.error(`LandConnect startup failed: ${error.message}`)
  process.exitCode = 1
})
