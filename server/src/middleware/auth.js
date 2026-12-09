import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.lc_session
    if (!token) return res.status(401).json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'Please sign in', details: [] } })
    const payload = jwt.verify(token, process.env.SESSION_SECRET || 'development-only-secret')
    const user = await User.findById(payload.sub)
    if (!user || user.accountStatus !== 'active') return res.status(401).json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'Please sign in', details: [] } })
    req.user = user
    next()
  } catch {
    res.status(401).json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'Please sign in', details: [] } })
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user.roles.some(role => roles.includes(role))) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'You do not have permission', details: [] } })
    }
    next()
  }
}
