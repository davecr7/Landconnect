import mongoose from 'mongoose'

const documentSchema = new mongoose.Schema({
  documentType: {
    type: String,
    enum: ['certificate_of_occupancy', 'deed_of_assignment', 'survey_plan', 'governors_consent', 'other'],
    required: true
  },
  publicId: { type: String, required: true, select: false },
  format: { type: String, required: true },
  originalName: { type: String, required: true, maxlength: 200 },
  mimeType: { type: String, required: true },
  sizeBytes: { type: Number, required: true, min: 1 },
  uploadedAt: { type: Date, default: Date.now }
}, { timestamps: false })

const decisionSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['under_review', 'more_information_required', 'verified', 'rejected'],
    required: true
  },
  reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sellerVisibleNote: { type: String, maxlength: 2000 },
  createdAt: { type: Date, default: Date.now }
}, { _id: false })

const verificationRequestSchema = new mongoose.Schema({
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, unique: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  documents: { type: [documentSchema], default: [] },
  status: {
    type: String,
    enum: ['pending', 'under_review', 'more_information_required', 'verified', 'rejected'],
    default: 'pending'
  },
  submittedAt: { type: Date, default: Date.now },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: Date,
  sellerVisibleNotes: { type: String, maxlength: 2000 },
  decisionHistory: { type: [decisionSchema], default: [] }
}, { timestamps: true })

verificationRequestSchema.index({ status: 1, submittedAt: 1 })
verificationRequestSchema.index({ seller: 1, submittedAt: -1 })

export const VerificationRequest = mongoose.model('VerificationRequest', verificationRequestSchema)
