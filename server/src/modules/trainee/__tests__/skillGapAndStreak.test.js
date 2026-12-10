import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { COURSE_STATUS, ENROLLMENT_STATUS, ROLES, USER_STATUS } from '@capacity-connect/shared';
import { getTestApp } from '../../../__tests__/helpers.js';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { DailyActivity } from '../../../models/traineePortal.models.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Trainee Skill Gap AI Matcher & Real-Time Video Watch Streak', () => {
  const app = getTestApp();
  let trainer;
  let trainee;
  let trainerToken;
  let traineeToken;
  let course;

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Course.deleteMany({}),
      Enrollment.deleteMany({}),
      DailyActivity.deleteMany({}),
    ]);

    trainer = await User.create({
      email: 'trainer.sg@example.com',
      passwordHash: 'hash',
      firstName: 'Kavita',
      lastName: 'Nair',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    trainee = await User.create({
      email: 'trainee.sg@example.com',
      passwordHash: 'hash',
      firstName: 'Rishab',
      lastName: 'Singh',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    trainerToken = generateTokens(trainer).accessToken;
    traineeToken = generateTokens(trainee).accessToken;

    course = await Course.create({
      title: 'Full Stack Generative and Agentic AI with Python',
      slug: 'full-stack-generative-ai-python',
      description: 'Build production LLM agents, RAG pipelines, and FastAPI backends.',
      category: 'Artificial Intelligence',
      skills: ['Python', 'LLM', 'Agentic AI', 'FastAPI'],
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
      lessons: [
        { title: 'Intro to Agents', durationSeconds: 180 },
      ],
    });
  });

  it('enforces trainee-only access and file validation on POST /api/v1/trainee/skill-gap/analyze', async () => {
    await request(app).post('/api/v1/trainee/skill-gap/analyze').expect(401);

    await request(app)
      .post('/api/v1/trainee/skill-gap/analyze')
      .set('Authorization', `Bearer ${trainerToken}`)
      .field('techStack', 'React')
      .expect(403);

    await request(app)
      .post('/api/v1/trainee/skill-gap/analyze')
      .set('Authorization', `Bearer ${traineeToken}`)
      .attach('resume', Buffer.from('MZ-binary'), {
        filename: 'malware.exe',
        contentType: 'application/x-msdownload',
      })
      .expect(400);
  });

  it('parses resume + techStack and recommends matching real Capacity Connect courses', async () => {
    const resumeText = 'Experienced in HTML, CSS, JavaScript, and React. Looking to learn Python and Agentic AI.';

    const res = await request(app)
      .post('/api/v1/trainee/skill-gap/analyze')
      .set('Authorization', `Bearer ${traineeToken}`)
      .field('techStack', 'React, JavaScript')
      .field('targetRole', 'AI / Agentic AI')
      .attach('resume', Buffer.from(resumeText, 'utf8'), {
        filename: 'rishab-resume.txt',
        contentType: 'text/plain',
      })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.identifiedSkills).toEqual(
      expect.arrayContaining(['React', 'JavaScript'])
    );
    expect(res.body.data.skillGaps.length).toBeGreaterThan(0);
    expect(res.body.data.recommendedCourses).toHaveLength(1);
    expect(res.body.data.recommendedCourses[0].id).toBe(course.id);
    expect(res.body.data.recommendedCourses[0].slug).toBe('full-stack-generative-ai-python');
  });

  it('updates daily streak in real time when enrolled trainee watches course video', async () => {
    // Unenrolled trainee cannot record watch activity
    await request(app)
      .post(`/api/v1/trainee/courses/${course.id}/watch`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ watchedSeconds: 120 })
      .expect(403);

    await Enrollment.create({
      userId: trainee._id,
      courseId: course._id,
      status: ENROLLMENT_STATUS.ENROLLED,
    });

    const watchRes = await request(app)
      .post(`/api/v1/trainee/courses/${course.id}/watch`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ watchedSeconds: 120 })
      .expect(200);

    expect(watchRes.body.data.streakDays).toBe(1);
    expect(watchRes.body.data.todayMinutesWatched).toBeGreaterThanOrEqual(2);

    const overviewRes = await request(app)
      .get('/api/v1/trainee/overview-meta')
      .set('Authorization', `Bearer ${traineeToken}`)
      .expect(200);

    expect(overviewRes.body.data.streakDays).toBe(1);
  });
});
