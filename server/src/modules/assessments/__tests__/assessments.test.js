import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import {
  ROLES,
  USER_STATUS,
  COURSE_STATUS,
  ENROLLMENT_STATUS,
  ASSESSMENT_STATUS,
  DIFFICULTY,
} from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Assessments & Submissions API', () => {
  const app = getTestApp();
  let trainer;
  let enrolledTrainee;
  let unenrolledTrainee;
  let trainerToken;
  let enrolledToken;
  let unenrolledToken;
  let course;

  beforeEach(async () => {
    trainer = await User.create({
      email: 'assess.trainer@example.com',
      passwordHash: 'hash',
      firstName: 'Assess',
      lastName: 'Trainer',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    enrolledTrainee = await User.create({
      email: 'assess.enrolled@example.com',
      passwordHash: 'hash',
      firstName: 'Enrolled',
      lastName: 'Trainee',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    unenrolledTrainee = await User.create({
      email: 'assess.unenrolled@example.com',
      passwordHash: 'hash',
      firstName: 'Unenrolled',
      lastName: 'Trainee',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    trainerToken = generateTokens(trainer).accessToken;
    enrolledToken = generateTokens(enrolledTrainee).accessToken;
    unenrolledToken = generateTokens(unenrolledTrainee).accessToken;

    course = await Course.create({
      title: 'Assessment Course',
      description: 'Course with competency assessments.',
      category: 'Operations',
      difficulty: DIFFICULTY.INTERMEDIATE,
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
    });

    await Enrollment.create({
      userId: enrolledTrainee._id,
      courseId: course._id,
      status: ENROLLMENT_STATUS.IN_PROGRESS,
    });
  });

  it('creates assessment, hides answer keys from trainees, grades submission server-side, and records attempt history', async () => {
    const createRes = await request(app)
      .post(`/api/v1/courses/${course._id}/assessments`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Safety Readiness Quiz',
        passingScore: 70,
        status: ASSESSMENT_STATUS.ACTIVE,
        questions: [
          {
            prompt: 'Which gear protects head?',
            options: ['Helmet', 'Gloves'],
            correctOptionIndex: 0,
            competencyTag: 'PPE',
            weight: 2,
          },
          {
            prompt: 'Emergency exit must remain?',
            options: ['Locked', 'Clear'],
            correctOptionIndex: 1,
            competencyTag: 'Evacuation',
            weight: 1,
          },
        ],
      });
    expect(createRes.status).toBe(201);
    const assessmentId = createRes.body.data.assessment.id;

    // Unenrolled trainee blocked
    const unenrolledGet = await request(app)
      .get(`/api/v1/courses/${course._id}/assessments`)
      .set('Authorization', `Bearer ${unenrolledToken}`);
    expect(unenrolledGet.status).toBe(403);

    // Enrolled trainee sees assessment without correctOptionIndex
    const enrolledGet = await request(app)
      .get(`/api/v1/courses/${course._id}/assessments`)
      .set('Authorization', `Bearer ${enrolledToken}`);
    expect(enrolledGet.status).toBe(200);
    const traineeAssessment = enrolledGet.body.data.assessments[0];
    expect(traineeAssessment.questions[0].correctOptionIndex).toBeUndefined();

    const q1Id = traineeAssessment.questions[0].id || traineeAssessment.questions[0]._id;
    const q2Id = traineeAssessment.questions[1].id || traineeAssessment.questions[1]._id;

    // Submit 100% correct answers
    const submitRes = await request(app)
      .post(`/api/v1/assessments/${assessmentId}/submit`)
      .set('Authorization', `Bearer ${enrolledToken}`)
      .send({
        answers: [
          { questionId: String(q1Id), selectedOptionIndex: 0 },
          { questionId: String(q2Id), selectedOptionIndex: 1 },
        ],
      });
    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.score).toBe(100);
    expect(submitRes.body.data.passed).toBe(true);
    expect(submitRes.body.data.breakdown).toHaveLength(2);

    // Attempt history
    const attemptsRes = await request(app)
      .get(`/api/v1/assessments/${assessmentId}/attempts/me`)
      .set('Authorization', `Bearer ${enrolledToken}`);
    expect(attemptsRes.status).toBe(200);
    expect(attemptsRes.body.data.attempts).toHaveLength(1);
    expect(attemptsRes.body.data.attempts[0].score).toBe(100);
  });
});
