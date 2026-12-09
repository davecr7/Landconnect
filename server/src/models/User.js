import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  avatar: String,
  bio: { type: String, maxlength: 500, default: '' },
  location: { state: String, city: String },
  capabilities: [{ type: String, enum: ['buyer', 'seller', 'consultant'] }],
  roles: [{ type: String, enum: ['user', 'moderator', 'admin'], default: ['user'] }],
  accountStatus: { type: String, enum: ['active', 'suspended', 'deactivated'], default: 'active' }
}, { timestamps: true })

export const User = mongoose.model('User', userSchema)
