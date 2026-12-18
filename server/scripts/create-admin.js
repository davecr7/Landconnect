import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDatabase } from '../src/config/db.js'
import { User } from '../src/models/User.js'

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD
const name = process.env.ADMIN_NAME?.trim() || 'LandConnect Admin'

if (!email || !password || password.length < 8) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters) before running this command.')
  process.exitCode = 1
} else {
  try {
    await connectDatabase()
    let user = await User.findOne({ email }).select('+passwordHash')
    if (!user) {
      user = new User({ name, email, capabilities: ['buyer'], roles: ['user', 'admin'] })
    } else {
      user.name = name
      user.roles = [...new Set([...(user.roles || []), 'admin'])]
      user.accountStatus = 'active'
    }
    user.passwordHash = await bcrypt.hash(password, 12)
    await user.save()
    console.log(`Admin account ready for ${email}. Sign in at /login, then open /admin.`)
  } catch (error) {
    console.error(`Admin account setup failed: ${error.message}`)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
