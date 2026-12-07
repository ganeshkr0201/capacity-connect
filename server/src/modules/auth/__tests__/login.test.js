import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { hashPassword } from '../../../services/password.service.js';
import { User } from '../../../models/user.model.js';
import { RefreshSession } from '../../../models/refreshSession.model.js';

describe('POST /api/v1/auth/login', () => {
  const app = getTestApp();
  const defaultPassword = 'Password123!';
  let passwordHash;

  beforeEach(async () => {
    passwordHash = await hashPassword(defaultPassword);
  });

  it('should authenticate active trainee and return access token and httpOnly refresh cookie', async () => {
    await User.create({
      email: 'active.trainee@example.com',
      passwordHash,
      firstName: 'Trainee',
      lastName: 'User',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'active.trainee@example.com', password: defaultPassword });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toBeDefined();
    expect(res.body.data.user.email).toBe('active.trainee@example.com');
    expect(res.body.data.user.role).toBe(ROLES.TRAINEE);
    expect(res.body.data.user.status).toBe(USER_STATUS.ACTIVE);
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.accessToken).toBeDefined();

    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie).toContain('HttpOnly');
    expect(refreshCookie).toContain('SameSite=Strict');
    expect(refreshCookie).toContain('Path=/api/v1/auth');

    const sessionInDb = await RefreshSession.findOne({ tokenHash: { $exists: true } });
    expect(sessionInDb).toBeTruthy();
    expect(sessionInDb.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(sessionInDb.jti).toBeDefined();
    expect(sessionInDb.familyId).toBeDefined();
  });

  it('should authenticate active trainer', async () => {
    await User.create({
      email: 'active.trainer@example.com',
      passwordHash,
      firstName: 'Trainer',
      lastName: 'User',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'active.trainer@example.com', password: defaultPassword });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe(ROLES.TRAINER);
    expect(res.body.data.accessToken).toBeDefined();
  });

  it('should authenticate active admin', async () => {
    await User.create({
      email: 'active.admin@example.com',
      passwordHash,
      firstName: 'Admin',
      lastName: 'User',
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'active.admin@example.com', password: defaultPassword });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe(ROLES.ADMIN);
    expect(res.body.data.accessToken).toBeDefined();
  });

  it('should reject incorrect password with 401 and code INVALID_CREDENTIALS', async () => {
    await User.create({
      email: 'active.trainee@example.com',
      passwordHash,
      firstName: 'Trainee',
      lastName: 'User',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'active.trainee@example.com', password: 'WrongPassword999!' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('should reject unknown email with identical 401 INVALID_CREDENTIALS', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'unknown@example.com', password: defaultPassword });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('should reject pending trainer with 403 ACCOUNT_PENDING_APPROVAL after validating password', async () => {
    await User.create({
      email: 'pending.trainer@example.com',
      passwordHash,
      firstName: 'Trainer',
      lastName: 'Pending',
      role: ROLES.TRAINER,
      status: USER_STATUS.PENDING,
    });

    // Correct password -> 403 ACCOUNT_PENDING_APPROVAL
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'pending.trainer@example.com', password: defaultPassword });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ACCOUNT_PENDING_APPROVAL');
    expect(res.headers['set-cookie']).toBeUndefined();

    // Incorrect password on pending account -> 401 INVALID_CREDENTIALS (no status leakage)
    const resWrong = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'pending.trainer@example.com', password: 'WrongPassword999!' });

    expect(resWrong.status).toBe(401);
    expect(resWrong.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('should reject rejected account with 403 ACCOUNT_INACTIVE after password validation', async () => {
    await User.create({
      email: 'rejected.trainer@example.com',
      passwordHash,
      firstName: 'Trainer',
      lastName: 'Rejected',
      role: ROLES.TRAINER,
      status: USER_STATUS.REJECTED,
    });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'rejected.trainer@example.com', password: defaultPassword });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ACCOUNT_INACTIVE');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('should reject suspended account with 403 ACCOUNT_INACTIVE after password validation', async () => {
    await User.create({
      email: 'suspended.trainee@example.com',
      passwordHash,
      firstName: 'Trainee',
      lastName: 'Suspended',
      role: ROLES.TRAINEE,
      status: USER_STATUS.SUSPENDED,
    });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'suspended.trainee@example.com', password: defaultPassword });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ACCOUNT_INACTIVE');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('should reject unexpected extra fields with 400 Validation Error (strict schema)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'user@example.com',
        password: defaultPassword,
        extraProperty: 'malicious',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('should fail safely if stored password hash is corrupted', async () => {
    await User.create({
      email: 'corrupted@example.com',
      passwordHash: 'corrupted-not-argon-hash',
      firstName: 'Corrupted',
      lastName: 'User',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'corrupted@example.com', password: defaultPassword });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('should not issue cookie if session persistence fails', async () => {
    await User.create({
      email: 'fail.persist@example.com',
      passwordHash,
      firstName: 'Fail',
      lastName: 'Persist',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    const spy = vi.spyOn(RefreshSession, 'create').mockRejectedValueOnce(new Error('DB failure'));

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'fail.persist@example.com', password: defaultPassword });

    expect(res.status).toBe(500);
    expect(res.headers['set-cookie']).toBeUndefined();

    spy.mockRestore();
  });

  it('should enforce single-device login by revoking prior active sessions on new login', async () => {
    const user = await User.create({
      email: 'single.device@example.com',
      passwordHash,
      firstName: 'Single',
      lastName: 'Device',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    const firstRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'single.device@example.com', password: defaultPassword });
    expect(firstRes.status).toBe(200);

    const secondRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'single.device@example.com', password: defaultPassword });
    expect(secondRes.status).toBe(200);

    const activeSessions = await RefreshSession.find({
      userId: user._id,
      revokedAt: null,
    });
    expect(activeSessions).toHaveLength(1);

    const revokedSessions = await RefreshSession.find({
      userId: user._id,
      revokedAt: { $ne: null },
    });
    expect(revokedSessions).toHaveLength(1);

    // Displaced first session attempting /auth/refresh must receive 401
    const firstCookie = firstRes.headers['set-cookie']
      .find((c) => c.startsWith('refreshToken='))
      .split(';')[0];

    const displacedRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', [firstCookie]);

    expect(displacedRefresh.status).toBe(401);
  });
});

