import mongoose from 'mongoose'

const enquirySchema = new mongoose.Schema({
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true, maxlength: 2000 },
  status: { type: String, enum: ['new', 'responded', 'closed', 'spam'], default: 'new' }
}, { timestamps: true })

enquirySchema.index({ property: 1, buyer: 1, createdAt: -1 })
export const Enquiry = mongoose.model('Enquiry', enquirySchema)
