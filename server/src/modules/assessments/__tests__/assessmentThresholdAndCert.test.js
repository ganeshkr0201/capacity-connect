import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import sharp from 'sharp';
import { getTestApp } from '../../../__tests__/helpers.js';
import { COURSE_STATUS, ENROLLMENT_STATUS, ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { Certificate } from '../../../models/certificate.model.js';
import { generateTokens } from '../../../services/token.service.js';

describe('80% Assessment Pass Threshold, Full-Course Gate & Automated Certificate Generation', () => {
  const app = getTestApp();
  let trainer;
  let trainee;
  let trainerToken;
  let traineeToken;
  let course;

  beforeEach(async () => {
    trainer = await User.create({
      email: 'cert.trainer@example.com',
      passwordHash: 'hash',
      firstName: 'Ananya',
      lastName: 'Bose',
      designation: 'Lead Cloud Instructor',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    trainee = await User.create({
      email: 'cert.trainee@example.com',
      passwordHash: 'hash',
      firstName: 'Vikram',
      lastName: 'Joshi',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    trainerToken = generateTokens(trainer).accessToken;
    traineeToken = generateTokens(trainee).accessToken;

    course = await Course.create({
      title: 'Production Kubernetes',
      slug: 'production-kubernetes',
      description: 'Deploy and operate k8s clusters.',
      category: 'Cloud',
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
      lessons: [
        { title: 'Lesson 1', videoFileName: 'l1.mp4', durationSeconds: 120 },
      ],
    });

    await Enrollment.create({
      userId: trainee._id,
      courseId: course._id,
      status: ENROLLMENT_STATUS.ENROLLED,
    });
  });

  it('gates exam until 100% lessons complete, enforces 80% pass, and auto-issues certificate with signatures', async () => {
    // Trainer uploads signature image
    const sigBuffer = await sharp({
      create: { width: 300, height: 100, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 0 } },
    })
      .png()
      .toBuffer();

    const sigUploadRes = await request(app)
      .post('/api/v1/profiles/me/signature')
      .set('Authorization', `Bearer ${trainerToken}`)
      .attach('signature', sigBuffer, { filename: 'sig.png', contentType: 'image/png' });
    expect(sigUploadRes.status).toBe(200);
    expect(sigUploadRes.body.data.signatureUrl).toMatch(/^\/api\/v1\/profiles\/signatures\//);

    const badCreate = await request(app)
      .post(`/api/v1/courses/${course._id}/assessments`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Final Check',
        passingScore: 70,
        questions: [
          { prompt: 'Question one text?', options: ['A', 'B'], correctOptionIndex: 0 },
        ],
      });
    expect(badCreate.status).toBe(400);

    const createRes = await request(app)
      .post(`/api/v1/courses/${course._id}/assessments`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Final Competency Assessment',
        questions: Array.from({ length: 5 }, (_, idx) => ({
          prompt: `Question ${idx + 1} about pods?`,
          options: ['Yes', 'No'],
          correctOptionIndex: 0,
        })),
      });
    expect(createRes.status).toBe(201);
    const assessment = createRes.body.data.assessment;
    const qIds = assessment.questions.map((q) => q.id || q._id);

    // Submitting exam before completing all lessons -> 403 FORBIDDEN
    const gatedRes = await request(app)
      .post(`/api/v1/assessments/${assessment.id}/submit`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({
        answers: qIds.map((questionId) => ({ questionId, selectedOptionIndex: 0 })),
      });
    expect(gatedRes.status).toBe(403);

    // Complete the lesson
    const lessonId = String(course.lessons[0]._id);
    const progRes = await request(app)
      .patch(`/api/v1/trainee/learn/${course._id}/lessons/${lessonId}/progress`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ positionSeconds: 120, watchedSecondsDelta: 120, durationSeconds: 120 });
    expect(progRes.status).toBe(200);

    // 3 / 5 = 60% -> fail, no certificate
    const failRes = await request(app)
      .post(`/api/v1/assessments/${assessment.id}/submit`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({
        answers: qIds.map((questionId, idx) => ({
          questionId,
          selectedOptionIndex: idx < 3 ? 0 : 1,
        })),
      });
    expect(failRes.status).toBe(201);
    expect(failRes.body.data.attempt.score).toBe(60);
    expect(failRes.body.data.attempt.passed).toBe(false);
    expect(await Certificate.countDocuments({ userId: trainee._id, courseId: course._id })).toBe(0);

    // Status endpoint must report ineligible and null certificate at 60%
    const prePassStatus = await request(app)
      .get(`/api/v1/trainee/certificates/${course._id}/status`)
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(prePassStatus.status).toBe(200);
    expect(prePassStatus.body.data.status.eligible).toBe(false);
    expect(prePassStatus.body.data.status.certificate).toBeNull();

    // 4 / 5 = 80% -> pass & auto-issue certificate!
    const passRes = await request(app)
      .post(`/api/v1/assessments/${assessment.id}/submit`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({
        answers: qIds.map((questionId, idx) => ({
          questionId,
          selectedOptionIndex: idx < 4 ? 0 : 1,
        })),
      });
    expect(passRes.status).toBe(201);
    expect(passRes.body.data.attempt.score).toBe(80);
    expect(passRes.body.data.attempt.passed).toBe(true);
    expect(passRes.body.data.certificate).toBeTruthy();

    // Update trainee typed signature
    const typedSigRes = await request(app)
      .patch(`/api/v1/trainee/certificates/${course._id}/signature`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ traineeSignature: 'Vikram S. Joshi' });
    expect(typedSigRes.status).toBe(200);
    expect(typedSigRes.body.data.certificate.traineeSignature).toBe('Vikram S. Joshi');

    const certsRes = await request(app)
      .get('/api/v1/trainee/certificates')
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(certsRes.status).toBe(200);
    const cert = certsRes.body.data.certificates[0];
    expect(cert.traineeName).toBe('Vikram Joshi');
    expect(cert.courseTitle).toBe('Production Kubernetes');
    expect(cert.trainerName).toBe('Ananya Bose');
    expect(cert.trainerSignatureUrl).toBe(sigUploadRes.body.data.signatureUrl);
    expect(cert.traineeSignature).toBe('Vikram S. Joshi');
    expect(cert.scorePercentage).toBe(80);
    expect(cert.certificateCode).toMatch(/^CC-/);
  });
});
