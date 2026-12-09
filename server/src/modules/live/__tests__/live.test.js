import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import http from 'http';
import request from 'supertest';
import { io as createClientSocket } from 'socket.io-client';
import { getTestApp } from '../../../__tests__/helpers.js';
import {
  ROLES,
  USER_STATUS,
  COURSE_STATUS,
  ENROLLMENT_STATUS,
  DIFFICULTY,
} from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { generateTokens } from '../../../services/token.service.js';
import { attachSocketServer } from '../../../realtime/socket.js';

describe('Recorded Lectures, Livestream, Comments & Real-Time Chat', () => {
  const app = getTestApp();
  let trainer;
  let otherTrainer;
  let enrolledTrainee;
  let unenrolledTrainee;
  let admin;
  let trainerToken;
  let otherTrainerToken;
  let enrolledToken;
  let unenrolledToken;
  let adminToken;
  let course;

  beforeEach(async () => {
    trainer = await User.create({
      email: 'live.trainer@example.com',
      passwordHash: 'hash',
      firstName: 'Live',
      lastName: 'Trainer',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    otherTrainer = await User.create({
      email: 'other.trainer@example.com',
      passwordHash: 'hash',
      firstName: 'Other',
      lastName: 'Trainer',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    enrolledTrainee = await User.create({
      email: 'live.enrolled@example.com',
      passwordHash: 'hash',
      firstName: 'Enrolled',
      lastName: 'Learner',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    unenrolledTrainee = await User.create({
      email: 'live.unenrolled@example.com',
      passwordHash: 'hash',
      firstName: 'Unenrolled',
      lastName: 'Learner',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    admin = await User.create({
      email: 'live.admin@example.com',
      passwordHash: 'hash',
      firstName: 'Portal',
      lastName: 'Admin',
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    });

    trainerToken = generateTokens(trainer).accessToken;
    otherTrainerToken = generateTokens(otherTrainer).accessToken;
    enrolledToken = generateTokens(enrolledTrainee).accessToken;
    unenrolledToken = generateTokens(unenrolledTrainee).accessToken;
    adminToken = generateTokens(admin).accessToken;

    course = await Course.create({
      title: 'Live Safety Training',
      description: 'Course with recorded lectures and live sessions.',
      category: 'Safety',
      difficulty: DIFFICULTY.BEGINNER,
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
    });

    await Enrollment.create({
      userId: enrolledTrainee._id,
      courseId: course._id,
      status: ENROLLMENT_STATUS.IN_PROGRESS,
    });
  });

  describe('Recorded Lectures & Comments', () => {
    it('allows course trainer to add a recorded lecture with https URL and enrolled trainee to view & comment', async () => {
      const addRes = await request(app)
        .post(`/api/v1/courses/${course._id}/lectures`)
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          title: 'Lecture 1: Fire Safety',
          videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
          durationSeconds: 300,
        });

      expect(addRes.status).toBe(201);
      const addedLesson = addRes.body.data.lecture;
      expect(addedLesson.title).toBe('Lecture 1: Fire Safety');
      expect(addedLesson.videoUrl).toBe('https://youtu.be/dQw4w9WgXcQ');

      // Enrolled trainee can mark lecture complete
      const progRes = await request(app)
        .patch(`/api/v1/enrollments/${course._id}/lessons/${addedLesson._id}/progress`)
        .set('Authorization', `Bearer ${enrolledToken}`)
        .send({ completed: true });
      expect(progRes.status).toBe(200);

      // Enrolled trainee posts a comment
      const commentRes = await request(app)
        .post(`/api/v1/courses/${course._id}/lectures/${addedLesson._id}/comments`)
        .set('Authorization', `Bearer ${enrolledToken}`)
        .send({ body: 'Great explanation of extinguisher classes!' });

      expect(commentRes.status).toBe(201);
      expect(commentRes.body.data.comment.body).toBe('Great explanation of extinguisher classes!');
      expect(commentRes.body.data.comment.authorRole).toBe(ROLES.TRAINEE);

      // Trainer replies with a comment
      const replyRes = await request(app)
        .post(`/api/v1/courses/${course._id}/lectures/${addedLesson._id}/comments`)
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({ body: 'Glad it helped!' });
      expect(replyRes.status).toBe(201);

      // Enrolled trainee lists comments
      const listRes = await request(app)
        .get(`/api/v1/courses/${course._id}/lectures/${addedLesson._id}/comments`)
        .set('Authorization', `Bearer ${enrolledToken}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.comments).toHaveLength(2);
    });

    it('rejects unauthenticated (401), non-owner trainer (403), and unenrolled trainee (403)', async () => {
      const unauth = await request(app)
        .post(`/api/v1/courses/${course._id}/lectures`)
        .send({ title: 'No Auth', videoUrl: 'https://youtu.be/dQw4w9WgXcQ' });
      expect(unauth.status).toBe(401);

      const nonOwner = await request(app)
        .post(`/api/v1/courses/${course._id}/lectures`)
        .set('Authorization', `Bearer ${otherTrainerToken}`)
        .send({ title: 'Other Trainer', videoUrl: 'https://youtu.be/dQw4w9WgXcQ' });
      expect(nonOwner.status).toBe(403);

      const badUrl = await request(app)
        .post(`/api/v1/courses/${course._id}/lectures`)
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({ title: 'Insecure URL', videoUrl: 'javascript:alert(1)' });
      expect(badUrl.status).toBe(400);

      const addRes = await request(app)
        .post(`/api/v1/courses/${course._id}/lectures`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Admin Lecture', videoUrl: 'https://youtu.be/dQw4w9WgXcQ' });
      expect(addRes.status).toBe(201);
      const lessonId = addRes.body.data.lecture._id;

      const unenrolledComment = await request(app)
        .post(`/api/v1/courses/${course._id}/lectures/${lessonId}/comments`)
        .set('Authorization', `Bearer ${unenrolledToken}`)
        .send({ body: 'Should be blocked' });
      expect(unenrolledComment.status).toBe(403);
    });
  });

  describe('Livestream Session & Real-Time Live Chat', () => {
    let httpServer;
    let ioServer;
    let serverUrl;

    afterEach(async () => {
      if (ioServer) {
        ioServer.close();
        ioServer = null;
      }
      if (httpServer) {
        await new Promise((resolve) => httpServer.close(resolve));
        httpServer = null;
      }
    });

    it('configures livestream with normalized YouTube embed URL & Meet URL and enforces access', async () => {
      const putRes = await request(app)
        .put(`/api/v1/courses/${course._id}/livestream`)
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          title: 'Live Safety Workshop',
          youtubeUrl: 'https://www.youtube.com/live/dQw4w9WgXcQ',
          meetUrl: 'https://meet.google.com/abc-defg-hij',
          status: 'live',
        });

      expect(putRes.status).toBe(200);
      expect(putRes.body.data.livestream.embedUrl).toBe(
        'https://www.youtube.com/embed/dQw4w9WgXcQ'
      );
      expect(putRes.body.data.livestream.meetUrl).toBe('https://meet.google.com/abc-defg-hij');

      const getEnrolled = await request(app)
        .get(`/api/v1/courses/${course._id}/livestream`)
        .set('Authorization', `Bearer ${enrolledToken}`);
      expect(getEnrolled.status).toBe(200);
      expect(getEnrolled.body.data.livestream.title).toBe('Live Safety Workshop');

      const getUnenrolled = await request(app)
        .get(`/api/v1/courses/${course._id}/livestream`)
        .set('Authorization', `Bearer ${unenrolledToken}`);
      expect(getUnenrolled.status).toBe(403);
    });

    it('streams live chat messages in real time over Socket.IO and enforces auth/enrollment', async () => {
      httpServer = http.createServer(app);
      ioServer = attachSocketServer(httpServer, { corsOrigin: 'http://localhost:5173' });
      app.set('io', ioServer);

      await new Promise((resolve) => httpServer.listen(0, resolve));
      const { port } = httpServer.address();
      serverUrl = `http://localhost:${port}`;

      // Unauthenticated socket should fail
      const unauthSocket = createClientSocket(serverUrl, {
        transports: ['websocket'],
        autoConnect: true,
      });
      await new Promise((resolve) => {
        unauthSocket.on('connect_error', (err) => {
          expect(err.message).toMatch(/unauthorized/i);
          unauthSocket.close();
          resolve();
        });
      });

      const traineeSocket = createClientSocket(serverUrl, {
        transports: ['websocket'],
        auth: { token: enrolledToken },
      });
      const trainerSocket = createClientSocket(serverUrl, {
        transports: ['websocket'],
        auth: { token: trainerToken },
      });
      const unenrolledSocket = createClientSocket(serverUrl, {
        transports: ['websocket'],
        auth: { token: unenrolledToken },
      });

      try {
        await Promise.all([
          new Promise((res) => traineeSocket.on('connect', res)),
          new Promise((res) => trainerSocket.on('connect', res)),
          new Promise((res) => unenrolledSocket.on('connect', res)),
        ]);

        const joinTrainee = await traineeSocket.emitWithAck('chat:join', {
          courseId: String(course._id),
        });
        expect(joinTrainee.ok).toBe(true);

        const joinTrainer = await trainerSocket.emitWithAck('chat:join', {
          courseId: String(course._id),
        });
        expect(joinTrainer.ok).toBe(true);

        const joinUnenrolled = await unenrolledSocket.emitWithAck('chat:join', {
          courseId: String(course._id),
        });
        expect(joinUnenrolled.ok).toBe(false);

        const receivedPromise = new Promise((resolve) => {
          trainerSocket.once('chat:message', resolve);
        });

        const sendAck = await traineeSocket.emitWithAck('chat:send', {
          courseId: String(course._id),
          body: 'Hello from the live portal!',
        });
        expect(sendAck.ok).toBe(true);

        const broadcastMsg = await receivedPromise;
        expect(broadcastMsg.body).toBe('Hello from the live portal!');
        expect(broadcastMsg.authorRole).toBe(ROLES.TRAINEE);

        // Verify persisted via REST history
        const histRes = await request(app)
          .get(`/api/v1/courses/${course._id}/chat`)
          .set('Authorization', `Bearer ${enrolledToken}`);
        expect(histRes.status).toBe(200);
        expect(histRes.body.data.messages).toHaveLength(1);
        expect(histRes.body.data.messages[0].body).toBe('Hello from the live portal!');
      } finally {
        traineeSocket.close();
        trainerSocket.close();
        unenrolledSocket.close();
      }
    });
  });
});
