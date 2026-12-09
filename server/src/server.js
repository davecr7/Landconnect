import 'dotenv/config'
import { createApp } from './app.js'
import { connectDatabase } from './config/db.js'

const port = Number(process.env.PORT || 5000)

async function start() {
  try {
    await connectDatabase()
    console.log('MongoDB connected')
  } catch (error) {
    console.warn(`Database unavailable: ${error.message}`)
  }

  createApp().listen(port, () => {
    console.log(`LandConnect API listening on http://localhost:${port}`)
  })
}

start()
