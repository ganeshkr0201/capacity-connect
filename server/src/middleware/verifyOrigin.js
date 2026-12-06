import { env } from '../config/environment.js';
import { ApiError } from '../utils/ApiError.js';

export function verifyOrigin(req, res, next) {
  const originHeader = req.headers['origin'];
  const refererHeader = req.headers['referer'];

  let candidateOrigin = null;

  if (originHeader) {
    try {
      candidateOrigin = new URL(originHeader).origin;
    } catch {
      return next(new ApiError(403, 'Invalid request origin', 'CSRF_ORIGIN_INVALID'));
    }
  } else if (refererHeader) {
    try {
      candidateOrigin = new URL(refererHeader).origin;
    } catch {
      return next(new ApiError(403, 'Invalid request referer', 'CSRF_ORIGIN_INVALID'));
    }
  }

  if (!candidateOrigin) {
    return next(new ApiError(403, 'Missing origin or referer header', 'CSRF_ORIGIN_INVALID'));
  }

  if (
    env.NODE_ENV === 'production' &&
    (candidateOrigin.includes('localhost') || candidateOrigin.includes('127.0.0.1'))
  ) {
    return next(new ApiError(403, 'Localhost origin not permitted in production', 'CSRF_ORIGIN_INVALID'));
  }

  const trustedOrigins = env.CORS_ORIGIN.split(',').map((o) => {
    try {
      return new URL(o.trim()).origin;
    } catch {
      return o.trim();
    }
  });

  if (!trustedOrigins.includes(candidateOrigin)) {
    return next(new ApiError(403, 'Untrusted request origin', 'CSRF_ORIGIN_INVALID'));
  }

  next();
}

