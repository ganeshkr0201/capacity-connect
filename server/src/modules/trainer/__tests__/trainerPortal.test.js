import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { AssignmentSubmission, LessonRating } from '../../../models/traineePortal.models.js';
import { generateTokens } from '../../../services/token.service.js';

const app = getTestApp();

describe('Trainer Overview & Support API', () => {
  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Course.deleteMany({}),
      Enrollment.deleteMany({}),
      AssignmentSubmission.deleteMany({}),
      LessonRating.deleteMany({}),
    ]);
  });

  it('returns course, enrollment, pending submission, average rating stats and recent activity for owning trainer', async () => {
    const trainer = await User.create({
      firstName: 'Anita',
      lastName: 'Rao',
      email: 'anita-trainer@example.com',
      passwordHash: 'hashed',
      role: 'trainer',
      status: 'active',
    });
    const trainee = await User.create({
      firstName: 'Ravi',
      lastName: 'Verma',
      email: 'ravi-trainee@example.com',
      passwordHash: 'hashed',
      role: 'trainee',
      status: 'active',
    });

    const { accessToken: trainerToken } = generateTokens(trainer);

    const course = await Course.create({
      title: 'Safety Operations',
      slug: 'safety-operations',
      description: 'Core safety practices for field teams.',
      category: 'Safety',
      difficulty: 'beginner',
      trainerId: trainer._id,
      status: 'published',
      phases: [
        {
          id: 'ph1',
          title: 'Phase 1',
          modules: [
            {
              id: 'm1',
              title: 'Module 01',
              lectures: [{ id: 'asg-1', title: 'Hazard Quiz', type: 'assignment', maxPoints: 50 }],
            },
          ],
        },
      ],
    });

    await Enrollment.create({
      userId: trainee._id,
      courseId: course._id,
      progressPercent: 25,
    });

    await AssignmentSubmission.create({
      userId: trainee._id,
      courseId: course._id,
      lessonId: 'asg-1',
      objectKey: 'submissions/sample.pdf',
      fileName: 'hazard.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1024,
      attemptNumber: 1,
      maxPoints: 50,
      status: 'awaiting_review',
    });

    await LessonRating.create({
      userId: trainee._id,
      courseId: course._id,
      lessonId: 'lec-1',
      rating: 4,
      comment: 'Clear explanation',
    });

    const res = await request(app)
      .get('/api/v1/trainer/overview')
      .set('Authorization', `Bearer ${trainerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.stats).toEqual({
      totalCourses: 1,
      publishedCourses: 1,
      enrolledTrainees: 1,
      submissionsToReview: 1,
      averageRating: 4,
    });
    expect(res.body.data.recentActivity.length).toBeGreaterThanOrEqual(1);
  });

  it('rejects trainee access to /api/v1/trainer/overview', async () => {
    const trainee = await User.create({
      firstName: 'Ravi',
      lastName: 'Verma',
      email: 'ravi-only@example.com',
      passwordHash: 'hashed',
      role: 'trainee',
      status: 'active',
    });
    const { accessToken: traineeToken } = generateTokens(trainee);

    const res = await request(app)
      .get('/api/v1/trainer/overview')
      .set('Authorization', `Bearer ${traineeToken}`);

    expect(res.status).toBe(403);
  });
});
