import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import {
  ROLES,
  USER_STATUS,
  COURSE_STATUS,
  DIFFICULTY,
  COMPETENCY_LEVEL,
} from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Competencies & Gap Analysis API', () => {
  const app = getTestApp();
  let trainer;
  let trainee;
  let trainerToken;
  let traineeToken;

  beforeEach(async () => {
    trainer = await User.create({
      email: 'comp.trainer@example.com',
      passwordHash: 'hash',
      firstName: 'Comp',
      lastName: 'Trainer',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    trainee = await User.create({
      email: 'comp.trainee@example.com',
      passwordHash: 'hash',
      firstName: 'Comp',
      lastName: 'Trainee',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    trainerToken = generateTokens(trainer).accessToken;
    traineeToken = generateTokens(trainee).accessToken;

    await Course.create({
      title: 'Hazard Basics Course',
      description: 'Foundational hazard identification training.',
      category: 'Safety',
      difficulty: DIFFICULTY.BEGINNER,
      skills: ['Hazard Identification'],
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
    });
  });

  it('allows trainer to create competencies, trainee to update level, and computes gap analysis with course recommendations', async () => {
    const traineeForbidden = await request(app)
      .post('/api/v1/competencies')
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ name: 'Blocked', category: 'Safety', targetLevel: 3 });
    expect(traineeForbidden.status).toBe(403);

    const createRes = await request(app)
      .post('/api/v1/competencies')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        name: 'Hazard Identification',
        category: 'Safety',
        description: 'Spot workplace hazards.',
        targetLevel: COMPETENCY_LEVEL.ADVANCED,
      });
    expect(createRes.status).toBe(201);
    const compId = createRes.body.data.competency.id;

    const listRes = await request(app)
      .get('/api/v1/competencies')
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.competencies).toHaveLength(1);

    const updateRes = await request(app)
      .patch(`/api/v1/competencies/me/${compId}`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ currentLevel: COMPETENCY_LEVEL.FOUNDATIONAL });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.record.currentLevel).toBe(1);

    const gapRes = await request(app)
      .get('/api/v1/competencies/gap-analysis/me')
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(gapRes.status).toBe(200);
    expect(gapRes.body.data.summary.gapsCount).toBe(1);
    expect(gapRes.body.data.items[0].gap).toBe(2);
    expect(gapRes.body.data.items[0].status).toBe('gap');
    expect(gapRes.body.data.items[0].recommendedCourses).toHaveLength(1);
    expect(gapRes.body.data.items[0].recommendedCourses[0].title).toBe('Hazard Basics Course');
  });
});
