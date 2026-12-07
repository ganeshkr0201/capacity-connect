import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { RefreshSession } from '../../../models/refreshSession.model.js';
import { generateTokens, hashToken } from '../../../services/token.service.js';
import { env } from '../../../config/environment.js';

describe('POST /api/v1/auth/logout & /logout-all', () => {
  const app = getTestApp();
  const validOrigin = 'http://localhost:5173';
  let activeUser;
  let activeTokens;
  let activeSession;

  beforeEach(async () => {
    activeUser = await User.create({
      email: 'logout.test@example.com',
      passwordHash: 'dummyHashForTestingArgon2id',
      firstName: 'Logout',
      lastName: 'Tester',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    activeTokens = generateTokens(activeUser);
    const tokenHash = hashToken(activeTokens.refreshToken);
    const familyId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    activeSession = await RefreshSession.create({
      userId: activeUser._id,
      tokenHash,
      jti: activeTokens.jti,
      familyId,
      expiresAt,
      userAgent: 'Mozilla/5.0 TestAgent',
      ipAddress: '127.0.0.1',
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Single-device logout (POST /api/v1/auth/logout)', () => {
    it('1. should revoke the correct session family when valid cookie is presented', async () => {
      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Origin', validOrigin)
        .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const sessionInDb = await RefreshSession.findById(activeSession._id);
      expect(sessionInDb.revokedAt).not.toBeNull();
    });

    it('2. should leave independent session family active when logging out of one device', async () => {
      // Create independent session family on another device
      const otherTokens = generateTokens(activeUser);
      const otherFamilyId = crypto.randomUUID();
      const otherSession = await RefreshSession.create({
        userId: activeUser._id,
        tokenHash: hashToken(otherTokens.refreshToken),
        jti: otherTokens.jti,
        familyId: otherFamilyId,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Origin', validOrigin)
        .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

      expect(res.status).toBe(200);

      // The logged-out session family is revoked
      const loggedOutSession = await RefreshSession.findById(activeSession._id);
      expect(loggedOutSession.revokedAt).not.toBeNull();

      // The independent session family remains ACTIVE
      const untouchedSession = await RefreshSession.findById(otherSession._id);
      expect(untouchedSession.revokedAt).toBeNull();
    });

    it('3. should clear the refreshToken cookie', async () => {
      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Origin', validOrigin)
        .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

      expect(res.status).toBe(200);
      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
      expect(refreshCookie).toBeDefined();
      expect(refreshCookie).toContain('Path=/api/v1/auth');
      expect(refreshCookie).toContain('HttpOnly');
      expect(refreshCookie).toContain('SameSite=Strict');
      // Cookie is cleared with an expired date / empty value
      expect(refreshCookie).toMatch(/refreshToken=(;|; )/);
    });

    it('4. should handle missing cookie idempotently: clear cookie and return 200 without revoking sessions', async () => {
      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Origin', validOrigin);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
      expect(refreshCookie).toBeDefined();

      // User session remains active
      const sessionInDb = await RefreshSession.findById(activeSession._id);
      expect(sessionInDb.revokedAt).toBeNull();
    });

    it('5. should handle invalid or tampered cookie idempotently without revoking sessions', async () => {
      const tampered = activeTokens.refreshToken.slice(0, -6) + 'xyz123';
      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Origin', validOrigin)
        .set('Cookie', [`refreshToken=${tampered}`]);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // User session must NOT be revoked
      const sessionInDb = await RefreshSession.findById(activeSession._id);
      expect(sessionInDb.revokedAt).toBeNull();
    });

    it('6. should not revoke sessions when token hash does not match stored session', async () => {
      const mismatchedTokens = generateTokens(activeUser);
      const fakeHash = '1'.repeat(64);
      const mismatchedSession = await RefreshSession.create({
        userId: activeUser._id,
        tokenHash: fakeHash,
        jti: mismatchedTokens.jti,
        familyId: crypto.randomUUID(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Origin', validOrigin)
        .set('Cookie', [`refreshToken=${mismatchedTokens.refreshToken}`]);

      expect(res.status).toBe(200);

      // Session must NOT be revoked
      const session = await RefreshSession.findById(mismatchedSession._id);
      expect(session.revokedAt).toBeNull();
    });

    it('7. should reject invalid Origin with 403 CSRF_ORIGIN_INVALID', async () => {
      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Origin', 'http://malicious-attacker.com')
        .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_ORIGIN_INVALID');
    });

    it('8. should handle database failure with 500 without claiming success', async () => {
      const spy = vi.spyOn(RefreshSession, 'updateMany').mockRejectedValueOnce(new Error('DB failure'));

      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Origin', validOrigin)
        .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

      expect(res.status).toBe(500);

      spy.mockRestore();
    });
  });

  describe('Logout from all devices (POST /api/v1/auth/logout-all)', () => {
    it('9. should revoke all sessions for the authenticated user when valid access token is provided', async () => {
      // Create a second session for the same user
      const secondTokens = generateTokens(activeUser);
      const secondSession = await RefreshSession.create({
        userId: activeUser._id,
        tokenHash: hashToken(secondTokens.refreshToken),
        jti: secondTokens.jti,
        familyId: crypto.randomUUID(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      const res = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Origin', validOrigin)
        .set('Authorization', `Bearer ${activeTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Both sessions for this user must now be revoked
      const session1 = await RefreshSession.findById(activeSession._id);
      const session2 = await RefreshSession.findById(secondSession._id);
      expect(session1.revokedAt).not.toBeNull();
      expect(session2.revokedAt).not.toBeNull();
    });

    it('10. should leave sessions of other users active when logout-all is executed', async () => {
      const otherUser = await User.create({
        email: 'other.user@example.com',
        passwordHash: 'dummyHash',
        firstName: 'Other',
        lastName: 'Person',
        role: ROLES.TRAINEE,
        status: USER_STATUS.ACTIVE,
      });

      const otherTokens = generateTokens(otherUser);
      const otherSession = await RefreshSession.create({
        userId: otherUser._id,
        tokenHash: hashToken(otherTokens.refreshToken),
        jti: otherTokens.jti,
        familyId: crypto.randomUUID(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      const res = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Origin', validOrigin)
        .set('Authorization', `Bearer ${activeTokens.accessToken}`);

      expect(res.status).toBe(200);

      // activeUser sessions revoked
      const session1 = await RefreshSession.findById(activeSession._id);
      expect(session1.revokedAt).not.toBeNull();

      // otherUser session remains ACTIVE
      const otherSessionDb = await RefreshSession.findById(otherSession._id);
      expect(otherSessionDb.revokedAt).toBeNull();
    });

    it('11. should reject invalid access token with 401 UNAUTHORIZED', async () => {
      const res = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Origin', validOrigin)
        .set('Authorization', 'Bearer invalid.access.token');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');

      const session = await RefreshSession.findById(activeSession._id);
      expect(session.revokedAt).toBeNull();
    });

    it('12. should reject expired access token with 401', async () => {
      const expiredToken = jwt.sign(
        { sub: activeUser._id.toString(), role: activeUser.role, status: activeUser.status },
        env.JWT_ACCESS_SECRET,
        { expiresIn: '-1s' }
      );

      const res = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Origin', validOrigin)
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
      expect(['TOKEN_EXPIRED', 'UNAUTHORIZED']).toContain(res.body.error.code);

      const session = await RefreshSession.findById(activeSession._id);
      expect(session.revokedAt).toBeNull();
    });

    it('13. should reject suspended or rejected user with 403 ACCOUNT_INACTIVE', async () => {
      await User.findByIdAndUpdate(activeUser._id, { status: USER_STATUS.SUSPENDED });

      const res = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Origin', validOrigin)
        .set('Authorization', `Bearer ${activeTokens.accessToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('ACCOUNT_INACTIVE');

      const session = await RefreshSession.findById(activeSession._id);
      expect(session.revokedAt).toBeNull();
    });

    it('14. should clear current refresh cookie after successful logout-all', async () => {
      const res = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Origin', validOrigin)
        .set('Authorization', `Bearer ${activeTokens.accessToken}`)
        .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

      expect(res.status).toBe(200);
      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
      expect(refreshCookie).toBeDefined();
      expect(refreshCookie).toContain('Path=/api/v1/auth');
      expect(refreshCookie).toMatch(/refreshToken=(;|; )/);
    });

    it('15. should reject logout-all if Origin is invalid with 403 CSRF_ORIGIN_INVALID', async () => {
      const res = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Origin', 'http://attacker-site.com')
        .set('Authorization', `Bearer ${activeTokens.accessToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_ORIGIN_INVALID');
    });
  });
});

