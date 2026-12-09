import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS, COURSE_STATUS, DIFFICULTY, ENROLLMENT_STATUS } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { DailyActivity } from '../../../models/traineePortal.models.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Trainee Learn Player API (Progress, Notes, Ratings)', () => {
  const app = getTestApp();
  let trainee;
  let otherTrainee;
  let trainer;
  let traineeToken;
  let otherToken;
  let course;

  beforeEach(async () => {
    trainee = await User.create({
      email: 'learn.t1@example.com',
      passwordHash: 'hash',
      firstName: 'Asha',
      lastName: 'Rao',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    otherTrainee = await User.create({
      email: 'learn.t2@example.com',
      passwordHash: 'hash',
      firstName: 'Rohan',
      lastName: 'Das',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    trainer = await User.create({
      email: 'learn.tr@example.com',
      passwordHash: 'hash',
      firstName: 'Vikram',
      lastName: 'Sen',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });

    traineeToken = generateTokens(trainee).accessToken;
    otherToken = generateTokens(otherTrainee).accessToken;

    course = await Course.create({
      title: 'Player Course',
      slug: 'player-course',
      description: 'Course for player progress tests.',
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
                { id: 'lec-1', title: 'Intro Video', type: 'video', durationSeconds: 100 },
                { id: 'lec-2', title: 'Second Video', type: 'video', durationSeconds: 200 },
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

  it('denies non-enrolled trainees (403) and returns course state for enrolled trainee', async () => {
    const denied = await request(app)
      .get(`/api/v1/trainee/learn/${course._id}/state`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(denied.status).toBe(403);

    const ok = await request(app)
      .get(`/api/v1/trainee/learn/${course._id}/state`)
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.course.slug).toBe('player-course');
    expect(ok.body.data.enrollment).toBeTruthy();
  });

  it('saves video position, marks complete at >=90% watched, and feeds DailyActivity', async () => {
    const partial = await request(app)
      .patch(`/api/v1/trainee/learn/${course._id}/lessons/lec-1/progress`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ positionSeconds: 45, watchedSecondsDelta: 45, durationSeconds: 100 });

    expect(partial.status).toBe(200);
    expect(partial.body.data.progress.completed).toBe(false);
    expect(partial.body.data.progress.positionSeconds).toBe(45);
    expect(partial.body.data.enrollment.progressPercent).toBe(0);

    const complete = await request(app)
      .patch(`/api/v1/trainee/learn/${course._id}/lessons/lec-1/progress`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ positionSeconds: 92, watchedSecondsDelta: 47, durationSeconds: 100 });

    expect(complete.status).toBe(200);
    expect(complete.body.data.progress.completed).toBe(true);
    expect(complete.body.data.enrollment.progressPercent).toBe(50);

    const activity = await DailyActivity.findOne({
      userId: trainee._id,
      dateKey: new Date().toISOString().slice(0, 10),
    });
    expect(activity).toBeTruthy();
    expect(activity.minutesWatched).toBeGreaterThanOrEqual(1);
  });

  it('stores private trainee notes and editable per-lesson ratings', async () => {
    const saveNote = await request(app)
      .put(`/api/v1/trainee/learn/${course._id}/lessons/lec-1/notes`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ content: 'Remember to check PPE checklist.' });
    expect(saveNote.status).toBe(200);
    expect(saveNote.body.data.note.content).toBe('Remember to check PPE checklist.');

    const getNote = await request(app)
      .get(`/api/v1/trainee/learn/${course._id}/lessons/lec-1/notes`)
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(getNote.status).toBe(200);
    expect(getNote.body.data.note.content).toBe('Remember to check PPE checklist.');

    const saveRating = await request(app)
      .put(`/api/v1/trainee/learn/${course._id}/lessons/lec-1/rating`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ rating: 5, comment: 'Clear pacing!' });
    expect(saveRating.status).toBe(200);
    expect(saveRating.body.data.rating.rating).toBe(5);

    const updateRating = await request(app)
      .put(`/api/v1/trainee/learn/${course._id}/lessons/lec-1/rating`)
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ rating: 4, comment: 'Updated comment' });
    expect(updateRating.status).toBe(200);
    expect(updateRating.body.data.rating.rating).toBe(4);
  });
});
