import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS, COURSE_STATUS, DIFFICULTY } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Courses Management API (/api/v1/courses)', () => {
  const app = getTestApp();
  let trainerA;
  let trainerB;
  let trainee;
  let trainerAToken;
  let trainerBToken;
  let traineeToken;

  beforeEach(async () => {
    trainerA = await User.create({
      email: 'trainer.a@example.com',
      passwordHash: 'hash',
      firstName: 'Trainer',
      lastName: 'Alpha',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    trainerB = await User.create({
      email: 'trainer.b@example.com',
      passwordHash: 'hash',
      firstName: 'Trainer',
      lastName: 'Beta',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    trainee = await User.create({
      email: 'learner@example.com',
      passwordHash: 'hash',
      firstName: 'Learner',
      lastName: 'One',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    trainerAToken = generateTokens(trainerA).accessToken;
    trainerBToken = generateTokens(trainerB).accessToken;
    traineeToken = generateTokens(trainee).accessToken;
  });

  it('allows active trainer to create, list mine, publish, and prevents trainee creation', async () => {
    const forbidden = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({
        title: 'Unauthorized Course',
        description: 'Should fail for trainee role.',
        category: 'Safety',
        difficulty: DIFFICULTY.BEGINNER,
      });
    expect(forbidden.status).toBe(403);

    const createRes = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${trainerAToken}`)
      .send({
        title: 'Hazard Identification',
        description: 'Learn how to spot workplace hazards quickly.',
        category: 'Safety',
        difficulty: DIFFICULTY.BEGINNER,
        status: COURSE_STATUS.DRAFT,
        lessons: [{ title: 'Module 1', videoFileName: 'sample-lesson.mp4', durationSeconds: 120 }],
      });
    expect(createRes.status).toBe(201);
    const courseId = createRes.body.data.course.id;

    // Draft should not appear in public catalog yet
    const catalogBefore = await request(app)
      .get('/api/v1/courses')
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(catalogBefore.status).toBe(200);
    expect(catalogBefore.body.data.courses).toHaveLength(0);

    // Trainer sees it in /mine
    const mineRes = await request(app)
      .get('/api/v1/courses/mine')
      .set('Authorization', `Bearer ${trainerAToken}`);
    expect(mineRes.status).toBe(200);
    expect(mineRes.body.data.courses).toHaveLength(1);

    // Non-owner trainer cannot patch
    const nonOwnerPatch = await request(app)
      .patch(`/api/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${trainerBToken}`)
      .send({ status: COURSE_STATUS.PUBLISHED });
    expect(nonOwnerPatch.status).toBe(403);

    // Owner publishes
    const publishRes = await request(app)
      .patch(`/api/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${trainerAToken}`)
      .send({ status: COURSE_STATUS.PUBLISHED });
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.course.status).toBe(COURSE_STATUS.PUBLISHED);

    // Appears in catalog now
    const catalogAfter = await request(app)
      .get('/api/v1/courses?category=Safety')
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(catalogAfter.status).toBe(200);
    expect(catalogAfter.body.data.courses).toHaveLength(1);

    // Detail endpoint works
    const detailRes = await request(app)
      .get(`/api/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.course.lessons).toHaveLength(1);

    // Owner deletes
    const deleteRes = await request(app)
      .delete(`/api/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${trainerAToken}`);
    expect(deleteRes.status).toBe(200);
  });
});
