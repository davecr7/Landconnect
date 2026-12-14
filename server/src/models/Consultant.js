import mongoose from 'mongoose'

const consultantSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  headline: { type: String, required: true, maxlength: 120 },
  biography: { type: String, maxlength: 2000 },
  expertise: [{ type: String }],
  serviceAreas: [{ type: String }],
  yearsExperience: { type: Number, min: 0, max: 80 },
  reviewStatus: { type: String, enum: ['not_submitted', 'pending', 'reviewed', 'rejected'], default: 'not_submitted' },
  reviewNote: { type: String, maxlength: 2000, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: Date,
  credentialChecks: [{
    checkType: String,
    status: String,
    reviewedAt: Date,
    reviewer: mongoose.Schema.Types.ObjectId
  }]
}, { timestamps: true })

const requestSchema = new mongoose.Schema({
  requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  consultant: { type: mongoose.Schema.Types.ObjectId, ref: 'Consultant', required: true },
  topic: { type: String, required: true, maxlength: 120 },
  message: { type: String, maxlength: 3000 },
  preferredContactMethod: { type: String, enum: ['in_app', 'email', 'phone'], default: 'in_app' },
  status: { type: String, enum: ['pending', 'accepted', 'declined', 'completed', 'cancelled'], default: 'pending' }
}, { timestamps: true })

export const ConsultantProfile = mongoose.model('ConsultantProfile', consultantSchema)
export const ConsultationRequest = mongoose.model('ConsultationRequest', requestSchema)
