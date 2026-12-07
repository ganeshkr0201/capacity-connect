import crypto from 'crypto';
import { Resend } from 'resend';
import { env } from '../config/environment.js';
import { logger } from '../config/logger.js';
import { ApiError } from '../utils/ApiError.js';

const PLACEHOLDER_RESEND_KEYS = new Set(['re_your_api_key', 'your-resend-api-key', 'change_me']);

function isResendConfigured() {
  if (!env.RESEND_API_KEY) {
    return false;
  }
  const key = env.RESEND_API_KEY.trim();
  if (!key || PLACEHOLDER_RESEND_KEYS.has(key.toLowerCase())) {
    return false;
  }
  return true;
}

function buildDeliveryFailedError() {
  return new ApiError(
    503,
    'Unable to send verification email right now. Please try again later.',
    'EMAIL_DELIVERY_FAILED'
  );
}

function resolveSenderEmail() {
  return (
    env.OTP_FROM_EMAIL?.trim() ||
    env.RESEND_FROM?.trim() ||
    env.EMAIL_FROM?.trim() ||
    'onboarding@resend.dev'
  );
}

export async function sendOtpEmail(toEmail, otp, purpose) {
  const isReset = purpose === 'reset_password';
  const subject = isReset
    ? 'Capacity Connect — Password Reset Code'
    : 'Capacity Connect — Verify Your Email';

  const text = isReset
    ? `Your Capacity Connect password reset code is: ${otp}. This code expires in 10 minutes.`
    : `Your Capacity Connect verification code is: ${otp}. This code expires in 10 minutes.`;

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; color: #1B1F2A; line-height: 1.5;">
      <h2 style="color: #233A8C;">${subject}</h2>
      <p>${isReset ? 'Use the code below to reset your password:' : 'Use the code below to verify your email address:'}</p>
      <p style="font-size: 24px; font-weight: 700; letter-spacing: 4px; color: #233A8C;">${otp}</p>
      <p style="color: #5B6272; font-size: 13px;">This code expires in 10 minutes. If you did not request this, you can safely ignore this email.</p>
    </div>
  `;

  if (!isResendConfigured()) {
    if (env.NODE_ENV === 'production') {
      throw new ApiError(
        503,
        'Email delivery service is not configured. Please contact an administrator.',
        'EMAIL_SERVICE_UNAVAILABLE'
      );
    }

    const messageId = `noop-${crypto.randomUUID()}`;
    logger.info(`Email delivery skipped in ${env.NODE_ENV} mode (RESEND_API_KEY not configured)`, {
      purpose,
      messageId,
    });
    return { messageId, provider: 'noop' };
  }

  const from = resolveSenderEmail();

  try {
    const resend = new Resend(env.RESEND_API_KEY.trim());

    const { data, error } = await resend.emails.send({
      from,
      to: toEmail,
      subject,
      text,
      html,
    });

    if (error) {
      throw new Error(error.message || 'Resend delivery error');
    }

    const messageId = data?.id || 'resend-dispatched';
    logger.info(`Email dispatched via Resend (${purpose})`, { messageId });
    return { messageId, provider: 'resend' };
  } catch (resendError) {
    logger.error(`Resend dispatch failed (${purpose}): ${resendError.message}`);
    if (
      env.NODE_ENV !== 'production' &&
      /testing emails to your own email address|verify a domain/i.test(resendError.message || '')
    ) {
      throw new ApiError(
        503,
        from.includes('onboarding@resend.dev')
          ? 'Resend sandbox mode (onboarding@resend.dev) only sends to your Resend account email. Set OTP_FROM_EMAIL / RESEND_FROM to your verified domain or register with your Resend account email.'
          : 'Resend rejected the sender domain. Confirm your domain is verified at resend.com/domains.',
        'EMAIL_SANDBOX_RESTRICTED'
      );
    }
    throw buildDeliveryFailedError();
  }
}
