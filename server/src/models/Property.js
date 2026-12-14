import mongoose from 'mongoose'

const propertySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, maxlength: 4000 },
  propertyType: { type: String, enum: ['land'], default: 'land' },
  price: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'NGN' },
  location: {
    country: { type: String, default: 'Nigeria' },
    state: { type: String, required: true },
    city: { type: String, required: true },
    area: String,
    addressDescription: String
  },
  landArea: {
    value: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ['sqm', 'acre', 'hectare', 'plot'], required: true }
  },
  images: [{
    url: String,
    publicId: String,
    caption: String,
    position: { type: Number, default: 0 }
  }],
  sellerClaims: {
    titleType: { type: String, default: 'Seller-declared' },
    surveyAvailable: { type: Boolean, default: false },
    documentationNotes: String
  },
  moderationStatus: { type: String, enum: ['draft', 'pending_review', 'published', 'rejected', 'removed'], default: 'draft' },
  listingStatus: { type: String, enum: ['available', 'under_offer', 'sold', 'archived'], default: 'available' },
  verificationStatus: {
    type: String,
    enum: ['not_submitted', 'pending', 'under_review', 'more_information_required', 'verified', 'rejected'],
    default: 'not_submitted'
  },
  reviewNote: String
}, { timestamps: true })

propertySchema.index({ moderationStatus: 1, listingStatus: 1, createdAt: -1 })
propertySchema.index({ 'location.state': 1, 'location.city': 1, price: 1 })
propertySchema.index({ owner: 1, createdAt: -1 })
propertySchema.index({ title: 'text', description: 'text', 'location.state': 'text', 'location.city': 'text' })

export const Property = mongoose.model('Property', propertySchema)
