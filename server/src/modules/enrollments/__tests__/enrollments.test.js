import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS, COURSE_STATUS, ENROLLMENT_STATUS, DIFFICULTY } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Enrollments & Lesson Progress API', () => {
  const app = getTestApp();
  let trainee;
  let trainer;
  let traineeToken;
  let trainerToken;
  let publishedCourse;

  beforeEach(async () => {
    trainer = await User.create({
      email: 'enroll.trainer@example.com',
      passwordHash: 'hash',
      firstName: 'Trainer',
      lastName: 'One',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    trainee = await User.create({
      email: 'enroll.trainee@example.com',
      passwordHash: 'hash',
      firstName: 'Trainee',
      lastName: 'One',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    traineeToken = generateTokens(trainee).accessToken;
    trainerToken = generateTokens(trainer).accessToken;

    publishedCourse = await Course.create({
      title: 'Excel Reporting',
      description: 'Practical spreadsheet reporting for teams.',
      category: 'Data',
      difficulty: DIFFICULTY.BEGINNER,
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
      lessons: [
        { title: 'Lesson 1', videoFileName: 'l1.mp4', durationSeconds: 60 },
        { title: 'Lesson 2', videoFileName: 'l2.mp4', durationSeconds: 90 },
      ],
    });
  });

  it('allows trainee to enroll idempotently, list enrollments, and update lesson progress', async () => {
    const trainerEnroll = await request(app)
      .post(`/api/v1/courses/${publishedCourse._id}/enroll`)
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(trainerEnroll.status).toBe(403);

    const firstEnroll = await request(app)
      .post(`/api/v1/courses/${publishedCourse._id}/enroll`)
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(firstEnroll.status).toBe(201);
    expect(firstEnroll.body.data.enrollment.status).toBe(ENROLLMENT_STATUS.ENROLLED);

    const repeatEnroll = await request(app)
      .post(`/api/v1/courses/${publishedCourse._id}/enroll`)
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(repeatEnroll.status).toBe(200);
    expect(repeatEnroll.body.data.alreadyEnrolled).toBe(true);

    const myEnrollments = await request(app)
      .get('/api/v1/enrollments/me')
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(myEnrollments.status).toBe(200);
    expect(myEnrollments.body.data.enrollments).toHaveLength(1);

    const lesson1Id = publishedCourse.lessons[0]._id;
    const lesson2Id = publishedCourse.lessons[1]._id;

    const p1 = await request(app)
      .patch(`/api/v1/enrollments/${publishedCourse._id}/lessons/${lesson1Id}/progress`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ completed: true });
    expect(p1.status).toBe(200);
    expect(p1.body.data.enrollment.progressPercent).toBe(50);
    expect(p1.body.data.enrollment.status).toBe(ENROLLMENT_STATUS.IN_PROGRESS);

    const p2 = await request(app)
      .patch(`/api/v1/enrollments/${publishedCourse._id}/lessons/${lesson2Id}/progress`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ completed: true });
    expect(p2.status).toBe(200);
    expect(p2.body.data.enrollment.progressPercent).toBe(100);
    expect(p2.body.data.enrollment.status).toBe(ENROLLMENT_STATUS.COMPLETED);
  });
});
