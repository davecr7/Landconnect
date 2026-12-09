import mongoose from 'mongoose'

const reportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['property', 'post', 'comment', 'user'], required: true },
  target: { type: mongoose.Schema.Types.ObjectId, required: true },
  reason: { type: String, enum: ['suspected_fraud', 'misleading_information', 'harassment', 'spam', 'impersonation', 'inappropriate_content', 'other'], required: true },
  details: { type: String, maxlength: 2000 },
  status: { type: String, enum: ['open', 'reviewing', 'actioned', 'dismissed'], default: 'open' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolutionNote: String
}, { timestamps: true })

export const Report = mongoose.model('Report', reportSchema)
