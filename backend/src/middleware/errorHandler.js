/**
 * Global Centralized Express Error Handler
 */
function errorHandler(err, req, res, next) {
  console.error('[WorkSphere Error]', err);

  // Prisma unique constraint violation
  if (err.code === 'P2002') {
    const target = err.meta ? err.meta.target : 'field';
    return res.status(409).json({
      success: false,
      error: {
        code: 'CONFLICT',
        message: `A record with this ${target} already exists.`
      }
    });
  }

  // Prisma Record not found
  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'The requested resource was not found.'
      }
    });
  }

  // Generic fallback error
  const statusCode = err.status || err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  return res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'BAD_REQUEST'),
      message: (isProduction && statusCode >= 500)
        ? 'An unexpected server error occurred. Please try again or contact WorkSphere support.'
        : (err.message || 'An unexpected error occurred.')
    }
  });
}

module.exports = errorHandler;

