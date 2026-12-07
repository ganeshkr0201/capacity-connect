import { Router } from 'express';
import {
  registerWithOtpSchema,
  requestRegisterOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordWithOtpSchema,
} from '@capacity-connect/shared';
import { validate } from '../../middleware/validate.js';
import { authLimiter } from '../../middleware/rateLimiter.js';
import { verifyOrigin } from '../../middleware/verifyOrigin.js';
import { authenticate } from '../../middleware/authenticate.js';
import {
  requestRegisterOtp,
  register,
  login,
  refresh,
  logout,
  logoutAll,
  getMe,
  forgotPassword,
  resetPassword,
} from './auth.controller.js';

export const authRoutes = Router();

const rateLimitMiddleware =
  process.env.NODE_ENV === 'test' ? (_req, _res, next) => next() : authLimiter;

authRoutes.post(
  '/register/request-otp',
  rateLimitMiddleware,
  validate(requestRegisterOtpSchema),
  requestRegisterOtp
);
authRoutes.post('/register', rateLimitMiddleware, validate(registerWithOtpSchema), register);
authRoutes.post('/login', rateLimitMiddleware, validate(loginSchema), login);
authRoutes.post('/forgot-password', rateLimitMiddleware, validate(forgotPasswordSchema), forgotPassword);
authRoutes.post(
  '/reset-password',
  rateLimitMiddleware,
  validate(resetPasswordWithOtpSchema),
  resetPassword
);
authRoutes.post('/refresh', verifyOrigin, refresh);
authRoutes.post('/logout', verifyOrigin, logout);
authRoutes.post('/logout-all', verifyOrigin, authenticate, logoutAll);
authRoutes.get('/me', authenticate, getMe);
