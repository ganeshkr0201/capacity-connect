import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../config/logger.js';

export function errorHandler(err, _req, res, _next) {
  // Log the error
  if (err instanceof ApiError && err.isOperational) {
    logger.warn(`Operational error: ${err.message}`, { code: err.code, statusCode: err.statusCode });
  } else {
    logger.error('Unhandled error:', err);
  }

  // Zod validation errors
  if (err instanceof ZodError) {
    const response = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: err.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        })),
      },
    };
    res.status(400).json(response);
    return;
  }

  // Our custom ApiError
  if (err instanceof ApiError) {
    const response = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details && { details: err.details }),
      },
    };
    res.status(err.statusCode).json(response);
    return;
  }

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    const response = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Database validation failed',
      },
    };
    res.status(400).json(response);
    return;
  }

  // Mongoose duplicate key error
  if (err.name === 'MongoServerError' && err.code === 11000) {
    const response = {
      success: false,
      error: {
        code: 'CONFLICT',
        message: 'A resource with that identifier already exists',
      },
    };
    res.status(409).json(response);
    return;
  }

  // Generic fallback — never leak internal details
  const response = {
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: process.env.NODE_ENV === 'production'
        ? 'An unexpected error occurred'
        : err.message || 'An unexpected error occurred',
    },
  };
  res.status(500).json(response);
}

