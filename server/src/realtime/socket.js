import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { USER_STATUS, liveChatMessageSchema } from '@capacity-connect/shared';
import { env } from '../config/environment.js';
import { User } from '../models/user.model.js';
import { LiveChatMessage } from '../models/liveChatMessage.model.js';
import { assertCourseAccess, formatAuthorName } from '../modules/live/live.access.js';

const CHAT_RATE_WINDOW_MS = 10_000;
const CHAT_RATE_MAX_MESSAGES = 15;

export function attachSocketServer(httpServer, { corsOrigin } = {}) {
  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigin || env.CORS_ORIGIN,
      credentials: true,
    },
  });

  const userBuckets = new Map();

  function isRateLimited(userId) {
    const now = Date.now();
    const key = String(userId);
    const entry = userBuckets.get(key) || [];
    const recent = entry.filter((ts) => now - ts < CHAT_RATE_WINDOW_MS);
    if (recent.length >= CHAT_RATE_MAX_MESSAGES) {
      userBuckets.set(key, recent);
      return true;
    }
    recent.push(now);
    userBuckets.set(key, recent);
    return false;
  }

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token || typeof token !== 'string') {
        return next(new Error('UNAUTHORIZED'));
      }

      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
      const user = await User.findById(decoded.sub);
      if (!user || user.status !== USER_STATUS.ACTIVE) {
        return next(new Error('UNAUTHORIZED'));
      }

      socket.user = user;
      return next();
    } catch {
      return next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('chat:join', async ({ courseId } = {}, ack) => {
      try {
        await assertCourseAccess(courseId, socket.user);
        await socket.join(`course:${courseId}`);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({
          ok: false,
          code: err?.code || 'FORBIDDEN',
          message: err?.message || 'Access denied',
        });
      }
    });

    socket.on('chat:send', async ({ courseId, body } = {}, ack) => {
      try {
        if (isRateLimited(socket.user._id)) {
          ack?.({ ok: false, code: 'TOO_MANY_REQUESTS', message: 'Sending messages too quickly' });
          return;
        }

        const parsed = liveChatMessageSchema.safeParse({ body });
        if (!parsed.success) {
          ack?.({
            ok: false,
            code: 'VALIDATION_ERROR',
            message: parsed.error.issues[0]?.message || 'Invalid message',
          });
          return;
        }

        const course = await assertCourseAccess(courseId, socket.user);
        const message = await LiveChatMessage.create({
          courseId: course._id,
          authorId: socket.user._id,
          authorName: formatAuthorName(socket.user),
          authorRole: socket.user.role,
          body: parsed.data.body,
        });

        const payload = message.toJSON();
        io.to(`course:${course._id}`).emit('chat:message', payload);
        ack?.({ ok: true, message: payload });
      } catch (err) {
        ack?.({
          ok: false,
          code: err?.code || 'FORBIDDEN',
          message: err?.message || 'Unable to send message',
        });
      }
    });
  });

  return io;
}
