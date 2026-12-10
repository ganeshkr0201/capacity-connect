import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { getTestApp } from '../../../__tests__/helpers.js';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Banner } from '../../../models/banner.model.js';
import { SupportTicket } from '../../../models/traineePortal.models.js';
import { generateTokens } from '../../../services/token.service.js';

const app = getTestApp();

describe('Admin Control Center APIs', () => {
  let adminUser;
  let adminToken;
  let trainerUser;
  let traineeUser;
  let traineeToken;

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Course.deleteMany({}),
      Banner.deleteMany({}),
      SupportTicket.deleteMany({}),
    ]);

    adminUser = await User.create({
      firstName: 'Platform',
      lastName: 'Admin',
      email: 'admin-cc@example.com',
      passwordHash: 'hashed',
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    });
    trainerUser = await User.create({
      firstName: 'Hitesh',
      lastName: 'Choudhary',
      email: 'trainer-cc@example.com',
      passwordHash: 'hashed',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    traineeUser = await User.create({
      firstName: 'Riya',
      lastName: 'Singh',
      email: 'trainee-cc@example.com',
      passwordHash: 'hashed',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    adminToken = generateTokens(adminUser).accessToken;
    traineeToken = generateTokens(traineeUser).accessToken;
  });

  it('returns KPI overview stats for admin and rejects non-admin with 403', async () => {
    await Course.create({
      title: 'Agentic AI',
      slug: 'agentic-ai',
      description: 'Learn AI agents.',
      category: 'Artificial Intelligence',
      trainerId: trainerUser._id,
      status: 'published',
      isPublished: true,
    });
    await SupportTicket.create({
      userId: traineeUser._id,
      subject: 'Need help',
      description: 'Video check',
      status: 'Open',
    });
    await Banner.create({
      title: 'Hero 1',
      objectKey: 'banners/hero1.png',
      imageUrl: '/uploads/banners/hero1.png',
      isActive: true,
      uploadedBy: adminUser._id,
    });

    const forbidden = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(forbidden.status).toBe(403);

    const res = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.stats).toEqual({
      traineesCount: 1,
      trainersCount: 1,
      pendingTrainersCount: 0,
      totalCoursesCount: 1,
      publishedCoursesCount: 1,
      openTicketsCount: 1,
      activeBannersCount: 1,
    });
  });

  it('lists users with filters and toggles user active/suspended status while blocking self-suspension', async () => {
    const listRes = await request(app)
      .get('/api/v1/admin/users?role=trainer')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.users).toHaveLength(1);
    expect(listRes.body.data.users[0].passwordHash).toBeUndefined();

    // Prevent self-suspension
    const selfRes = await request(app)
      .patch(`/api/v1/admin/users/${adminUser._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: USER_STATUS.SUSPENDED });
    expect(selfRes.status).toBe(400);

    // Suspend trainee safely
    const suspendRes = await request(app)
      .patch(`/api/v1/admin/users/${traineeUser._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: USER_STATUS.SUSPENDED });
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data.user.status).toBe(USER_STATUS.SUSPENDED);
  });

  it('lists all courses across trainers, updates course status, and deletes a course', async () => {
    const course = await Course.create({
      title: 'Docker Deep Dive',
      slug: 'docker-deep-dive',
      description: 'Containers in production.',
      category: 'DevOps',
      trainerId: trainerUser._id,
      status: 'draft',
      isPublished: false,
    });

    const listRes = await request(app)
      .get('/api/v1/admin/courses')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.courses).toHaveLength(1);
    expect(listRes.body.data.courses[0].trainerId.email).toBe('trainer-cc@example.com');

    const publishRes = await request(app)
      .patch(`/api/v1/admin/courses/${course._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'published' });
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.course.status).toBe('published');

    const deleteRes = await request(app)
      .delete(`/api/v1/admin/courses/${course._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);

    const afterList = await request(app)
      .get('/api/v1/admin/courses')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(afterList.body.data.courses).toHaveLength(0);
  });
});
