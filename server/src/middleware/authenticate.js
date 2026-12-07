import jwt from 'jsonwebtoken';
import { USER_STATUS } from '@capacity-connect/shared';
import { User } from '../models/user.model.js';
import { verifyAccessToken } from '../services/token.service.js';
import { ApiError } from '../utils/ApiError.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication token required', 'UNAUTHORIZED');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new ApiError(401, 'Authentication token required', 'UNAUTHORIZED');
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        throw new ApiError(401, 'Access token expired', 'TOKEN_EXPIRED');
      }
      throw new ApiError(401, 'Invalid access token', 'UNAUTHORIZED');
    }

    if (!decoded.sub) {
      throw new ApiError(401, 'Invalid access token', 'UNAUTHORIZED');
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      throw new ApiError(401, 'User not found', 'UNAUTHORIZED');
    }

    if (user.status !== USER_STATUS.ACTIVE) {
      throw new ApiError(403, 'Account is inactive', 'ACCOUNT_INACTIVE');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

