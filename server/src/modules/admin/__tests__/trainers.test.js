import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { generateTokens } from '../../../services/token.service.js';
import { hashPassword } from '../../../services/password.service.js';

describe('Admin Trainer Approval API', () => {
  const app = getTestApp();
  const defaultPassword = 'Password123!';
  let adminUser;
  let adminTokens;
  let traineeUser;
  let traineeTokens;
  let activeTrainerUser;
  let activeTrainerTokens;

  beforeEach(async () => {
    const passwordHash = await hashPassword(defaultPassword);

    adminUser = await User.create({
      email: 'admin.trainer@example.com',
      passwordHash,
      firstName: 'Admin',
      lastName: 'User',
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    });
    adminTokens = generateTokens(adminUser);

    traineeUser = await User.create({
      email: 'trainee.trainer@example.com',
      passwordHash,
      firstName: 'Trainee',
      lastName: 'User',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    traineeTokens = generateTokens(traineeUser);

    activeTrainerUser = await User.create({
      email: 'active.trainer@example.com',
      passwordHash,
      firstName: 'Trainer',
      lastName: 'Active',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    activeTrainerTokens = generateTokens(activeTrainerUser);
  });

  describe('GET /api/v1/admin/trainers/pending', () => {
    it('1. should allow admin to retrieve pending trainers', async () => {
      const passwordHash = await hashPassword(defaultPassword);
      await User.create({
        email: 'pending1@example.com',
        passwordHash,
        firstName: 'Pending',
        lastName: 'One',
        role: ROLES.TRAINER,
        status: USER_STATUS.PENDING,
      });

      const res = await request(app)
        .get('/api/v1/admin/trainers/pending')
        .set('Authorization', `Bearer ${adminTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.trainers)).toBe(true);
      expect(res.body.data.trainers.length).toBe(1);
      expect(res.body.data.trainers[0].email).toBe('pending1@example.com');
      expect(res.body.data.meta).toBeDefined();
      expect(res.body.data.meta.total).toBe(1);
    });

    it('2. should include only pending trainer accounts (excluding trainees and active/rejected trainers)', async () => {
      const passwordHash = await hashPassword(defaultPassword);
      await User.create([
        {
          email: 'pending.t1@example.com',
          passwordHash,
          firstName: 'Pending',
          lastName: 'T1',
          role: ROLES.TRAINER,
          status: USER_STATUS.PENDING,
        },
        {
          email: 'rejected.t@example.com',
          passwordHash,
          firstName: 'Rejected',
          lastName: 'Trainer',
          role: ROLES.TRAINER,
          status: USER_STATUS.REJECTED,
        },
      ]);

      const res = await request(app)
        .get('/api/v1/admin/trainers/pending')
        .set('Authorization', `Bearer ${adminTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.trainers.length).toBe(1);
      expect(res.body.data.trainers[0].email).toBe('pending.t1@example.com');
    });

    it('3. should support pagination via page and limit', async () => {
      const passwordHash = await hashPassword(defaultPassword);
      const pendingUsers = Array.from({ length: 5 }, (_, i) => ({
        email: `pending.page.${i}@example.com`,
        passwordHash,
        firstName: `User${i}`,
        lastName: 'Trainer',
        role: ROLES.TRAINER,
        status: USER_STATUS.PENDING,
      }));
      await User.create(pendingUsers);

      const resPage1 = await request(app)
        .get('/api/v1/admin/trainers/pending?page=1&limit=2')
        .set('Authorization', `Bearer ${adminTokens.accessToken}`);

      expect(resPage1.status).toBe(200);
      expect(resPage1.body.data.trainers.length).toBe(2);
      expect(resPage1.body.data.meta.page).toBe(1);
      expect(resPage1.body.data.meta.limit).toBe(2);
      expect(resPage1.body.data.meta.total).toBe(5);
      expect(resPage1.body.data.meta.totalPages).toBe(3);

      const resPage2 = await request(app)
        .get('/api/v1/admin/trainers/pending?page=2&limit=2')
        .set('Authorization', `Bearer ${adminTokens.accessToken}`);

      expect(resPage2.status).toBe(200);
      expect(resPage2.body.data.trainers.length).toBe(2);
      expect(resPage2.body.data.meta.page).toBe(2);
      // Ensure page 2 items are different from page 1 items
      expect(resPage2.body.data.trainers[0].email).not.toBe(resPage1.body.data.trainers[0].email);
    });

    it('4. should enforce maximum page size of 100', async () => {
      const res = await request(app)
        .get('/api/v1/admin/trainers/pending?limit=150')
        .set('Authorization', `Bearer ${adminTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.meta.limit).toBe(100);
    });

    it('5. should return empty results correctly when no pending trainers exist', async () => {
      const res = await request(app)
        .get('/api/v1/admin/trainers/pending')
        .set('Authorization', `Bearer ${adminTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.trainers).toEqual([]);
      expect(res.body.data.meta.total).toBe(0);
      expect(res.body.data.meta.totalPages).toBe(0);
    });

    it('6. should reject trainee access with 403 FORBIDDEN', async () => {
      const res = await request(app)
        .get('/api/v1/admin/trainers/pending')
        .set('Authorization', `Bearer ${traineeTokens.accessToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('7. should reject trainer access with 403 FORBIDDEN', async () => {
      const res = await request(app)
        .get('/api/v1/admin/trainers/pending')
        .set('Authorization', `Bearer ${activeTrainerTokens.accessToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('8. should reject anonymous request with 401 UNAUTHORIZED', async () => {
      const res = await request(app).get('/api/v1/admin/trainers/pending');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('9. should never expose passwordHash in pending trainer list', async () => {
      const passwordHash = await hashPassword(defaultPassword);
      await User.create({
        email: 'pending.secret@example.com',
        passwordHash,
        firstName: 'Pending',
        lastName: 'Secret',
        role: ROLES.TRAINER,
        status: USER_STATUS.PENDING,
      });

      const res = await request(app)
        .get('/api/v1/admin/trainers/pending')
        .set('Authorization', `Bearer ${adminTokens.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.trainers[0].passwordHash).toBeUndefined();
      expect(JSON.stringify(res.body)).not.toContain(passwordHash);
    });
  });

  describe('PATCH /api/v1/admin/trainers/:id/status', () => {
    let pendingTrainer;

    beforeEach(async () => {
      const passwordHash = await hashPassword(defaultPassword);
      pendingTrainer = await User.create({
        email: 'pending.action@example.com',
        passwordHash,
        firstName: 'Pending',
        lastName: 'Action',
        role: ROLES.TRAINER,
        status: USER_STATUS.PENDING,
      });
    });

    it('10. should allow admin to approve a pending trainer', async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/trainers/${pendingTrainer._id}/status`)
        .set('Authorization', `Bearer ${adminTokens.accessToken}`)
        .send({ status: USER_STATUS.ACTIVE });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.status).toBe(USER_STATUS.ACTIVE);

      const dbUser = await User.findById(pendingTrainer._id);
      expect(dbUser.status).toBe(USER_STATUS.ACTIVE);
    });

    it('11. approved trainer should be able to log in immediately using existing login flow', async () => {
      // 1. Approve trainer
      await request(app)
        .patch(`/api/v1/admin/trainers/${pendingTrainer._id}/status`)
        .set('Authorization', `Bearer ${adminTokens.accessToken}`)
        .send({ status: USER_STATUS.ACTIVE });

      // 2. Attempt login
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'pending.action@example.com', password: defaultPassword });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.success).toBe(true);
      expect(loginRes.body.data.accessToken).toBeDefined();
      expect(loginRes.body.data.user.status).toBe(USER_STATUS.ACTIVE);
    });

    it('12. should allow admin to reject a pending trainer', async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/trainers/${pendingTrainer._id}/status`)
        .set('Authorization', `Bearer ${adminTokens.accessToken}`)
        .send({ status: USER_STATUS.REJECTED });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.status).toBe(USER_STATUS.REJECTED);

      const dbUser = await User.findById(pendingTrainer._id);
      expect(dbUser.status).toBe(USER_STATUS.REJECTED);
    });

    it('13. rejected trainer must remain unable to log in', async () => {
      // 1. Reject trainer
      await request(app)
        .patch(`/api/v1/admin/trainers/${pendingTrainer._id}/status`)
        .set('Authorization', `Bearer ${adminTokens.accessToken}`)
        .send({ status: USER_STATUS.REJECTED });

      // 2. Attempt login
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'pending.action@example.com', password: defaultPassword });

      expect(loginRes.status).toBe(403);
      expect(loginRes.body.error.code).toBe('ACCOUNT_INACTIVE');
    });

    it('14. should reject invalid ObjectId with 400', async () => {
      const res = await request(app)
        .patch('/api/v1/admin/trainers/invalid-object-id/status')
        .set('Authorization', `Bearer ${adminTokens.accessToken}`)
        .send({ status: USER_STATUS.ACTIVE });

      expect(res.status).toBe(400);
    });

    it('15. should reject invalid status with 400 VALIDATION_ERROR', async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/trainers/${pendingTrainer._id}/status`)
        .set('Authorization', `Bearer ${adminTokens.accessToken}`)
        .send({ status: 'suspended' }); // only active or rejected allowed

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('16. should reject attempt to change role with 400 VALIDATION_ERROR', async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/trainers/${pendingTrainer._id}/status`)
        .set('Authorization', `Bearer ${adminTokens.accessToken}`)
        .send({ status: USER_STATUS.ACTIVE, role: ROLES.ADMIN });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');

      // Role must remain trainer
      const dbUser = await User.findById(pendingTrainer._id);
      expect(dbUser.role).toBe(ROLES.TRAINER);
      expect(dbUser.status).toBe(USER_STATUS.PENDING);
    });

    it('17. should reject non-trainer target with 404 NOT_FOUND', async () => {
      // Attempting to change status of a trainee
      const res = await request(app)
        .patch(`/api/v1/admin/trainers/${traineeUser._id}/status`)
        .set('Authorization', `Bearer ${adminTokens.accessToken}`)
        .send({ status: USER_STATUS.ACTIVE });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('18. should reject already-approved or already-rejected trainer with 409 STATUS_CONFLICT', async () => {
      // 1. Approve
      await request(app)
        .patch(`/api/v1/admin/trainers/${pendingTrainer._id}/status`)
        .set('Authorization', `Bearer ${adminTokens.accessToken}`)
        .send({ status: USER_STATUS.ACTIVE });

      // 2. Attempt to reject or approve again
      const resRepeat = await request(app)
        .patch(`/api/v1/admin/trainers/${pendingTrainer._id}/status`)
        .set('Authorization', `Bearer ${adminTokens.accessToken}`)
        .send({ status: USER_STATUS.REJECTED });

      expect(resRepeat.status).toBe(409);
      expect(resRepeat.body.error.code).toBe('STATUS_CONFLICT');
    });

    it('19. concurrent updates cannot silently overwrite a successful status transition', async () => {
      const [resA, resB] = await Promise.all([
        request(app)
          .patch(`/api/v1/admin/trainers/${pendingTrainer._id}/status`)
          .set('Authorization', `Bearer ${adminTokens.accessToken}`)
          .send({ status: USER_STATUS.ACTIVE }),
        request(app)
          .patch(`/api/v1/admin/trainers/${pendingTrainer._id}/status`)
          .set('Authorization', `Bearer ${adminTokens.accessToken}`)
          .send({ status: USER_STATUS.REJECTED }),
      ]);

      const statuses = [resA.status, resB.status];
      expect(statuses).toContain(200);
      expect(statuses).toContain(409);

      // Exactly one succeeds
      const successCount = statuses.filter((s) => s === 200).length;
      expect(successCount).toBe(1);
    });
  });
});

