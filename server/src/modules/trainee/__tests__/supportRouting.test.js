import { beforeEach, describe, expect, it, vi } from 'vitest';
import crypto from 'crypto';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import { User } from '../../../models/user.model.js';
import { SupportTicket, CallbackRequest } from '../../../models/traineePortal.models.js';
import { generateTokens } from '../../../services/token.service.js';
import * as mailService from '../../../services/mail.service.js';

const app = getTestApp();

describe('Support Phone & Email Routing to support@capacityconnect.in', () => {
  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      SupportTicket.deleteMany({}),
      CallbackRequest.deleteMany({}),
    ]);
    vi.restoreAllMocks();
  });

  it('returns +91 6205106008 in explore-meta counsellorPhone', async () => {
    const trainee = await User.create({
      firstName: 'Asha',
      lastName: 'Rao',
      email: 'asha-phone@example.com',
      passwordHash: 'hashed',
      role: 'trainee',
      status: 'active',
    });
    const { accessToken } = generateTokens(trainee);

    const res = await request(app)
      .get('/api/v1/trainee/explore-meta')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.counsellorPhone).toBe('+91 6205106008');
  });

  it('persists support ticket and dispatches notification email to support@capacityconnect.in', async () => {
    const trainee = await User.create({
      firstName: 'Asha',
      lastName: 'Rao',
      email: 'asha-ticket@example.com',
      passwordHash: 'hashed',
      role: 'trainee',
      status: 'active',
    });
    const { accessToken } = generateTokens(trainee);

    const spy = vi
      .spyOn(mailService, 'sendSupportNotificationEmail')
      .mockResolvedValue({ messageId: 'msg-1', provider: 'resend' });

    const res = await request(app)
      .post('/api/v1/trainee/tickets')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        subject: 'Cannot open Module 2',
        description: 'Video stops loading after 10 seconds.',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.ticket.subject).toBe('Cannot open Module 2');
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'ticket',
        subject: 'Cannot open Module 2',
        description: 'Video stops loading after 10 seconds.',
        user: expect.objectContaining({
          email: 'asha-ticket@example.com',
          role: 'trainee',
        }),
      })
    );
  });

  it('persists callback request and dispatches notification email to support@capacityconnect.in even if email delivery fails', async () => {
    const trainee = await User.create({
      firstName: 'Asha',
      lastName: 'Rao',
      email: 'asha-cb@example.com',
      passwordHash: 'hashed',
      role: 'trainee',
      status: 'active',
    });
    const { accessToken } = generateTokens(trainee);

    const spy = vi
      .spyOn(mailService, 'sendSupportNotificationEmail')
      .mockRejectedValue(new Error('Sandbox limit'));

    const res = await request(app)
      .post('/api/v1/trainee/callbacks')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        phone: '6205106008',
        notes: 'Call back after 5 PM',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.callback.phone).toBe('6205106008');
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'callback',
        phone: '6205106008',
        notes: 'Call back after 5 PM',
      })
    );
  });

  it('allows admin to list tickets, reply (auto-resolving to Resolved), and update status while blocking non-admins', async () => {
    const trainee = await User.create({
      firstName: 'Riya',
      lastName: 'Singh',
      email: 'riya-reply@example.com',
      passwordHash: 'hashed',
      role: 'trainee',
      status: 'active',
    });
    const admin = await User.create({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin-reply@example.com',
      passwordHash: 'hashed',
      role: 'admin',
      status: 'active',
    });
    const traineeToken = generateTokens(trainee).accessToken;
    const adminToken = generateTokens(admin).accessToken;

    const ticket = await SupportTicket.create({
      userId: trainee._id,
      subject: 'Testing - We can reply issue or not?',
      description: 'Need help with quiz submission.',
    });

    const forbiddenRes = await request(app)
      .get('/api/v1/admin/tickets')
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(forbiddenRes.status).toBe(403);

    const listRes = await request(app)
      .get('/api/v1/admin/tickets')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.tickets).toHaveLength(1);

    const replySpy = vi
      .spyOn(mailService, 'sendSupportReplyEmail')
      .mockResolvedValue({ delivered: true, provider: 'resend' });

    const replyRes = await request(app)
      .post(`/api/v1/admin/tickets/${ticket._id}/reply`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ message: 'Your quiz submission has been reset. You can retry now.' });

    expect(replyRes.status).toBe(200);
    expect(replyRes.body.data.ticket.status).toBe('Resolved');
    expect(replyRes.body.data.ticket.resolvedAt).toBeTruthy();
    expect(replyRes.body.data.ticket.replies).toHaveLength(1);
    expect(replyRes.body.data.ticket.replies[0].message).toBe(
      'Your quiz submission has been reset. You can retry now.'
    );
    expect(replySpy).toHaveBeenCalledOnce();

    // Trainee sees Resolved status and reply in My Issues API
    const traineeList = await request(app)
      .get('/api/v1/trainee/tickets')
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(traineeList.status).toBe(200);
    expect(traineeList.body.data.tickets[0].status).toBe('Resolved');
    expect(traineeList.body.data.tickets[0].replies).toHaveLength(1);

    // Admin can also manually toggle status
    const statusRes = await request(app)
      .patch(`/api/v1/admin/tickets/${ticket._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'In progress' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.ticket.status).toBe('In progress');
    expect(statusRes.body.data.ticket.resolvedAt).toBeNull();
  });

  it('verifies inbound email webhook signature, appends reply, and auto-resolves ticket', async () => {
    const trainee = await User.create({
      firstName: 'Riya',
      lastName: 'Singh',
      email: 'riya-webhook@example.com',
      passwordHash: 'hashed',
      role: 'trainee',
      status: 'active',
    });
    const ticket = await SupportTicket.create({
      userId: trainee._id,
      subject: 'Testing - We can reply issue or not?',
      description: 'Initial issue details.',
    });

    process.env.RESEND_WEBHOOK_SECRET = 'test_webhook_secret_32_chars_min';
    const payload = JSON.stringify({
      type: 'email.received',
      data: {
        from: 'support@capacityconnect.in',
        subject: `Re: [Capacity Connect] Support Ticket #${ticket._id}: Testing - We can reply issue or not?`,
        text: 'Resolved from support inbox.\n\nOn Tue, Support wrote:\n> old quoted text',
      },
    });

    const badRes = await request(app)
      .post('/api/v1/webhooks/resend-inbound')
      .set('Content-Type', 'application/json')
      .set('x-webhook-signature', 'invalid-sig')
      .send(payload);
    expect(badRes.status).toBe(401);

    const validSig = crypto
      .createHmac('sha256', process.env.RESEND_WEBHOOK_SECRET)
      .update(payload)
      .digest('hex');

    const okRes = await request(app)
      .post('/api/v1/webhooks/resend-inbound')
      .set('Content-Type', 'application/json')
      .set('x-webhook-signature', validSig)
      .send(payload);

    expect(okRes.status).toBe(200);
    expect(okRes.body.data.ticket.status).toBe('Resolved');
    expect(okRes.body.data.ticket.replies).toHaveLength(1);
    expect(okRes.body.data.ticket.replies[0].message).toContain('Resolved from support inbox.');

    delete process.env.RESEND_WEBHOOK_SECRET;
  });
});
