/**
 * Global Error Handler Middleware
 * Provides standardized JSON error responses with proper HTTP status codes
 */

const errorHandler = (err, req, res, next) => {
  // Set default values
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Development environment - send full error details
  if (process.env.NODE_ENV === 'development') {
    return res.status(err.statusCode).json({
      success: false,
      status: err.status,
      error: err.message,
      message: err.message,
      stack: err.stack,
      ...(err.errors && { errors: err.errors }), 
    });
  }

  // Production environment - send clean error messages
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      status: err.status,
      message: err.message,
      ...(err.errors && { errors: err.errors }),
    });
  }

  // Programming or unknown error: don't leak error details
  console.error('ERROR :', err);
  return res.status(500).json({
    success: false,
    status: 'error',
    message: 'Something went wrong on the server',
  });
};

module.exports = errorHandler;