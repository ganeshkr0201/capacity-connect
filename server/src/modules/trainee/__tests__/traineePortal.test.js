import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS, COURSE_STATUS, DIFFICULTY } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { Assessment } from '../../../models/assessment.model.js';
import {
  Category,
  DailyActivity,
  PortalEvent,
  Testimonial,
} from '../../../models/traineePortal.models.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Trainee Portal APIs & Slug Course Lookup', () => {
  const app = getTestApp();
  let traineeA;
  let traineeB;
  let trainer;
  let tokenA;
  let tokenB;
  let trainerToken;
  let course;
  let masterclass;

  beforeEach(async () => {
    traineeA = await User.create({
      email: 'tp.a@example.com',
      passwordHash: 'hash',
      firstName: 'Asha',
      lastName: 'Rao',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    traineeB = await User.create({
      email: 'tp.b@example.com',
      passwordHash: 'hash',
      firstName: 'Rohan',
      lastName: 'Das',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    trainer = await User.create({
      email: 'tp.trainer@example.com',
      passwordHash: 'hash',
      firstName: 'Vikram',
      lastName: 'Sen',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });

    tokenA = generateTokens(traineeA).accessToken;
    tokenB = generateTokens(traineeB).accessToken;
    trainerToken = generateTokens(trainer).accessToken;

    course = await Course.create({
      title: 'Applied AI Systems',
      slug: 'applied-ai-systems',
      description: 'End-to-end applied AI systems engineering.',
      category: 'AI & Data',
      difficulty: DIFFICULTY.INTERMEDIATE,
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
      isSampleData: true,
    });

    await Category.create({ name: 'AI & Data', slug: 'ai-and-data' });
    masterclass = await PortalEvent.create({
      title: 'Live AI Clinic',
      dateLabel: '20 Dec 2026',
      timeLabel: '6:00 PM IST',
      type: 'masterclass',
      isSampleData: true,
    });
    await Testimonial.create({
      name: 'Priya S.',
      role: 'ML Engineer',
      outcome: 'Placed at Company A',
      quote: 'Practical capstone projects.',
      isSampleData: true,
    });
    await DailyActivity.create({
      userId: traineeA._id,
      dateKey: new Date().toISOString().slice(0, 10),
      minutesWatched: 42,
      questionsAttempted: 9,
    });
  });

  it('resolves GET /api/v1/courses/:id by slug as well as ObjectId', async () => {
    const bySlug = await request(app)
      .get('/api/v1/courses/applied-ai-systems')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(bySlug.status).toBe(200);
    expect(bySlug.body.data.course.slug).toBe('applied-ai-systems');

    const byId = await request(app)
      .get(`/api/v1/courses/${course._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(byId.status).toBe(200);
    expect(byId.body.data.course.id).toBe(String(course._id));
  });

  it('returns explore-meta, overview-meta, and allows event registration', async () => {
    const exploreRes = await request(app)
      .get('/api/v1/trainee/explore-meta')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(exploreRes.status).toBe(200);
    expect(exploreRes.body.data.categories).toContain('AI & Data');
    expect(exploreRes.body.data.masterclass.title).toBe('Live AI Clinic');
    expect(exploreRes.body.data.testimonials).toHaveLength(1);

    const overviewRes = await request(app)
      .get('/api/v1/trainee/overview-meta')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.todayMinutesWatched).toBe(42);
    expect(overviewRes.body.data.todayQuestionsAttempted).toBe(9);
    expect(overviewRes.body.data.streakDays).toBeGreaterThanOrEqual(1);

    const regRes = await request(app)
      .post(`/api/v1/trainee/events/${masterclass._id}/register`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(regRes.status).toBe(200);

    const upcomingRes = await request(app)
      .get('/api/v1/trainee/events/upcoming')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(upcomingRes.status).toBe(200);
    expect(upcomingRes.body.data.events).toHaveLength(1);
  });

  it('creates and lists support tickets scoped strictly to the authenticated trainee (IDOR-safe)', async () => {
    const createRes = await request(app)
      .post('/api/v1/trainee/tickets')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ subject: 'Audio sync issue', description: 'Lecture 2 audio lags slightly.' });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.ticket.status).toBe('Open');

    const listA = await request(app)
      .get('/api/v1/trainee/tickets')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(listA.status).toBe(200);
    expect(listA.body.data.tickets).toHaveLength(1);

    const listB = await request(app)
      .get('/api/v1/trainee/tickets')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(listB.status).toBe(200);
    expect(listB.body.data.tickets).toHaveLength(0);
  });

  it('creates callback requests and enforces 401/403 trainee-only isolation', async () => {
    const cbRes = await request(app)
      .post('/api/v1/trainee/callbacks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ phone: '+91 9876543210', notes: 'Need syllabus info' });
    expect(cbRes.status).toBe(201);

    const unauth = await request(app).get('/api/v1/trainee/overview-meta');
    expect(unauth.status).toBe(401);

    const wrongRole = await request(app)
      .get('/api/v1/trainee/overview-meta')
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(wrongRole.status).toBe(403);
  });

  it('persists manual & video lesson completion, unlocks exam, and marks certificate eligible after >= 80% pass', async () => {
    const lessonId = 'lec-101';
    const fullCourse = await Course.create({
      title: 'Full Stack AI',
      slug: 'full-stack-ai',
      description: 'End-to-end AI course',
      category: 'Artificial Intelligence',
      level: DIFFICULTY.BEGINNER,
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
      phases: [
        {
          id: 'ph-1',
          title: 'Phase 1',
          modules: [
            {
              id: 'mod-1',
              title: 'Module 1',
              lectures: [
                {
                  id: lessonId,
                  title: 'Lecture 1',
                  videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                  durationSeconds: 600,
                },
              ],
            },
          ],
        },
      ],
    });

    await Enrollment.create({
      userId: traineeA._id,
      courseId: fullCourse._id,
      status: 'in_progress',
      progressPercent: 0,
      completedLessons: [],
    });

    const assessment = await Assessment.create({
      courseId: fullCourse._id,
      trainerId: trainer._id,
      title: 'Final Exam',
      passingScore: 80,
      status: 'active',
      questions: [
        {
          prompt: 'Q1',
          options: ['Correct', 'Wrong'],
          correctOptionIndex: 0,
          weight: 1,
        },
      ],
    });

    // Manual completion ("Mark lecture watched") with completed: true even if watchedSecondsDelta < 90%
    const progressRes = await request(app)
      .patch(`/api/v1/trainee/learn/${fullCourse._id}/lessons/${lessonId}/progress`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        positionSeconds: 15,
        watchedSecondsDelta: 15,
        durationSeconds: 600,
        completed: true,
      });

    expect(progressRes.status).toBe(200);
    expect(progressRes.body.data.progress.completed).toBe(true);
    expect(progressRes.body.data.completedLessonIds).toContain(lessonId);
    expect(progressRes.body.data.completedCount).toBe(1);
    expect(progressRes.body.data.totalLessons).toBe(1);
    expect(progressRes.body.data.isExamUnlocked).toBe(true);

    // Reloading learn state persists completed lesson
    const stateRes = await request(app)
      .get(`/api/v1/trainee/learn/${fullCourse._id}/state`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(stateRes.status).toBe(200);
    expect(stateRes.body.data.progressByLesson[lessonId].completed).toBe(true);
    expect(stateRes.body.data.enrollment.progressPercent).toBe(100);

    // Assessment endpoint confirms exam unlocked
    const asmtRes = await request(app)
      .get(`/api/v1/courses/${fullCourse._id}/assessments`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(asmtRes.status).toBe(200);
    expect(asmtRes.body.data.courseCompletion.allLessonsCompleted).toBe(true);

    // Pass assessment >= 80% -> certificate eligible & issued
    const submitRes = await request(app)
      .post(`/api/v1/assessments/${assessment._id}/submit`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        answers: [{ questionId: assessment.questions[0]._id, selectedOptionIndex: 0 }],
      });
    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.passed).toBe(true);
    expect(submitRes.body.data.certificate).toBeTruthy();

    const certStatusRes = await request(app)
      .get(`/api/v1/trainee/certificates/${fullCourse._id}/status`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(certStatusRes.status).toBe(200);
    expect(certStatusRes.body.data.status.eligible).toBe(true);
    expect(certStatusRes.body.data.status.certificate).toBeTruthy();
  });
});
