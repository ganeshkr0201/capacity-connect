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

describe('POST /api/v1/auth/refresh', () => {
  const app = getTestApp();
  const validOrigin = 'http://localhost:5173';
  let activeUser;
  let activeTokens;
  let activeSession;

  beforeEach(async () => {
    activeUser = await User.create({
      email: 'refresh.test@example.com',
      passwordHash: 'dummyHashForTestingArgon2id',
      firstName: 'Refresh',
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

  it('1. should successfully rotate session with valid refresh cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toBeDefined();
    expect(res.body.data.user.email).toBe(activeUser.email);
  });

  it('2. should return a new access token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
    expect(typeof res.body.data.accessToken).toBe('string');

    const decoded = jwt.verify(res.body.data.accessToken, env.JWT_ACCESS_SECRET);
    expect(decoded.sub).toBe(activeUser._id.toString());
    expect(decoded.role).toBe(ROLES.TRAINEE);
  });

  it('3. should issue a new httpOnly refresh cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res.status).toBe(200);
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie).toContain('HttpOnly');
    expect(refreshCookie).toContain('SameSite=Strict');
    expect(refreshCookie).toContain('Path=/api/v1/auth');

    // Token in cookie should differ from the original
    const newRawToken = refreshCookie.split(';')[0].split('=')[1];
    expect(newRawToken).not.toBe(activeTokens.refreshToken);
  });

  it('4. should mark the old session as consumed (revokedAt and replacedByJti)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res.status).toBe(200);

    const oldSession = await RefreshSession.findById(activeSession._id);
    expect(oldSession.revokedAt).not.toBeNull();
    expect(oldSession.replacedByJti).toBeDefined();
    expect(typeof oldSession.replacedByJti).toBe('string');
  });

  it('5. replacement session should retain the original familyId', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res.status).toBe(200);

    const oldSession = await RefreshSession.findById(activeSession._id);
    const replacementSession = await RefreshSession.findOne({ jti: oldSession.replacedByJti });

    expect(replacementSession).toBeTruthy();
    expect(replacementSession.familyId).toBe(activeSession.familyId);
    expect(replacementSession.userId.toString()).toBe(activeUser._id.toString());
    expect(replacementSession.revokedAt).toBeNull();
  });

  it('6. should store only SHA-256 token hashes, never raw tokens', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res.status).toBe(200);

    const oldSession = await RefreshSession.findById(activeSession._id);
    const replacementSession = await RefreshSession.findOne({ jti: oldSession.replacedByJti });

    expect(replacementSession.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(replacementSession)).not.toContain(activeTokens.refreshToken);
  });

  it('7. should reject missing refresh cookie with 401 UNAUTHORIZED', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('8. should reject invalid or tampered token with 401 UNAUTHORIZED and not revoke session family', async () => {
    const tampered = activeTokens.refreshToken.slice(0, -6) + 'abcdef';
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${tampered}`]);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(res.headers['set-cookie']).toBeUndefined();

    // Verify session family was NOT revoked
    const session = await RefreshSession.findById(activeSession._id);
    expect(session.revokedAt).toBeNull();
  });

  it('8b. should not revoke session family when presented token hash mismatches stored session', async () => {
    // Create a session whose stored tokenHash does not match the presented token
    const mismatchedTokens = generateTokens(activeUser);
    const fakeHash = '0'.repeat(64);
    const mismatchedSession = await RefreshSession.create({
      userId: activeUser._id,
      tokenHash: fakeHash,
      jti: mismatchedTokens.jti,
      familyId: crypto.randomUUID(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${mismatchedTokens.refreshToken}`]);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');

    // Verify session was NOT marked revoked
    const session = await RefreshSession.findById(mismatchedSession._id);
    expect(session.revokedAt).toBeNull();
  });

  it('9. should reject expired session with 401 SESSION_EXPIRED', async () => {
    await RefreshSession.findByIdAndUpdate(activeSession._id, {
      expiresAt: new Date(Date.now() - 10000),
    });

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('SESSION_EXPIRED');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('10. should trigger family-wide revocation when a reused predecessor token is presented', async () => {
    // 1st rotation: consumes activeTokens
    const res1 = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res1.status).toBe(200);

    const oldSession = await RefreshSession.findById(activeSession._id);
    const replacementSession = await RefreshSession.findOne({ jti: oldSession.replacedByJti });
    expect(replacementSession.revokedAt).toBeNull();

    // 2nd presentation of activeTokens (replay attack!):
    const res2 = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res2.status).toBe(401);
    expect(res2.body.error.code).toBe('REVOKED_SESSION_REUSE');

    // The replacement session in this family must now be revoked too!
    const recheckedReplacement = await RefreshSession.findById(replacementSession._id);
    expect(recheckedReplacement.revokedAt).not.toBeNull();
  });

  it('11. should preserve an unrelated session family when another family is revoked', async () => {
    // Create an independent session family for the same user
    const otherTokens = generateTokens(activeUser);
    const otherFamilyId = crypto.randomUUID();
    const otherSession = await RefreshSession.create({
      userId: activeUser._id,
      tokenHash: hashToken(otherTokens.refreshToken),
      jti: otherTokens.jti,
      familyId: otherFamilyId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    // Rotate activeSession once
    await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    // Replay activeSession (triggers revocation of activeSession's family)
    const resReplay = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(resReplay.status).toBe(401);
    expect(resReplay.body.error.code).toBe('REVOKED_SESSION_REUSE');

    // Unrelated session family must remain ACTIVE
    const recheckedOther = await RefreshSession.findById(otherSession._id);
    expect(recheckedOther.revokedAt).toBeNull();

    // And otherTokens can still be refreshed successfully
    const resOtherRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${otherTokens.refreshToken}`]);

    expect(resOtherRefresh.status).toBe(200);
  });

  it('12. should reject refresh if user is no longer active with 403 ACCOUNT_INACTIVE', async () => {
    await User.findByIdAndUpdate(activeUser._id, { status: USER_STATUS.SUSPENDED });

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ACCOUNT_INACTIVE');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('13. should reject invalid Origin with 403 CSRF_ORIGIN_INVALID', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', 'http://malicious-site.com')
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('CSRF_ORIGIN_INVALID');
  });

  it('14. should succeed when Origin is missing but valid Referer is present', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Referer', 'http://localhost:5173/dashboard')
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('15. should reject request when both Origin and Referer are missing or invalid', async () => {
    // Missing both
    const resMissingBoth = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(resMissingBoth.status).toBe(403);
    expect(resMissingBoth.body.error.code).toBe('CSRF_ORIGIN_INVALID');

    // Invalid referer
    const resInvalidReferer = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Referer', 'http://evil.com/phish')
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(resInvalidReferer.status).toBe(403);
    expect(resInvalidReferer.body.error.code).toBe('CSRF_ORIGIN_INVALID');
  });

  it('16. transaction failure should not issue a cookie or leave a replacement session', async () => {
    const spy = vi.spyOn(RefreshSession, 'create').mockRejectedValueOnce(new Error('Transaction mock failure'));

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', validOrigin)
      .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]);

    expect(res.status).toBe(500);
    expect(res.headers['set-cookie']).toBeUndefined();

    // Verify transaction rollback: old session was not consumed
    const oldSession = await RefreshSession.findById(activeSession._id);
    expect(oldSession.revokedAt).toBeNull();

    // No replacement session was created
    const count = await RefreshSession.countDocuments({ familyId: activeSession.familyId });
    expect(count).toBe(1);

    spy.mockRestore();
  });

  it('17. competing requests cannot both consume the same active session', async () => {
    const [resA, resB] = await Promise.all([
      request(app)
        .post('/api/v1/auth/refresh')
        .set('Origin', validOrigin)
        .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]),
      request(app)
        .post('/api/v1/auth/refresh')
        .set('Origin', validOrigin)
        .set('Cookie', [`refreshToken=${activeTokens.refreshToken}`]),
    ]);

    // Exactly one should succeed, or if simultaneous collision occurs, one succeeds and the other gets rejected
    const statuses = [resA.status, resB.status];
    expect(statuses).toContain(200);

    // Both cannot succeed with 200
    const successCount = statuses.filter((s) => s === 200).length;
    expect(successCount).toBe(1);

    // The other request must be rejected
    const failedStatus = statuses.find((s) => s !== 200);
    expect([401, 403]).toContain(failedStatus);
  });
});
