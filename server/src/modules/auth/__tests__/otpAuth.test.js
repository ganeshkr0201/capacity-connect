import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';

const { mockResendSend, MockResend } = vi.hoisted(() => {
  const send = vi.fn();
  const ctor = vi.fn().mockImplementation(() => ({
    emails: { send },
  }));
  return { mockResendSend: send, MockResend: ctor };
});

vi.mock('resend', () => ({
  Resend: MockResend,
}));

import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { EmailOtp } from '../../../models/emailOtp.model.js';
import { RefreshSession } from '../../../models/refreshSession.model.js';
import { hashPassword } from '../../../services/password.service.js';
import * as mailService from '../../../services/mail.service.js';

describe('OTP Registration & Password Reset Flows', () => {
  const app = getTestApp();

  beforeEach(() => {
    vi.restoreAllMocks();
    MockResend.mockImplementation(() => ({
      emails: { send: mockResendSend },
    }));
  });

  describe('POST /api/v1/auth/register/request-otp', () => {
    it('hashes OTP in database and sends email without storing plaintext OTP', async () => {
      const sendSpy = vi.spyOn(mailService, 'sendOtpEmail').mockResolvedValueOnce({
        messageId: 'test-msg-id',
      });

      const res = await request(app)
        .post('/api/v1/auth/register/request-otp')
        .send({ email: 'new.learner@example.com' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(sendSpy).toHaveBeenCalledOnce();
      const [toEmail, plainOtp, purpose] = sendSpy.mock.calls[0];
      expect(toEmail).toBe('new.learner@example.com');
      expect(plainOtp).toMatch(/^\d{6}$/);
      expect(purpose).toBe('register');

      const record = await EmailOtp.findOne({
        email: 'new.learner@example.com',
        purpose: 'register',
      });
      expect(record).toBeTruthy();
      expect(record.otpHash).not.toBe(plainOtp);
      expect(record.otpHash).toBe(crypto.createHash('sha256').update(plainOtp).digest('hex'));
    });

    it('rejects already-registered email with 409 CONFLICT', async () => {
      await User.create({
        email: 'existing@example.com',
        passwordHash: await hashPassword('Password123!'),
        firstName: 'Existing',
        lastName: 'User',
        role: ROLES.TRAINEE,
        status: USER_STATUS.ACTIVE,
      });

      const res = await request(app)
        .post('/api/v1/auth/register/request-otp')
        .send({ email: 'existing@example.com' });

      expect(res.status).toBe(409);
    });
  });

  describe('POST /api/v1/auth/register OTP verification', () => {
    it('rejects invalid OTP and locks after max attempts', async () => {
      const sendSpy = vi.spyOn(mailService, 'sendOtpEmail').mockResolvedValue({
        messageId: 'test-msg-id',
      });

      await request(app)
        .post('/api/v1/auth/register/request-otp')
        .send({ email: 'otp.test@example.com' });
      expect(sendSpy).toHaveBeenCalled();

      const payload = {
        email: 'otp.test@example.com',
        password: 'Password123!',
        firstName: 'Otp',
        lastName: 'Tester',
        role: ROLES.TRAINEE,
        otp: '000000',
      };

      for (let i = 0; i < 5; i++) {
        const failRes = await request(app).post('/api/v1/auth/register').send(payload);
        expect(failRes.status).toBe(400);
      }

      const lockedRes = await request(app).post('/api/v1/auth/register').send(payload);
      expect(lockedRes.status).toBe(429);
      expect(lockedRes.body.error.code).toBe('OTP_ATTEMPTS_EXCEEDED');
    });

    it('rejects expired OTP with 400 OTP_EXPIRED', async () => {
      await EmailOtp.create({
        email: 'expired.otp@example.com',
        purpose: 'register',
        otpHash: crypto.createHash('sha256').update('123456').digest('hex'),
        expiresAt: new Date(Date.now() - 1000),
      });

      const res = await request(app).post('/api/v1/auth/register').send({
        email: 'expired.otp@example.com',
        password: 'Password123!',
        firstName: 'Expired',
        lastName: 'Otp',
        role: ROLES.TRAINEE,
        otp: '123456',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('OTP_EXPIRED');
    });
  });

  describe('POST /api/v1/auth/forgot-password & /reset-password', () => {
    it('returns non-enumerating 200 for unknown email without sending mail', async () => {
      const sendSpy = vi.spyOn(mailService, 'sendOtpEmail').mockResolvedValue({
        messageId: 'test-msg-id',
      });

      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'nobody@example.com' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(sendSpy).not.toHaveBeenCalled();
    });

    it('sends reset OTP, resets password, revokes active sessions, and allows login with new password', async () => {
      const user = await User.create({
        email: 'reset.me@example.com',
        passwordHash: await hashPassword('OldPassword123!'),
        firstName: 'Reset',
        lastName: 'User',
        role: ROLES.TRAINEE,
        status: USER_STATUS.ACTIVE,
      });

      await RefreshSession.create({
        userId: user._id,
        tokenHash: 'hash1',
        jti: 'jti-reset-1',
        familyId: 'fam-reset-1',
        expiresAt: new Date(Date.now() + 60000),
      });

      const sendSpy = vi.spyOn(mailService, 'sendOtpEmail').mockResolvedValue({
        messageId: 'test-msg-id',
      });

      const forgotRes = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'reset.me@example.com' });
      expect(forgotRes.status).toBe(200);
      expect(sendSpy).toHaveBeenCalledOnce();
      const plainOtp = sendSpy.mock.calls[0][1];

      const resetRes = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          email: 'reset.me@example.com',
          otp: plainOtp,
          password: 'NewPassword123!',
        });
      expect(resetRes.status).toBe(200);

      const activeSessions = await RefreshSession.countDocuments({
        userId: user._id,
        revokedAt: null,
      });
      expect(activeSessions).toBe(0);

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'reset.me@example.com', password: 'NewPassword123!' });
      expect(loginRes.status).toBe(200);
    });
  });

  describe('End-to-end OTP delivery with Resend', () => {
    it('delivers OTP via Resend when RESEND_API_KEY is configured and completes registration', async () => {
      const { env } = await import('../../../config/environment.js');
      const originalResendKey = env.RESEND_API_KEY;
      const originalResendFrom = env.RESEND_FROM;
      mockResendSend.mockResolvedValueOnce({ data: { id: 'e2e-resend-1' }, error: null });

      try {
        env.RESEND_API_KEY = 're_e2e_test_key';
        env.RESEND_FROM = 'onboarding@resend.dev';

        const otpRes = await request(app)
          .post('/api/v1/auth/register/request-otp')
          .send({ email: 'resend.e2e@example.com' });

        expect(otpRes.status).toBe(200);
        expect(MockResend).toHaveBeenCalledWith('re_e2e_test_key');
        expect(mockResendSend).toHaveBeenCalledOnce();

        const sentHtml = mockResendSend.mock.calls[0][0].html;
        const otpMatch = sentHtml.match(/\b(\d{6})\b/);
        expect(otpMatch).toBeTruthy();

        const registerRes = await request(app).post('/api/v1/auth/register').send({
          email: 'resend.e2e@example.com',
          password: 'Password123!',
          firstName: 'Resend',
          lastName: 'Learner',
          role: ROLES.TRAINEE,
          otp: otpMatch[1],
        });

        expect(registerRes.status).toBe(201);
        expect(registerRes.body.data.user.email).toBe('resend.e2e@example.com');
      } finally {
        env.RESEND_API_KEY = originalResendKey;
        env.RESEND_FROM = originalResendFrom;
        mockResendSend.mockReset();
        MockResend.mockClear();
      }
    });
  });
});
