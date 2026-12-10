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

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendSupportNotificationEmail({
  type = 'ticket',
  ticketId,
  user,
  subject,
  description,
  phone,
  notes,
}) {
  const toEmail = env.SUPPORT_EMAIL || 'support@capacityconnect.in';
  const userName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || 'User';
  const isCallback = type === 'callback';
  const emailSubject = isCallback
    ? `[Capacity Connect] Callback Request #${ticketId} from ${userName}`
    : `[Capacity Connect] Support Ticket #${ticketId}: ${subject || 'New Issue'}`;

  const textLines = [
    `Type: ${isCallback ? 'Callback Request' : 'Support Ticket'}`,
    `Reference ID: ${ticketId}`,
    `User: ${userName} (${user?.email || 'unknown'})`,
    `Role: ${user?.role || 'unknown'}`,
    subject ? `Subject: ${subject}` : null,
    description ? `Description:\n${description}` : null,
    phone ? `Callback Phone: ${phone}` : null,
    notes ? `Notes: ${notes}` : null,
  ].filter(Boolean);

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; color: #1B1F2A; line-height: 1.5;">
      <h2 style="color: #283987;">${escapeHtml(emailSubject)}</h2>
      <p><strong>Reference ID:</strong> ${escapeHtml(ticketId)}</p>
      <p><strong>User:</strong> ${escapeHtml(userName)} (${escapeHtml(user?.email || 'unknown')})</p>
      <p><strong>Role:</strong> ${escapeHtml(user?.role || 'unknown')}</p>
      ${subject ? `<p><strong>Subject:</strong> ${escapeHtml(subject)}</p>` : ''}
      ${description ? `<p><strong>Description:</strong><br/>${escapeHtml(description)}</p>` : ''}
      ${phone ? `<p><strong>Callback Phone:</strong> ${escapeHtml(phone)}</p>` : ''}
      ${notes ? `<p><strong>Notes:</strong> ${escapeHtml(notes)}</p>` : ''}
    </div>
  `;

  if (!isResendConfigured()) {
    logger.info('Support notification skipped (RESEND_API_KEY not configured)', {
      type,
      ticketId,
      toEmail,
    });
    return { delivered: false, provider: 'noop' };
  }

  const from = resolveSenderEmail();
  try {
    const resend = new Resend(env.RESEND_API_KEY.trim());
    const { data, error } = await resend.emails.send({
      from,
      to: toEmail,
      ...(user?.email ? { replyTo: user.email } : {}),
      subject: emailSubject,
      text: textLines.join('\n'),
      html,
    });

    if (error) {
      throw new Error(error.message || 'Resend delivery error');
    }

    const messageId = data?.id || 'resend-dispatched';
    logger.info(`Support notification dispatched via Resend (${type})`, { ticketId, messageId });
    return { delivered: true, messageId, provider: 'resend' };
  } catch (err) {
    logger.warn(`Support notification delivery failed (${type}): ${err.message}`, { ticketId });
    return { delivered: false, provider: 'resend', error: err.message };
  }
}

export async function sendSupportReplyEmail({
  toEmail,
  ticketId,
  subject,
  replyMessage,
  status = 'Resolved',
}) {
  if (!toEmail) {
    return { delivered: false, provider: 'noop' };
  }

  const emailSubject = `Re: [Capacity Connect] Support Ticket #${ticketId}: ${subject || 'Support Update'}`;
  const text = [
    `Your support ticket (#${ticketId}) has been updated (Status: ${status}).`,
    '',
    'Support Reply:',
    replyMessage,
  ].join('\n');
  const html = `
    <div style="font-family: Inter, Arial, sans-serif; color: #1B1F2A; line-height: 1.5;">
      <h2 style="color: #283987;">Support Ticket Update (#${escapeHtml(ticketId)})</h2>
      <p><strong>Status:</strong> ${escapeHtml(status)}</p>
      <p><strong>Support Reply:</strong><br/>${escapeHtml(replyMessage)}</p>
    </div>
  `;

  if (!isResendConfigured()) {
    logger.info('Support reply email skipped (RESEND_API_KEY not configured)', { ticketId });
    return { delivered: false, provider: 'noop' };
  }

  const from = resolveSenderEmail();
  try {
    const resend = new Resend(env.RESEND_API_KEY.trim());
    const { data, error } = await resend.emails.send({
      from,
      to: toEmail,
      subject: emailSubject,
      text,
      html,
    });
    if (error) {
      throw new Error(error.message || 'Resend delivery error');
    }
    return { delivered: true, messageId: data?.id || 'resend-dispatched', provider: 'resend' };
  } catch (err) {
    logger.warn(`Support reply email failed: ${err.message}`, { ticketId });
    return { delivered: false, provider: 'resend', error: err.message };
  }
}
