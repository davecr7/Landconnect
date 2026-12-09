import mongoose from 'mongoose'

const auditSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
  targetType: { type: String, required: true },
  target: { type: mongoose.Schema.Types.ObjectId, required: true },
  reason: String,
  metadata: { type: Object, default: {} }
}, { timestamps: true })

export const AuditLog = mongoose.model('AuditLog', auditSchema)
