import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../models/user.model.js';
import { RefreshSession } from '../../models/refreshSession.model.js';
import { EmailOtp } from '../../models/emailOtp.model.js';
import { hashPassword, verifyPassword } from '../../services/password.service.js';
import { sendOtpEmail } from '../../services/mail.service.js';
import {
  generateTokens,
  hashToken,
  verifyRefreshToken,
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
} from '../../services/token.service.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';

const OTP_TTL_MS = 10 * 60 * 1000;

async function issueOtp(email, purpose) {
  const plainOtp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = hashToken(plainOtp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await EmailOtp.findOneAndUpdate(
    { email, purpose },
    {
      $set: {
        otpHash,
        attempts: 0,
        maxAttempts: 5,
        expiresAt,
      },
    },
    { upsert: true, new: true }
  );

  await sendOtpEmail(email, plainOtp, purpose);
}

async function verifyAndConsumeOtp(email, purpose, candidateOtp) {
  const record = await EmailOtp.findOne({ email, purpose });
  if (!record) {
    throw new ApiError(400, 'Verification code is invalid or has expired', 'INVALID_OTP');
  }

  if (record.expiresAt <= new Date()) {
    await EmailOtp.deleteOne({ _id: record._id });
    throw new ApiError(400, 'Verification code has expired', 'OTP_EXPIRED');
  }

  if (record.attempts >= record.maxAttempts) {
    throw new ApiError(
      429,
      'Too many failed verification attempts. Please request a new code.',
      'OTP_ATTEMPTS_EXCEEDED'
    );
  }

  const candidateHash = hashToken(candidateOtp);
  const expectedBuf = Buffer.from(record.otpHash, 'hex');
  const candidateBuf = Buffer.from(candidateHash, 'hex');
  const matches =
    expectedBuf.length === candidateBuf.length &&
    crypto.timingSafeEqual(expectedBuf, candidateBuf);

  if (!matches) {
    await EmailOtp.updateOne({ _id: record._id }, { $inc: { attempts: 1 } });
    throw new ApiError(400, 'Invalid verification code', 'INVALID_OTP');
  }

  await EmailOtp.deleteOne({ _id: record._id });
}

export async function requestRegisterOtp(req, res, next) {
  try {
    const { email } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw ApiError.conflict('An account with this email already exists');
    }

    await issueOtp(email, 'register');
    return ApiResponse.success(res, {
      message: 'Verification code sent to your email',
    });
  } catch (error) {
    next(error);
  }
}

export async function register(req, res, next) {
  try {
    const { email, password, firstName, lastName, role, otp } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw ApiError.conflict('An account with this email already exists');
    }

    await verifyAndConsumeOtp(email, 'register', otp);

    const passwordHash = await hashPassword(password);

    if (role === ROLES.TRAINER) {
      const newUser = await User.create({
        email,
        passwordHash,
        firstName,
        lastName,
        role,
        status: USER_STATUS.PENDING,
      });

      return ApiResponse.created(res, {
        user: newUser.toJSON(),
        message: 'Registration submitted successfully. Your account is pending administrator approval.',
      });
    }

    // Trainee registration: ACTIVE status + atomic session creation in transaction
    const session = await mongoose.startSession();
    let newUser;
    let tokens;

    try {
      session.startTransaction();

      const [createdUser] = await User.create(
        [
          {
            email,
            passwordHash,
            firstName,
            lastName,
            role,
            status: USER_STATUS.ACTIVE,
          },
        ],
        { session }
      );
      newUser = createdUser;

      tokens = generateTokens(newUser);
      const tokenHash = hashToken(tokens.refreshToken);
      const familyId = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await RefreshSession.create(
        [
          {
            userId: newUser._id,
            tokenHash,
            jti: tokens.jti,
            familyId,
            expiresAt,
            userAgent: req.headers['user-agent'] || null,
            ipAddress: req.ip || null,
          },
        ],
        { session }
      );

      await session.commitTransaction();
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }

    setRefreshTokenCookie(res, tokens.refreshToken);

    return ApiResponse.created(res, {
      user: newUser.toJSON(),
      accessToken: tokens.accessToken,
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const isMatch = await verifyPassword(user.passwordHash, password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    if (user.status === USER_STATUS.PENDING) {
      throw new ApiError(403, 'Your account is pending administrator approval', 'ACCOUNT_PENDING_APPROVAL');
    }

    if (user.status === USER_STATUS.REJECTED || user.status === USER_STATUS.SUSPENDED) {
      throw new ApiError(403, 'Your account is inactive. Please contact an administrator.', 'ACCOUNT_INACTIVE');
    }

    const tokens = generateTokens(user);
    const tokenHash = hashToken(tokens.refreshToken);
    const familyId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Single-device enforcement: revoke prior active sessions for this user
    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    await RefreshSession.create({
      userId: user._id,
      tokenHash,
      jti: tokens.jti,
      familyId,
      expiresAt,
      userAgent: req.headers['user-agent'] || null,
      ipAddress: req.ip || null,
    });

    setRefreshTokenCookie(res, tokens.refreshToken);

    return ApiResponse.success(res, {
      user: user.toJSON(),
      accessToken: tokens.accessToken,
    });
  } catch (error) {
    next(error);
  }
}

export async function refresh(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.refreshToken;
    if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
      throw new ApiError(401, 'Refresh token is required', 'UNAUTHORIZED');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(rawRefreshToken);
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        throw new ApiError(401, 'Refresh session expired', 'SESSION_EXPIRED');
      }
      throw new ApiError(401, 'Invalid refresh token', 'UNAUTHORIZED');
    }

    if (!decoded.sub || !decoded.jti) {
      throw new ApiError(401, 'Invalid refresh token', 'UNAUTHORIZED');
    }

    const tokenHash = hashToken(rawRefreshToken);

    const existingSession = await RefreshSession.findOne({ jti: decoded.jti });
    if (!existingSession || existingSession.tokenHash !== tokenHash) {
      throw new ApiError(401, 'Invalid refresh session', 'UNAUTHORIZED');
    }

    if (existingSession.userId.toString() !== decoded.sub) {
      throw new ApiError(401, 'Invalid refresh session', 'UNAUTHORIZED');
    }

    // Replay detection: authenticated predecessor token reused after consumption
    if (existingSession.revokedAt !== null) {
      await RefreshSession.updateMany(
        { familyId: existingSession.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
      throw new ApiError(401, 'Refresh session has been revoked', 'REVOKED_SESSION_REUSE');
    }

    // Check expiration
    if (existingSession.expiresAt <= new Date()) {
      throw new ApiError(401, 'Refresh session expired', 'SESSION_EXPIRED');
    }

    // Check user active status
    const user = await User.findById(existingSession.userId);
    if (!user || user.status !== USER_STATUS.ACTIVE) {
      throw new ApiError(403, 'Account is inactive', 'ACCOUNT_INACTIVE');
    }

    // Generate replacement tokens preserving familyId
    const newTokens = generateTokens(user);
    const newTokenHash = hashToken(newTokens.refreshToken);
    const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const dbSession = await mongoose.startSession();
    try {
      dbSession.startTransaction();

      const consumed = await RefreshSession.findOneAndUpdate(
        {
          _id: existingSession._id,
          tokenHash,
          jti: decoded.jti,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        },
        {
          $set: {
            revokedAt: new Date(),
            replacedByJti: newTokens.jti,
            lastUsedAt: new Date(),
          },
        },
        { session: dbSession, new: true }
      );

      if (!consumed) {
        // Competing request consumed or expired
        const recheck = await RefreshSession.findById(existingSession._id).session(dbSession);
        if (recheck && recheck.revokedAt !== null) {
          await RefreshSession.updateMany(
            { familyId: existingSession.familyId, revokedAt: null },
            { $set: { revokedAt: new Date() } }
          ).session(dbSession);
          await dbSession.commitTransaction();
          throw new ApiError(401, 'Refresh session has been revoked', 'REVOKED_SESSION_REUSE');
        }
        throw new ApiError(401, 'Refresh session expired', 'SESSION_EXPIRED');
      }

      await RefreshSession.create(
        [
          {
            userId: user._id,
            tokenHash: newTokenHash,
            jti: newTokens.jti,
            familyId: existingSession.familyId,
            expiresAt: newExpiresAt,
            userAgent: req.headers['user-agent'] || null,
            ipAddress: req.ip || null,
          },
        ],
        { session: dbSession }
      );

      await dbSession.commitTransaction();
    } catch (error) {
      if (dbSession.inTransaction()) {
        await dbSession.abortTransaction();
      }
      if (error.hasErrorLabel && error.hasErrorLabel('TransientTransactionError')) {
        const recheck = await RefreshSession.findById(existingSession._id);
        if (recheck && recheck.revokedAt !== null) {
          await RefreshSession.updateMany(
            { familyId: existingSession.familyId, revokedAt: null },
            { $set: { revokedAt: new Date() } }
          );
          throw new ApiError(401, 'Refresh session has been revoked', 'REVOKED_SESSION_REUSE');
        }
      }
      throw error;
    } finally {
      dbSession.endSession();
    }

    setRefreshTokenCookie(res, newTokens.refreshToken);

    return ApiResponse.success(res, {
      user: user.toJSON(),
      accessToken: newTokens.accessToken,
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.refreshToken;

    if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
      clearRefreshTokenCookie(res);
      return ApiResponse.success(res, { message: 'Logged out successfully' });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(rawRefreshToken);
    } catch {
      clearRefreshTokenCookie(res);
      return ApiResponse.success(res, { message: 'Logged out successfully' });
    }

    if (!decoded.sub || !decoded.jti) {
      clearRefreshTokenCookie(res);
      return ApiResponse.success(res, { message: 'Logged out successfully' });
    }

    const tokenHash = hashToken(rawRefreshToken);
    const session = await RefreshSession.findOne({ jti: decoded.jti });

    if (!session || session.tokenHash !== tokenHash || session.userId.toString() !== decoded.sub) {
      clearRefreshTokenCookie(res);
      return ApiResponse.success(res, { message: 'Logged out successfully' });
    }

    await RefreshSession.updateMany(
      { familyId: session.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    clearRefreshTokenCookie(res);
    return ApiResponse.success(res, { message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
}

export async function logoutAll(req, res, next) {
  try {
    await RefreshSession.updateMany(
      { userId: req.user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    clearRefreshTokenCookie(res);
    return ApiResponse.success(res, { message: 'Logged out from all devices successfully' });
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res, next) {
  try {
    return ApiResponse.success(res, { user: req.user.toJSON() });
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (user && user.status === USER_STATUS.ACTIVE) {
      await issueOtp(email, 'reset_password');
    }

    return ApiResponse.success(res, {
      message: 'If an account exists for this email, a password reset code has been sent.',
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { email, otp, password } = req.body;

    await verifyAndConsumeOtp(email, 'reset_password', otp);

    const user = await User.findOne({ email });
    if (!user || user.status !== USER_STATUS.ACTIVE) {
      throw new ApiError(400, 'Unable to reset password for this account', 'INVALID_OTP');
    }

    user.passwordHash = await hashPassword(password);
    await user.save();

    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    clearRefreshTokenCookie(res);
    return ApiResponse.success(res, {
      message: 'Password reset successfully. Please sign in with your new password.',
    });
  } catch (error) {
    next(error);
  }
}
