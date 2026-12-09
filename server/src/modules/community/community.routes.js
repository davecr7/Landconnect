import { Router } from 'express'
import { z } from 'zod'
import { CommunityPost, Comment, Reaction } from '../../models/Community.js'
import { requireAuth } from '../../middleware/auth.js'

export const communityRouter = Router()

communityRouter.get('/posts', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1))
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)))
    const [items, total] = await Promise.all([
      CommunityPost.find({ visibility: 'published' }).populate('author', 'name avatar').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      CommunityPost.countDocuments({ visibility: 'published' })
    ])
    res.json({ success: true, data: items, meta: { page, limit, total, pages: Math.ceil(total / limit) } })
  } catch (error) { next(error) }
})

communityRouter.post('/posts', requireAuth, async (req, res, next) => {
  try {
    const body = z.object({ body: z.string().trim().min(3).max(5000), topics: z.array(z.string().trim().max(40)).max(5).optional() }).parse(req.body)
    const post = await CommunityPost.create({ ...body, author: req.user.id })
    res.status(201).json({ success: true, data: post })
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields', details: error.issues } })
    next(error)
  }
})

communityRouter.patch('/posts/:id', requireAuth, async (req, res, next) => {
  try {
    const body = z.object({ body: z.string().trim().min(3).max(5000) }).parse(req.body)
    const post = await CommunityPost.findById(req.params.id)
    if (!post) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Post not found', details: [] } })
    if (String(post.author) !== String(req.user.id)) return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only the author can edit this post', details: [] } })
    post.body = body.body
    post.editedAt = new Date()
    await post.save()
    res.json({ success: true, data: post })
  } catch (error) { next(error) }
})

communityRouter.delete('/posts/:id', requireAuth, async (req, res, next) => {
  try {
    const post = await CommunityPost.findById(req.params.id)
    if (!post) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Post not found', details: [] } })
    if (String(post.author) !== String(req.user.id)) return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only the author can delete this post', details: [] } })
    post.visibility = 'removed'
    await post.save()
    res.status(204).send()
  } catch (error) { next(error) }
})

communityRouter.get('/posts/:id/comments', async (req, res, next) => {
  try {
    const items = await Comment.find({ post: req.params.id, visibility: 'published' }).populate('author', 'name avatar').sort({ createdAt: 1 })
    res.json({ success: true, data: items, meta: { total: items.length } })
  } catch (error) { next(error) }
})

communityRouter.post('/posts/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const body = z.object({ body: z.string().trim().min(1).max(2000) }).parse(req.body)
    const comment = await Comment.create({ post: req.params.id, author: req.user.id, body: body.body })
    res.status(201).json({ success: true, data: comment })
  } catch (error) { next(error) }
})

communityRouter.post('/posts/:id/reactions', requireAuth, async (req, res, next) => {
  try {
    await Reaction.updateOne(
      { user: req.user.id, targetType: 'post', target: req.params.id },
      { $setOnInsert: { reactionType: 'like' } },
      { upsert: true }
    )
    res.status(201).json({ success: true, data: { reacted: true } })
  } catch (error) { next(error) }
})

communityRouter.delete('/posts/:id/reactions', requireAuth, async (req, res, next) => {
  await Reaction.deleteOne({ user: req.user.id, targetType: 'post', target: req.params.id })
  res.status(204).send()
})
