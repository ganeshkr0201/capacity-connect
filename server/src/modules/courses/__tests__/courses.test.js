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

  it('isolates /api/v1/trainer/courses per trainer and syncs published module/lecture video edits to trainee learn state', async () => {
    const courseARes = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${trainerAToken}`)
      .send({
        title: 'Harry Singh Python Course',
        description: 'Python fundamentals and APIs.',
        category: 'Python',
        status: COURSE_STATUS.PUBLISHED,
        phases: [
          {
            id: 'ph-1',
            title: 'Core Curriculum',
            modules: [
              {
                id: 'mod-1',
                title: 'Module 01',
                lectures: [
                  {
                    id: 'lec-1',
                    title: 'Old Lecture Title',
                    type: 'video',
                    videoUrl: 'https://cdn.example.com/old-video.mp4',
                    durationSeconds: 300,
                  },
                ],
              },
            ],
          },
        ],
      })
      .expect(201);

    const courseAId = courseARes.body.data.course.id;

    await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${trainerBToken}`)
      .send({
        title: 'Hitesh Choudhary AI Course',
        description: 'AI engineering course.',
        category: 'Artificial Intelligence',
        status: COURSE_STATUS.PUBLISHED,
      })
      .expect(201);

    // Trainer A only sees Trainer A's courses on /api/v1/trainer/courses
    const trainerAList = await request(app)
      .get('/api/v1/trainer/courses')
      .set('Authorization', `Bearer ${trainerAToken}`)
      .expect(200);
    expect(trainerAList.body.data.courses).toHaveLength(1);
    expect(trainerAList.body.data.courses[0].title).toBe('Harry Singh Python Course');

    // Trainer B cannot add lecture or mutate Trainer A's course
    await request(app)
      .post(`/api/v1/courses/${courseAId}/lectures`)
      .set('Authorization', `Bearer ${trainerBToken}`)
      .send({ title: 'Hijack', videoUrl: 'https://cdn.example.com/v.mp4' })
      .expect(403);

    // Unsafe javascript: video URL in phases is rejected
    await request(app)
      .patch(`/api/v1/courses/${courseAId}`)
      .set('Authorization', `Bearer ${trainerAToken}`)
      .send({
        phases: [
          {
            id: 'ph-1',
            title: 'Core Curriculum',
            modules: [
              {
                id: 'mod-1',
                title: 'Module 01',
                lectures: [
                  {
                    id: 'lec-1',
                    title: 'Bad Video',
                    type: 'video',
                    videoUrl: 'javascript:alert(1)',
                  },
                ],
              },
            ],
          },
        ],
      })
      .expect(400);

    // Enroll trainee in published course A
    await request(app)
      .post(`/api/v1/courses/${courseAId}/enroll`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .expect(201);

    // Trainer A edits existing lecture video/title AND adds a new module
    await request(app)
      .patch(`/api/v1/courses/${courseAId}`)
      .set('Authorization', `Bearer ${trainerAToken}`)
      .send({
        phases: [
          {
            id: 'ph-1',
            title: 'Core Curriculum',
            modules: [
              {
                id: 'mod-1',
                title: 'Module 01',
                lectures: [
                  {
                    id: 'lec-1',
                    title: 'Updated Lecture Title',
                    type: 'video',
                    videoUrl: 'https://cdn.example.com/new-video.mp4',
                    durationSeconds: 600,
                  },
                ],
              },
              {
                id: 'mod-2',
                title: 'Module 02: Advanced',
                lectures: [
                  {
                    id: 'lec-2',
                    title: 'New Module Video',
                    type: 'video',
                    videoUrl: 'https://cdn.example.com/mod2-video.mp4',
                    durationSeconds: 420,
                  },
                ],
              },
            ],
          },
        ],
      })
      .expect(200);

    // Trainee immediately sees the updated lecture video and newly added module
    const learnStateRes = await request(app)
      .get(`/api/v1/trainee/learn/${courseAId}/state`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .expect(200);

    const modules = learnStateRes.body.data.course.phases[0].modules;
    expect(modules).toHaveLength(2);
    expect(modules[0].lectures[0].title).toBe('Updated Lecture Title');
    expect(modules[0].lectures[0].videoUrl).toBe('https://cdn.example.com/new-video.mp4');
    expect(modules[1].title).toBe('Module 02: Advanced');
    expect(modules[1].lectures[0].videoUrl).toBe('https://cdn.example.com/mod2-video.mp4');
  });

  it('computes real-time enrolledCount on courses when trainees enroll', async () => {
    const trainee2 = await User.create({
      email: 'learner.two@example.com',
      passwordHash: 'hash',
      firstName: 'Learner',
      lastName: 'Two',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    const trainee2Token = generateTokens(trainee2).accessToken;

    const createRes = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${trainerAToken}`)
      .send({
        title: 'JavaScript Tutorials for Beginners in Hindi',
        description: 'Complete beginner JS course.',
        category: 'JavaScript',
        difficulty: DIFFICULTY.BEGINNER,
        status: COURSE_STATUS.PUBLISHED,
      })
      .expect(201);
    const courseId = createRes.body.data.course.id;

    // Enroll trainee 1
    const enroll1 = await request(app)
      .post(`/api/v1/courses/${courseId}/enroll`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .expect(201);
    expect(enroll1.body.data.enrolledCount).toBe(1);

    // Enroll trainee 2
    const enroll2 = await request(app)
      .post(`/api/v1/courses/${courseId}/enroll`)
      .set('Authorization', `Bearer ${trainee2Token}`)
      .expect(201);
    expect(enroll2.body.data.enrolledCount).toBe(2);

    // Public catalog, course detail, and trainer courses all reflect live enrolledCount: 2
    const catalogRes = await request(app)
      .get('/api/v1/courses')
      .set('Authorization', `Bearer ${traineeToken}`)
      .expect(200);
    expect(catalogRes.body.data.courses[0].enrolledCount).toBe(2);

    const detailRes = await request(app)
      .get(`/api/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .expect(200);
    expect(detailRes.body.data.course.enrolledCount).toBe(2);

    const mineRes = await request(app)
      .get('/api/v1/trainer/courses')
      .set('Authorization', `Bearer ${trainerAToken}`)
      .expect(200);
    expect(mineRes.body.data.courses[0].enrolledCount).toBe(2);
  });
});
