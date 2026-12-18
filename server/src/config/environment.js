export function getAllowedOrigins() {
  const configured = (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)

  if (configured.length) return configured
  if (process.env.NODE_ENV !== 'production') return ['http://localhost:5173']
  return []
}

export function validateProductionEnvironment() {
  if (process.env.NODE_ENV !== 'production') return

  const errors = []
  if (!process.env.MONGODB_URI) errors.push('MONGODB_URI is required')
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    errors.push('SESSION_SECRET must contain at least 32 characters')
  }
  if (getAllowedOrigins().length === 0) errors.push('CLIENT_ORIGIN must contain at least one frontend origin')
  if (getAllowedOrigins().includes('*')) errors.push('CLIENT_ORIGIN cannot contain a wildcard')
  for (const key of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) {
    if (!process.env[key]) errors.push(`${key} is required for listing image uploads`)
  }

  if (errors.length) throw new Error(`Invalid production environment: ${errors.join('; ')}`)
}
