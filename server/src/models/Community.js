import mongoose from 'mongoose'

const postSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true, maxlength: 5000 },
  topics: [{ type: String, maxlength: 40 }],
  visibility: { type: String, enum: ['published', 'hidden', 'removed'], default: 'published' },
  editedAt: Date
}, { timestamps: true })

const commentSchema = new mongoose.Schema({
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'CommunityPost', required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true, maxlength: 2000 },
  visibility: { type: String, enum: ['published', 'hidden', 'removed'], default: 'published' }
}, { timestamps: true })

const reactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['post', 'comment'], required: true },
  target: { type: mongoose.Schema.Types.ObjectId, required: true },
  reactionType: { type: String, default: 'like' }
}, { timestamps: true })
reactionSchema.index({ user: 1, targetType: 1, target: 1 }, { unique: true })

export const CommunityPost = mongoose.model('CommunityPost', postSchema)
export const Comment = mongoose.model('Comment', commentSchema)
export const Reaction = mongoose.model('Reaction', reactionSchema)
