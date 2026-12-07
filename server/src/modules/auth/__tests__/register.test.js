import { describe, it, expect } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { EmailOtp } from '../../../models/emailOtp.model.js';
import { hashToken } from '../../../services/token.service.js';

describe('POST /api/v1/auth/register', () => {
  const app = getTestApp();
  const testOtp = '123456';

  async function seedOtp(email) {
    await EmailOtp.findOneAndUpdate(
      { email, purpose: 'register' },
      {
        $set: {
          otpHash: hashToken(testOtp),
          attempts: 0,
          maxAttempts: 5,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      },
      { upsert: true }
    );
  }

  const validTrainee = {
    email: 'trainee@example.com',
    password: 'Password123!',
    firstName: 'Jane',
    lastName: 'Doe',
    role: ROLES.TRAINEE,
    otp: testOtp,
  };

  const validTrainer = {
    email: 'trainer@example.com',
    password: 'Password123!',
    firstName: 'John',
    lastName: 'Smith',
    role: ROLES.TRAINER,
    otp: testOtp,
  };

  it('should register a trainee with status ACTIVE, access token, and httpOnly refresh cookie', async () => {
    await seedOtp(validTrainee.email);
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(validTrainee);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toBeDefined();
    expect(res.body.data.user.email).toBe(validTrainee.email);
    expect(res.body.data.user.role).toBe(ROLES.TRAINEE);
    expect(res.body.data.user.status).toBe(USER_STATUS.ACTIVE);
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.accessToken).toBeDefined();

    // Verify httpOnly cookie
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie).toContain('HttpOnly');
    expect(refreshCookie).toContain('SameSite=Strict');
    expect(refreshCookie).toContain('Path=/api/v1/auth');

    // Verify persisted in DB
    const User = mongoose.model('User');
    const userInDb = await User.findOne({ email: validTrainee.email }).select('+passwordHash');
    expect(userInDb).toBeTruthy();
    expect(userInDb.status).toBe(USER_STATUS.ACTIVE);
    expect(userInDb.passwordHash).toMatch(/^\$argon2id\$/);

    // Verify RefreshSession in DB
    const RefreshSession = mongoose.model('RefreshSession');
    const sessionInDb = await RefreshSession.findOne({ userId: userInDb._id });
    expect(sessionInDb).toBeTruthy();
    expect(sessionInDb.tokenHash).toBeDefined();
    expect(sessionInDb.familyId).toBeDefined();
    expect(sessionInDb.revokedAt).toBeNull();
  });

  it('should register a trainer with status PENDING and no tokens or cookie', async () => {
    await seedOtp(validTrainer.email);
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(validTrainer);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toBeDefined();
    expect(res.body.data.user.email).toBe(validTrainer.email);
    expect(res.body.data.user.role).toBe(ROLES.TRAINER);
    expect(res.body.data.user.status).toBe(USER_STATUS.PENDING);
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.accessToken).toBeUndefined();
    expect(res.headers['set-cookie']).toBeUndefined();

    // Verify DB
    const User = mongoose.model('User');
    const userInDb = await User.findOne({ email: validTrainer.email });
    expect(userInDb.status).toBe(USER_STATUS.PENDING);

    // No RefreshSession created for trainer
    const RefreshSession = mongoose.model('RefreshSession');
    const sessionCount = await RefreshSession.countDocuments({ userId: userInDb._id });
    expect(sessionCount).toBe(0);
  });

  it('should reject duplicate email with 409 Conflict', async () => {
    // First registration
    await seedOtp(validTrainee.email);
    await request(app).post('/api/v1/auth/register').send(validTrainee);

    // Duplicate registration
    const res = await request(app).post('/api/v1/auth/register').send(validTrainee);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('should reject ADMIN role registration with 400 Validation Error', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        ...validTrainee,
        role: 'admin',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('should reject unknown properties with 400 Validation Error (strict schema)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        ...validTrainee,
        adminAccess: true,
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('should reject invalid email or weak password with 400 Validation Error', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        ...validTrainee,
        email: 'not-an-email',
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);

    const resWeak = await request(app)
      .post('/api/v1/auth/register')
      .send({
        ...validTrainee,
        password: 'weak',
      });
    expect(resWeak.status).toBe(400);
    expect(resWeak.body.success).toBe(false);
  });
});
