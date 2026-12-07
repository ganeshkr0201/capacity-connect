import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockResendSend = vi.fn();
vi.mock('resend', () => ({
  Resend: vi.fn(),
}));

import { Resend } from 'resend';
import { env } from '../config/environment.js';
import { sendOtpEmail } from './mail.service.js';

describe('mail.service (Resend-only)', () => {
  const originalEnv = { ...env };

  beforeEach(() => {
    Resend.mockImplementation(() => ({
      emails: {
        send: mockResendSend,
      },
    }));
  });

  afterEach(() => {
    Object.assign(env, originalEnv);
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('uses safe non-network noop delivery when RESEND_API_KEY is missing or placeholder in non-production', async () => {
    env.NODE_ENV = 'development';
    env.RESEND_API_KEY = 're_your_api_key';

    const info = await sendOtpEmail('user@example.com', '123456', 'register');

    expect(mockResendSend).not.toHaveBeenCalled();
    expect(info.messageId).toBeDefined();
    expect(info.provider).toBe('noop');
  });

  it('throws clean 503 EMAIL_SERVICE_UNAVAILABLE when RESEND_API_KEY is missing in production', async () => {
    env.NODE_ENV = 'production';
    env.RESEND_API_KEY = undefined;

    await expect(sendOtpEmail('user@example.com', '123456', 'register')).rejects.toMatchObject({
      statusCode: 503,
      code: 'EMAIL_SERVICE_UNAVAILABLE',
    });
  });

  it('sends OTP email exclusively via Resend when RESEND_API_KEY is configured', async () => {
    env.NODE_ENV = 'production';
    env.RESEND_API_KEY = 're_test_valid_key';
    env.RESEND_FROM = 'onboarding@resend.dev';

    mockResendSend.mockResolvedValueOnce({ data: { id: 'resend-msg-123' }, error: null });

    const info = await sendOtpEmail('learner@example.com', '654321', 'register');

    expect(Resend).toHaveBeenCalledWith('re_test_valid_key');
    expect(mockResendSend).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'onboarding@resend.dev',
        to: 'learner@example.com',
        subject: 'Capacity Connect — Verify Your Email',
        html: expect.stringContaining('654321'),
      })
    );
    expect(info.messageId).toBe('resend-msg-123');
    expect(info.provider).toBe('resend');
  });

  it('defaults Resend sender to EMAIL_FROM when RESEND_FROM is not set and handles reset_password', async () => {
    env.NODE_ENV = 'development';
    env.RESEND_API_KEY = 're_test_valid_key';
    env.RESEND_FROM = undefined;
    env.EMAIL_FROM = 'noreply@capacityconnect.com';

    mockResendSend.mockResolvedValueOnce({ data: { id: 'resend-msg-456' }, error: null });

    const info = await sendOtpEmail('reset@example.com', '789012', 'reset_password');

    expect(mockResendSend).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'noreply@capacityconnect.com',
        to: 'reset@example.com',
        subject: 'Capacity Connect — Password Reset Code',
        html: expect.stringContaining('789012'),
      })
    );
    expect(info.messageId).toBe('resend-msg-456');
    expect(info.provider).toBe('resend');
  });

  it('prefers OTP_FROM_EMAIL over RESEND_FROM and EMAIL_FROM when configured', async () => {
    env.NODE_ENV = 'development';
    env.RESEND_API_KEY = 're_test_valid_key';
    env.OTP_FROM_EMAIL = 'CapacityConnect <noreply@mail.example.org>';
    env.RESEND_FROM = 'onboarding@resend.dev';
    env.EMAIL_FROM = 'noreply@capacityconnect.com';

    mockResendSend.mockResolvedValueOnce({ data: { id: 'resend-msg-789' }, error: null });

    const info = await sendOtpEmail('learner@example.com', '246810', 'register');

    expect(mockResendSend).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'CapacityConnect <noreply@mail.example.org>',
        to: 'learner@example.com',
      })
    );
    expect(info.messageId).toBe('resend-msg-789');
  });

  it('throws clean 503 EMAIL_DELIVERY_FAILED without leaking raw errors when Resend returns an error or rejects', async () => {
    env.NODE_ENV = 'production';
    env.RESEND_API_KEY = 're_test_bad_key';
    env.RESEND_FROM = 'onboarding@resend.dev';

    mockResendSend.mockResolvedValueOnce({
      data: null,
      error: { name: 'validation_error', message: 'API key re_test_bad_key is invalid' },
    });

    await expect(sendOtpEmail('user@example.com', '123456', 'register')).rejects.toMatchObject({
      statusCode: 503,
      code: 'EMAIL_DELIVERY_FAILED',
      message: 'Unable to send verification email right now. Please try again later.',
    });

    mockResendSend.mockRejectedValueOnce(new Error('fetch failed ECONNREFUSED'));

    await expect(sendOtpEmail('user@example.com', '123456', 'reset_password')).rejects.toMatchObject({
      statusCode: 503,
      code: 'EMAIL_DELIVERY_FAILED',
      message: 'Unable to send verification email right now. Please try again later.',
    });
  });

  it('returns actionable 503 EMAIL_SANDBOX_RESTRICTED in non-production when Resend rejects unverified domain recipient', async () => {
    env.NODE_ENV = 'development';
    env.RESEND_API_KEY = 're_test_valid_key';
    env.RESEND_FROM = 'onboarding@resend.dev';

    mockResendSend.mockResolvedValueOnce({
      data: null,
      error: {
        name: 'validation_error',
        message:
          'You can only send testing emails to your own email address (owner@example.com). To send emails to other recipients, please verify a domain at resend.com/domains, and change the `from` address to an email using this domain.',
      },
    });

    await expect(sendOtpEmail('other@example.com', '123456', 'register')).rejects.toMatchObject({
      statusCode: 503,
      code: 'EMAIL_SANDBOX_RESTRICTED',
      message: expect.stringContaining('resend.com/domains'),
    });
  });
});
