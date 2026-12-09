import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import { getTestApp } from '../../../__tests__/helpers.js';
import {
  ROLES,
  USER_STATUS,
  COURSE_STATUS,
  ENROLLMENT_STATUS,
  RESOURCE_TYPE,
  DIFFICULTY,
} from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { generateTokens } from '../../../services/token.service.js';
import { env } from '../../../config/environment.js';

describe('Course Resources API', () => {
  const app = getTestApp();
  let trainer;
  let otherTrainer;
  let enrolledTrainee;
  let unenrolledTrainee;
  let trainerToken;
  let otherTrainerToken;
  let enrolledToken;
  let unenrolledToken;
  let course;

  beforeEach(async () => {
    trainer = await User.create({
      email: 'res.trainer@example.com',
      passwordHash: 'hash',
      firstName: 'Res',
      lastName: 'Trainer',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    otherTrainer = await User.create({
      email: 'res.other@example.com',
      passwordHash: 'hash',
      firstName: 'Other',
      lastName: 'Trainer',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    enrolledTrainee = await User.create({
      email: 'res.enrolled@example.com',
      passwordHash: 'hash',
      firstName: 'Enrolled',
      lastName: 'Trainee',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    unenrolledTrainee = await User.create({
      email: 'res.unenrolled@example.com',
      passwordHash: 'hash',
      firstName: 'Unenrolled',
      lastName: 'Trainee',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    trainerToken = generateTokens(trainer).accessToken;
    otherTrainerToken = generateTokens(otherTrainer).accessToken;
    enrolledToken = generateTokens(enrolledTrainee).accessToken;
    unenrolledToken = generateTokens(unenrolledTrainee).accessToken;

    course = await Course.create({
      title: 'Resource Course',
      description: 'Course with attached learning resources.',
      category: 'Safety',
      difficulty: DIFFICULTY.BEGINNER,
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
    });

    await Enrollment.create({
      userId: enrolledTrainee._id,
      courseId: course._id,
      status: ENROLLMENT_STATUS.ENROLLED,
    });
  });

  afterAll(() => {
    const resourceDir = path.resolve(env.UPLOAD_DIR, 'resources');
    if (fs.existsSync(resourceDir)) {
      fs.rmSync(resourceDir, { recursive: true, force: true });
    }
  });

  it('allows owning trainer to add link resource, upload safe PDF, blocks disallowed MIME, enforces access, and deletes', async () => {
    // Link resource
    const linkRes = await request(app)
      .post(`/api/v1/courses/${course._id}/resources`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'OSHA Guide',
        type: RESOURCE_TYPE.LINK,
        url: 'https://example.org/osha-guide',
      });
    expect(linkRes.status).toBe(201);
    const linkResourceId = linkRes.body.data.resource.id;

    // Safe PDF upload
    const pdfRes = await request(app)
      .post(`/api/v1/courses/${course._id}/resources`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .field('title', 'Checklist PDF')
      .field('type', RESOURCE_TYPE.DOCUMENT)
      .attach('file', Buffer.from('%PDF-1.4 sample'), {
        filename: 'checklist.pdf',
        contentType: 'application/pdf',
      });
    expect(pdfRes.status).toBe(201);
    expect(pdfRes.body.data.resource.mimeType).toBe('application/pdf');

    // Disallowed executable upload rejected
    const exeRes = await request(app)
      .post(`/api/v1/courses/${course._id}/resources`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .field('title', 'Bad File')
      .field('type', RESOURCE_TYPE.DOCUMENT)
      .attach('file', Buffer.from('MZ'), {
        filename: 'malware.exe',
        contentType: 'application/x-msdownload',
      });
    expect(exeRes.status).toBe(400);

    // Enrolled trainee can view resources
    const enrolledList = await request(app)
      .get(`/api/v1/courses/${course._id}/resources`)
      .set('Authorization', `Bearer ${enrolledToken}`);
    expect(enrolledList.status).toBe(200);
    expect(enrolledList.body.data.resources).toHaveLength(2);

    // Unenrolled trainee blocked
    const unenrolledList = await request(app)
      .get(`/api/v1/courses/${course._id}/resources`)
      .set('Authorization', `Bearer ${unenrolledToken}`);
    expect(unenrolledList.status).toBe(403);

    // Non-owner trainer cannot delete
    const forbiddenDel = await request(app)
      .delete(`/api/v1/resources/${linkResourceId}`)
      .set('Authorization', `Bearer ${otherTrainerToken}`);
    expect(forbiddenDel.status).toBe(403);

    // Owner deletes
    const ownerDel = await request(app)
      .delete(`/api/v1/resources/${linkResourceId}`)
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(ownerDel.status).toBe(200);
  });
});
