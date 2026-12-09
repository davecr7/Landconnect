export function errorHandler(error, _req, res, _next) {
  const status = error.status || 500
  const code = error.code || (status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR')
  res.status(status).json({
    success: false,
    error: {
      code,
      message: status === 500 && process.env.NODE_ENV === 'production'
        ? 'An unexpected error occurred'
        : error.message,
      details: error.details || []
    }
  })
}
