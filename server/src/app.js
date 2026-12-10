import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { securityHeaders } from './middleware/securityHeaders.js';
import { errorHandler } from './middleware/errorHandler.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { streamRoutes } from './modules/streams/stream.routes.js';
import { userRoutes } from './modules/users/user.routes.js';
import {
  profileRoutes,
  trainerProfileRoutes,
  traineeProfileRoutes,
} from './modules/profiles/profile.routes.js';
import { courseRoutes } from './modules/courses/course.routes.js';
import { enrollmentRoutes } from './modules/enrollments/enrollment.routes.js';
import { resourceRoutes } from './modules/resources/resource.routes.js';
import { assessmentRoutes } from './modules/assessments/assessment.routes.js';
import { competencyRoutes } from './modules/competencies/competency.routes.js';
import { traineeRoutes } from './modules/trainee/trainee.routes.js';
import { trainerRoutes } from './modules/trainer/trainer.routes.js';
import { newsRoutes } from './modules/news/news.routes.js';
import { publicRoutes } from './modules/public/public.routes.js';
import { bannerRoutes } from './modules/banners/banner.routes.js';
import { handleResendInboundWebhook } from './modules/admin/adminTickets.controller.js';

export function createApp() {
  const app = express();

  // Security middleware
  app.use(securityHeaders);

  // CORS — supports a comma-separated list of origins in CORS_ORIGIN
  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(cors({
    origin: (origin, callback) => {
      // Allow server-to-server requests (no Origin header) in non-production
      if (!origin) {
        return callback(null, process.env.NODE_ENV !== 'production');
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      callback(new Error(`CORS: origin ${origin} is not allowed`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));

  // Body parsing
  app.use(
    express.json({
      limit: '10mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Cookie parsing (for refresh tokens)
  app.use(cookieParser());

  // Rate limiting (skip in test environment)
  if (process.env.NODE_ENV !== 'test') {
    app.use(generalLimiter);
  }

  // Health check handler (shared between primary v1 and backward-compatible route per ADR-007)
  const healthCheckHandler = (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
      },
    });
  };

  // Health routes (ADR-007): primary /api/v1/health, backward-compatible /api/health
  app.get('/api/v1/health', healthCheckHandler);
  app.get('/api/health', healthCheckHandler);

  // Feature routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/streams', streamRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/profiles', profileRoutes);
  app.use('/api/v1/trainers', trainerProfileRoutes);
  app.use('/api/v1/trainees', traineeProfileRoutes);
  app.use('/api/v1/courses', courseRoutes);
  app.use('/api/v1/enrollments', enrollmentRoutes);
  app.use('/api/v1/resources', resourceRoutes);
  app.use('/api/v1/assessments', assessmentRoutes);
  app.use('/api/v1/competencies', competencyRoutes);
  app.use('/api/v1/trainee', traineeRoutes);
  app.use('/api/v1/trainer', trainerRoutes);
  app.use('/api/v1/news', newsRoutes);
  app.use('/api/v1/public', publicRoutes);
  app.use('/api/v1/banners', bannerRoutes);
  app.post('/api/v1/webhooks/resend-inbound', handleResendInboundWebhook);

  // 404 handler for undefined routes
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'The requested resource does not exist',
      },
    });
  });

  // Centralized error handler (must be last)
  app.use(errorHandler);

  return app;
}

