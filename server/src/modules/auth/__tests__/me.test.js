import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { generateTokens } from '../../../services/token.service.js';
import { env } from '../../../config/environment.js';
import { authenticate } from '../../../middleware/authenticate.js';
import { authorize } from '../../../middleware/authorize.js';

import { authRoutes } from '../auth.routes.js';

describe('GET /api/v1/auth/me & Role Authorization Integration', () => {
  const app = getTestApp();
  let traineeUser;
  let trainerUser;
  let adminUser;
  let traineeTokens;
  let trainerTokens;
  let adminTokens;

  // Add sample protected test routes to authRoutes to verify end-to-end middleware behavior
  beforeEach(async () => {
    authRoutes.get('/test-admin', authenticate, authorize(ROLES.ADMIN), (_req, res) => {
      res.json({ success: true, message: 'Admin access granted' });
    });

    authRoutes.get('/test-trainer', authenticate, authorize(ROLES.TRAINER), (_req, res) => {
      res.json({ success: true, message: 'Trainer access granted' });
    });

    authRoutes.get(
      '/test-trainer-or-admin',
      authenticate,
      authorize(ROLES.TRAINER, ROLES.ADMIN),
      (_req, res) => {
        res.json({ success: true, message: 'Trainer or Admin access granted' });
      }
    );
    traineeUser = await User.create({
      email: 'trainee.me@example.com',
      passwordHash: 'dummyHashArgon2id',
      firstName: 'Trainee',
      lastName: 'User',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    trainerUser = await User.create({
      email: 'trainer.me@example.com',
      passwordHash: 'dummyHashArgon2id',
      firstName: 'Trainer',
      lastName: 'User',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });

    adminUser = await User.create({
      email: 'admin.me@example.com',
      passwordHash: 'dummyHashArgon2id',
      firstName: 'Admin',
      lastName: 'User',
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    });

    traineeTokens = generateTokens(traineeUser);
    trainerTokens = generateTokens(trainerUser);
    adminTokens = generateTokens(adminUser);
  });

  describe('GET /api/v1/auth/me', () => {
    it('1. should return active trainee profile', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${traineeTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
      expect(res.body.data.user.email).toBe(traineeUser.email);
      expect(res.body.data.user.role).toBe(ROLES.TRAINEE);
      expect(res.body.data.user.status).toBe(USER_STATUS.ACTIVE);
      expect(res.body.data.user.id).toBe(traineeUser._id.toString());
    });

    it('2. should return active trainer profile', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${trainerTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(trainerUser.email);
      expect(res.body.data.user.role).toBe(ROLES.TRAINER);
    });

    it('3. should return active admin profile', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${adminTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(adminUser.email);
      expect(res.body.data.user.role).toBe(ROLES.ADMIN);
    });

    it('4. should reject missing access token with 401 UNAUTHORIZED', async () => {
      const res = await request(app).get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('5. should reject invalid access token with 401 UNAUTHORIZED', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid.token.structure');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('6. should reject expired access token with 401', async () => {
      const expiredToken = jwt.sign(
        { sub: traineeUser._id.toString(), role: traineeUser.role, status: traineeUser.status },
        env.JWT_ACCESS_SECRET,
        { expiresIn: '-1s' }
      );

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
      expect(['TOKEN_EXPIRED', 'UNAUTHORIZED']).toContain(res.body.error.code);
    });

    it('7. should reject suspended user with 403 ACCOUNT_INACTIVE', async () => {
      await User.findByIdAndUpdate(traineeUser._id, { status: USER_STATUS.SUSPENDED });

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${traineeTokens.accessToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('ACCOUNT_INACTIVE');
    });

    it('8. should never expose passwordHash in the response', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${traineeTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(JSON.stringify(res.body)).not.toContain('dummyHashArgon2id');
    });
  });

  describe('Role-Based Authorization Integration', () => {
    it('9. should allow admin to access admin-protected route', async () => {
      const res = await request(app)
        .get('/api/v1/auth/test-admin')
        .set('Authorization', `Bearer ${adminTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('10. should allow trainer to access trainer-or-admin route', async () => {
      const res = await request(app)
        .get('/api/v1/auth/test-trainer-or-admin')
        .set('Authorization', `Bearer ${trainerTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('11. should reject trainee from trainer-only route with 403 FORBIDDEN', async () => {
      const res = await request(app)
        .get('/api/v1/auth/test-trainer')
        .set('Authorization', `Bearer ${traineeTokens.accessToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('12. should reject trainee and trainer from admin-only route with 403 FORBIDDEN', async () => {
      const resTrainee = await request(app)
        .get('/api/v1/auth/test-admin')
        .set('Authorization', `Bearer ${traineeTokens.accessToken}`);

      expect(resTrainee.status).toBe(403);
      expect(resTrainee.body.error.code).toBe('FORBIDDEN');

      const resTrainer = await request(app)
        .get('/api/v1/auth/test-admin')
        .set('Authorization', `Bearer ${trainerTokens.accessToken}`);

      expect(resTrainer.status).toBe(403);
      expect(resTrainer.body.error.code).toBe('FORBIDDEN');
    });

    it('13. should allow allowed role combinations (both trainer and admin on shared route)', async () => {
      const resAdmin = await request(app)
        .get('/api/v1/auth/test-trainer-or-admin')
        .set('Authorization', `Bearer ${adminTokens.accessToken}`);

      expect(resAdmin.status).toBe(200);

      const resTrainer = await request(app)
        .get('/api/v1/auth/test-trainer-or-admin')
        .set('Authorization', `Bearer ${trainerTokens.accessToken}`);

      expect(resTrainer.status).toBe(200);

      const resTrainee = await request(app)
        .get('/api/v1/auth/test-trainer-or-admin')
        .set('Authorization', `Bearer ${traineeTokens.accessToken}`);

      expect(resTrainee.status).toBe(403);
    });
  });
});
