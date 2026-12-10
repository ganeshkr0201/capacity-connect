import crypto from 'crypto';
import mongoose from 'mongoose';
import { z } from 'zod';
import { SupportTicket } from '../../models/traineePortal.models.js';
import { User } from '../../models/user.model.js';
import { sendSupportReplyEmail } from '../../services/mail.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

export const replyTicketSchema = z
  .object({
    message: z.string().trim().min(1, 'Reply message is required').max(4000),
    status: z.enum(['Open', 'In progress', 'Resolved']).optional(),
  })
  .strict();

export const updateTicketStatusSchema = z
  .object({
    status: z.enum(['Open', 'In progress', 'Resolved']),
  })
  .strict();

function stripQuotedEmailReply(rawText) {
  const text = String(rawText || '').replace(/\r\n/g, '\n');
  const lines = [];
  for (const line of text.split('\n')) {
    if (/^On .+ wrote:\s*$/i.test(line.trim())) break;
    if (/^From:\s+/i.test(line.trim())) break;
    if (line.trim().startsWith('>')) continue;
    lines.push(line);
  }
  return lines.join('\n').trim() || text.trim();
}

function verifyWebhookSignature(rawBody, signatureHeader, secret) {
  if (!secret || !signatureHeader || typeof rawBody !== 'string') {
    return false;
  }
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const provided = String(signatureHeader).replace(/^sha256=/i, '').trim();
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export async function listAllTickets(_req, res, next) {
  try {
    const tickets = await SupportTicket.find({})
      .populate('userId', 'firstName lastName email role')
      .sort({ createdAt: -1 });
    return ApiResponse.success(res, { tickets });
  } catch (error) {
    next(error);
  }
}

export async function replyToTicket(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(ApiError.badRequest('Invalid ticket id'));
    }

    const ticket = await SupportTicket.findById(id);
    if (!ticket) {
      return next(ApiError.notFound('Support ticket not found'));
    }

    const nextStatus = req.body.status || 'Resolved';
    const senderName =
      [req.user?.firstName, req.user?.lastName].filter(Boolean).join(' ') ||
      'Capacity Connect Support';

    ticket.replies.push({
      senderRole: 'admin',
      senderName,
      message: req.body.message,
      createdAt: new Date(),
    });
    ticket.status = nextStatus;
    ticket.resolvedAt = nextStatus === 'Resolved' ? new Date() : null;
    await ticket.save();

    const owner = await User.findById(ticket.userId).select('email').lean();
    if (owner?.email) {
      await sendSupportReplyEmail({
        toEmail: owner.email,
        ticketId: ticket.id || ticket._id.toString(),
        subject: ticket.subject,
        replyMessage: req.body.message,
        status: ticket.status,
      });
    }

    return ApiResponse.success(res, { ticket });
  } catch (error) {
    next(error);
  }
}

export async function updateTicketStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(ApiError.badRequest('Invalid ticket id'));
    }

    const ticket = await SupportTicket.findById(id);
    if (!ticket) {
      return next(ApiError.notFound('Support ticket not found'));
    }

    ticket.status = req.body.status;
    ticket.resolvedAt = req.body.status === 'Resolved' ? new Date() : null;
    await ticket.save();

    return ApiResponse.success(res, { ticket });
  } catch (error) {
    next(error);
  }
}

export async function handleResendInboundWebhook(req, res, next) {
  try {
    const secret = process.env.RESEND_WEBHOOK_SECRET;
    const sig = req.headers['x-webhook-signature'] || req.headers['svix-signature'];
    const rawBody =
      typeof req.rawBody === 'string' ? req.rawBody : JSON.stringify(req.body || {});

    if (!verifyWebhookSignature(rawBody, sig, secret)) {
      return next(ApiError.unauthorized('Invalid webhook signature'));
    }

    const payload = req.body?.data || req.body || {};
    const subject = String(payload.subject || '');
    const match = subject.match(/#([a-f\d]{24})/i);
    if (!match) {
      return next(ApiError.badRequest('Ticket reference ID not found in email subject'));
    }

    const ticket = await SupportTicket.findById(match[1]);
    if (!ticket) {
      return next(ApiError.notFound('Support ticket not found'));
    }

    const rawMessage = payload.text || String(payload.html || '').replace(/<[^>]+>/g, ' ');
    const cleanReply = stripQuotedEmailReply(rawMessage);
    if (!cleanReply) {
      return next(ApiError.badRequest('Inbound reply body is empty'));
    }

    ticket.replies.push({
      senderRole: 'support',
      senderName: 'Capacity Connect Support',
      message: cleanReply.slice(0, 4000),
      createdAt: new Date(),
    });
    ticket.status = 'Resolved';
    ticket.resolvedAt = new Date();
    await ticket.save();

    return ApiResponse.success(res, { ticket });
  } catch (error) {
    next(error);
  }
}
