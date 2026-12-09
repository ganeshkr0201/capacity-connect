import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import {
  ROLES,
  USER_STATUS,
  COURSE_STATUS,
  DIFFICULTY,
  ENROLLMENT_STATUS,
} from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Assignment Submissions, Object Storage & Grading API', () => {
  const app = getTestApp();
  let trainee;
  let otherTrainee;
  let trainer;
  let otherTrainer;
  let traineeToken;
  let otherTraineeToken;
  let trainerToken;
  let otherTrainerToken;
  let course;

  beforeEach(async () => {
    trainee = await User.create({
      email: 'asg.t1@example.com',
      passwordHash: 'hash',
      firstName: 'Asha',
      lastName: 'Rao',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    otherTrainee = await User.create({
      email: 'asg.t2@example.com',
      passwordHash: 'hash',
      firstName: 'Rohan',
      lastName: 'Das',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    trainer = await User.create({
      email: 'asg.tr1@example.com',
      passwordHash: 'hash',
      firstName: 'Vikram',
      lastName: 'Sen',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    otherTrainer = await User.create({
      email: 'asg.tr2@example.com',
      passwordHash: 'hash',
      firstName: 'Meera',
      lastName: 'Nair',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });

    traineeToken = generateTokens(trainee).accessToken;
    otherTraineeToken = generateTokens(otherTrainee).accessToken;
    trainerToken = generateTokens(trainer).accessToken;
    otherTrainerToken = generateTokens(otherTrainer).accessToken;

    course = await Course.create({
      title: 'Assignment Course',
      slug: 'assignment-course',
      description: 'Course with graded assignments.',
      category: 'Safety',
      difficulty: DIFFICULTY.BEGINNER,
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
      phases: [
        {
          id: 'ph1',
          title: 'Phase 1',
          modules: [
            {
              id: 'm1',
              title: 'Module 01',
              lectures: [
                {
                  id: 'asg-1',
                  title: 'Hazard Assessment Sheet',
                  type: 'assignment',
                  maxPoints: 50,
                  maxAttempts: 2,
                  dueDate: '25 Dec 2026',
                  instructions: 'Inspect the site diagram and list 5 hazards.',
                },
              ],
            },
          ],
        },
      ],
    });

    await Enrollment.create({
      userId: trainee._id,
      courseId: course._id,
      status: ENROLLMENT_STATUS.ENROLLED,
    });
  });

  it('uploads PDF answer sheet to object storage, enforces attempts left, updates progress, and blocks unauthorized downloads', async () => {
    const pdfBytes = Buffer.from('%PDF-1.4 sample assignment submission');

    const submitRes = await request(app)
      .post(`/api/v1/trainee/learn/${course._id}/lessons/asg-1/submissions`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .attach('file', pdfBytes, { filename: 'answer.pdf', contentType: 'application/pdf' });

    expect(submitRes.status).toBe(201);
    const sub = submitRes.body.data.submission;
    expect(sub.status).toBe('awaiting_review');
    expect(submitRes.body.data.attemptsLeft).toBe(1);
    expect(submitRes.body.data.enrollment.progressPercent).toBe(100);

    // Owning trainee can download
    const dlTrainee = await request(app)
      .get(`/api/v1/trainee/submissions/${sub.id}/file`)
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(dlTrainee.status).toBe(200);
    expect(dlTrainee.headers['content-type']).toContain('application/pdf');

    // Other trainee is blocked (403)
    const dlOther = await request(app)
      .get(`/api/v1/trainee/submissions/${sub.id}/file`)
      .set('Authorization', `Bearer ${otherTraineeToken}`);
    expect(dlOther.status).toBe(403);

    // Second attempt succeeds (attemptsLeft -> 0), third attempt is rejected
    const second = await request(app)
      .post(`/api/v1/trainee/learn/${course._id}/lessons/asg-1/submissions`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .attach('file', pdfBytes, { filename: 'answer2.pdf', contentType: 'application/pdf' });
    expect(second.status).toBe(201);
    expect(second.body.data.attemptsLeft).toBe(0);

    const third = await request(app)
      .post(`/api/v1/trainee/learn/${course._id}/lessons/asg-1/submissions`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .attach('file', pdfBytes, { filename: 'answer3.pdf', contentType: 'application/pdf' });
    expect(third.status).toBe(400);
  });

  it('rejects disallowed file types and allows only the owning trainer to grade submissions', async () => {
    const badFile = await request(app)
      .post(`/api/v1/trainee/learn/${course._id}/lessons/asg-1/submissions`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .attach('file', Buffer.from('plain text'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });
    expect(badFile.status).toBe(400);

    const validSub = await request(app)
      .post(`/api/v1/trainee/learn/${course._id}/lessons/asg-1/submissions`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .attach('file', Buffer.from('fake-png'), { filename: 'sheet.png', contentType: 'image/png' });
    expect(validSub.status).toBe(201);
    const subId = validSub.body.data.submission.id;

    // Non-owner trainer cannot grade (403)
    const forbiddenGrade = await request(app)
      .patch(`/api/v1/trainer/submissions/${subId}/grade`)
      .set('Authorization', `Bearer ${otherTrainerToken}`)
      .send({ marks: 40, feedback: 'Nice' });
    expect(forbiddenGrade.status).toBe(403);

    // Marks exceeding maxPoints (50) rejected
    const overMarks = await request(app)
      .patch(`/api/v1/trainer/submissions/${subId}/grade`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ marks: 75, feedback: 'Too high' });
    expect(overMarks.status).toBe(400);

    // Owning trainer grades successfully
    const okGrade = await request(app)
      .patch(`/api/v1/trainer/submissions/${subId}/grade`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ marks: 45, feedback: 'Well structured hazard matrix.' });
    expect(okGrade.status).toBe(200);
    expect(okGrade.body.data.submission.status).toBe('reviewed');
    expect(okGrade.body.data.submission.marks).toBe(45);
    expect(okGrade.body.data.submission.feedback).toBe('Well structured hazard matrix.');
  });
});
