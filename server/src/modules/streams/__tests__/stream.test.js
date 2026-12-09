import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS, COURSE_STATUS, ENROLLMENT_STATUS } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { generateTokens } from '../../../services/token.service.js';
import { env } from '../../../config/environment.js';

describe('GET /api/v1/streams/:courseId/:lessonId', () => {
  const app = getTestApp();
  const videoDir = path.resolve(env.UPLOAD_DIR, 'videos');
  const testVideoName = 'sample-lesson.mp4';
  const testVideoPath = path.join(videoDir, testVideoName);
  const sampleBytes = Buffer.from('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'); // 36 bytes

  let trainer;
  let enrolledTrainee;
  let unenrolledTrainee;
  let course;
  let lessonId;
  let enrolledToken;
  let unenrolledToken;

  beforeEach(async () => {
    fs.mkdirSync(videoDir, { recursive: true });
    fs.writeFileSync(testVideoPath, sampleBytes);

    trainer = await User.create({
      email: 'stream.trainer@example.com',
      passwordHash: 'hash',
      firstName: 'Trainer',
      lastName: 'One',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });

    enrolledTrainee = await User.create({
      email: 'enrolled@example.com',
      passwordHash: 'hash',
      firstName: 'Enrolled',
      lastName: 'Learner',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    unenrolledTrainee = await User.create({
      email: 'unenrolled@example.com',
      passwordHash: 'hash',
      firstName: 'Other',
      lastName: 'Learner',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    lessonId = new mongoose.Types.ObjectId();
    course = await Course.create({
      title: 'Safety Basics',
      description: 'Foundational safety training module.',
      category: 'Safety',
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
      lessons: [
        {
          _id: lessonId,
          title: 'Lesson 1',
          videoFileName: testVideoName,
          durationSeconds: 120,
        },
      ],
    });

    await Enrollment.create({
      userId: enrolledTrainee._id,
      courseId: course._id,
      status: ENROLLMENT_STATUS.IN_PROGRESS,
    });

    enrolledToken = generateTokens(enrolledTrainee).accessToken;
    unenrolledToken = generateTokens(unenrolledTrainee).accessToken;
  });

  afterAll(() => {
    if (fs.existsSync(testVideoPath)) {
      fs.unlinkSync(testVideoPath);
    }
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get(`/api/v1/streams/${course._id}/${lessonId}`);
    expect(res.status).toBe(401);
  });

  it('rejects unenrolled trainee with 403 FORBIDDEN', async () => {
    const res = await request(app)
      .get(`/api/v1/streams/${course._id}/${lessonId}`)
      .set('Authorization', `Bearer ${unenrolledToken}`);
    expect(res.status).toBe(403);
  });

  it('streams 206 Partial Content for valid Range request from enrolled trainee', async () => {
    const res = await request(app)
      .get(`/api/v1/streams/${course._id}/${lessonId}`)
      .set('Authorization', `Bearer ${enrolledToken}`)
      .set('Range', 'bytes=0-9');

    expect(res.status).toBe(206);
    expect(res.headers['accept-ranges']).toBe('bytes');
    expect(res.headers['content-range']).toBe('bytes 0-9/36');
    expect(res.headers['content-length']).toBe('10');
    expect(res.headers['content-type']).toContain('video/mp4');
    expect(Buffer.from(res.body).toString()).toBe('0123456789');
  });

  it('returns 416 Range Not Satisfiable when range exceeds file size', async () => {
    const res = await request(app)
      .get(`/api/v1/streams/${course._id}/${lessonId}`)
      .set('Authorization', `Bearer ${enrolledToken}`)
      .set('Range', 'bytes=100-200');

    expect(res.status).toBe(416);
    expect(res.headers['content-range']).toBe('bytes */36');
  });

  it('prevents path traversal via videoFileName outside videos directory', async () => {
    const traversalLessonId = new mongoose.Types.ObjectId();
    course.lessons.push({
      _id: traversalLessonId,
      title: 'Traversal Test',
      videoFileName: '../../package.json',
      durationSeconds: 10,
    });
    await course.save();

    const res = await request(app)
      .get(`/api/v1/streams/${course._id}/${traversalLessonId}`)
      .set('Authorization', `Bearer ${enrolledToken}`);

    expect(res.status).toBe(404);
  });
});
