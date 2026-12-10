import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import sharp from 'sharp';
import { getTestApp } from '../../../__tests__/helpers.js';
import { COURSE_STATUS, ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { Competency } from '../../../models/competency.model.js';
import { TraineeCompetency } from '../../../models/traineeCompetency.model.js';
import {
  AssignmentSubmission,
  DailyActivity,
  LectureProgress,
  LessonRating,
} from '../../../models/traineePortal.models.js';
import { StoredObject } from '../../../services/objectStorage.service.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Profiles API & Permissions (/api/v1/profiles, /trainers/:id, /trainees/:id)', () => {
  const app = getTestApp();
  let trainer;
  let otherTrainer;
  let trainee;
  let otherTrainee;
  let admin;
  let trainerToken;
  let otherTrainerToken;
  let traineeToken;
  let otherTraineeToken;
  let adminToken;

  beforeEach(async () => {
    trainer = await User.create({
      email: 'trainer.profile@example.com',
      passwordHash: 'hash',
      firstName: 'Kavita',
      lastName: 'Nair',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
      headline: 'Cloud & Kubernetes Architect',
      organization: 'CloudScale',
      designation: 'Principal Trainer',
    });
    otherTrainer = await User.create({
      email: 'other.trainer@example.com',
      passwordHash: 'hash',
      firstName: 'Rohan',
      lastName: 'Mehta',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    trainee = await User.create({
      email: 'trainee.profile@example.com',
      passwordHash: 'hash',
      firstName: 'Arjun',
      lastName: 'Verma',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    otherTrainee = await User.create({
      email: 'other.trainee@example.com',
      passwordHash: 'hash',
      firstName: 'Neha',
      lastName: 'Kulkarni',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    admin = await User.create({
      email: 'admin.profile@example.com',
      passwordHash: 'hash',
      firstName: 'Admin',
      lastName: 'User',
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    });

    trainerToken = generateTokens(trainer).accessToken;
    otherTrainerToken = generateTokens(otherTrainer).accessToken;
    traineeToken = generateTokens(trainee).accessToken;
    otherTraineeToken = generateTokens(otherTrainee).accessToken;
    adminToken = generateTokens(admin).accessToken;
  });

  it('rejects unauthenticated requests to profile endpoints with 401', async () => {
    expect((await request(app).get('/api/v1/profiles/me')).status).toBe(401);
    expect((await request(app).get(`/api/v1/trainers/${trainer._id}`)).status).toBe(401);
    expect((await request(app).get(`/api/v1/trainees/${trainee._id}`)).status).toBe(401);
  });

  it('returns and updates own profile, computes completeness, and blocks role/status/email escalation', async () => {
    const meRes = await request(app)
      .get('/api/v1/profiles/me')
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.profile.completeness.percentage).toBe(0);

    const patchRes = await request(app)
      .patch('/api/v1/profiles/me')
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({
        headline: 'Aspiring DevOps Engineer',
        bio: 'Building resilient cloud infrastructure and CI/CD pipelines across distributed teams.',
        languages: [{ name: 'English', level: 'Fluent' }],
        skills: ['Docker', 'Kubernetes', 'Terraform'],
        socialLinks: {
          linkedin: 'https://linkedin.com/in/arjunverma',
          github: 'https://github.com/arjunverma',
        },
        showEmail: true,
        shareProgress: false,
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.profile.headline).toBe('Aspiring DevOps Engineer');
    expect(patchRes.body.data.profile.showEmail).toBe(true);
    expect(patchRes.body.data.profile.shareProgress).toBe(false);
    // 4 of 6 criteria met (headline, about>=50, >=3 skills, >=1 language; missing photo & exp/edu)
    expect(patchRes.body.data.profile.completeness.completedCount).toBe(4);
    expect(patchRes.body.data.profile.completeness.percentage).toBe(67);

    // Block escalation / immutable fields
    for (const badPayload of [
      { role: ROLES.ADMIN },
      { status: USER_STATUS.SUSPENDED },
      { email: 'hacked@example.com' },
    ]) {
      const badRes = await request(app)
        .patch('/api/v1/profiles/me')
        .set('Authorization', `Bearer ${traineeToken}`)
        .send(badPayload);
      expect(badRes.status).toBe(400);
      expect(badRes.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('uploads, re-encodes to 640px WebP, serves, and deletes profile photo while rejecting spoofed files', async () => {
    // Spoofed file (text pretending to be png)
    const spoofRes = await request(app)
      .post('/api/v1/profiles/me/photo')
      .set('Authorization', `Bearer ${trainerToken}`)
      .attach('photo', Buffer.from('not-really-an-image'), {
        filename: 'avatar.png',
        contentType: 'image/png',
      });
    expect(spoofRes.status).toBe(400);

    // Real PNG image (800x1000)
    const pngBuffer = await sharp({
      create: {
        width: 800,
        height: 1000,
        channels: 3,
        background: { r: 40, g: 57, b: 135 },
      },
    })
      .png()
      .toBuffer();

    const uploadRes = await request(app)
      .post('/api/v1/profiles/me/photo')
      .set('Authorization', `Bearer ${trainerToken}`)
      .attach('photo', pngBuffer, {
        filename: 'portrait.png',
        contentType: 'image/png',
      });

    expect(uploadRes.status).toBe(200);
    const photoUrl = uploadRes.body.data.photoUrl;
    expect(photoUrl).toMatch(/^\/api\/v1\/profiles\/photos\//);

    // Verify stored object is WebP and 640px wide
    const stored = await StoredObject.findOne({ key: uploadRes.body.data.photoObjectKey });
    expect(stored).not.toBeNull();
    expect(stored.contentType).toBe('image/webp');
    const meta = await sharp(stored.data).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(640);
    expect(meta.height).toBe(800);

    // Verify serving endpoint
    const serveRes = await request(app).get(photoUrl);
    expect(serveRes.status).toBe(200);
    expect(serveRes.headers['content-type']).toContain('image/webp');

    // Delete photo
    const delRes = await request(app)
      .delete('/api/v1/profiles/me/photo')
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.photoUrl).toBeNull();
    expect(await StoredObject.findOne({ key: uploadRes.body.data.photoObjectKey })).toBeNull();
  });

  it('supports CRUD and reorder for experience and education entries with ownership checks', async () => {
    const addExp1 = await request(app)
      .post('/api/v1/profiles/me/experience')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Cloud Engineer',
        organization: 'Alpha',
        employmentType: 'Full time',
        location: 'Pune',
        startMonth: 1,
        startYear: 2020,
        endMonth: 12,
        endYear: 2022,
      });
    expect(addExp1.status).toBe(201);
    const exp1Id = addExp1.body.data.entry.id;

    const addExp2 = await request(app)
      .post('/api/v1/profiles/me/experience')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Principal Trainer',
        organization: 'CloudScale',
        employmentType: 'Full time',
        startMonth: 1,
        startYear: 2023,
        current: true,
      });
    expect(addExp2.status).toBe(201);
    const exp2Id = addExp2.body.data.entry.id;

    // Ownership check: otherTrainer cannot update trainer's entry
    const stealRes = await request(app)
      .patch(`/api/v1/profiles/me/experience/${exp1Id}`)
      .set('Authorization', `Bearer ${otherTrainerToken}`)
      .send({ title: 'Hacked' });
    expect(stealRes.status).toBe(404);

    // Reorder
    const reorderRes = await request(app)
      .patch('/api/v1/profiles/me/experience/reorder')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ orderedIds: [exp2Id, exp1Id] });
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.data.experience.map((e) => e.id)).toEqual([exp2Id, exp1Id]);

    // Education CRUD
    const addEdu = await request(app)
      .post('/api/v1/profiles/me/education')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        degree: 'M.Tech',
        institution: 'IIT Bombay',
        fieldOfStudy: 'Distributed Systems',
        startYear: 2015,
        endYear: 2017,
      });
    expect(addEdu.status).toBe(201);
    const eduId = addEdu.body.data.entry.id;

    const delEdu = await request(app)
      .delete(`/api/v1/profiles/me/education/${eduId}`)
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(delEdu.status).toBe(200);
    expect(delEdu.body.data.education).toHaveLength(0);
  });

  it('computes trainer badges, hides drafts & email by default, returns reviews, and allows trainer to report review', async () => {
    const publishedCourse = await Course.create({
      title: 'Kubernetes Mastery',
      slug: 'kubernetes-mastery',
      description: 'Production k8s',
      category: 'Cloud',
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
      lessons: [{ title: 'Intro', videoFileName: 'intro.mp4', durationSeconds: 120 }],
    });
    await Course.create({
      title: 'Secret Draft Course',
      slug: 'secret-draft-course',
      description: 'Draft only',
      category: 'Cloud',
      trainerId: trainer._id,
      status: COURSE_STATUS.DRAFT,
    });

    await Enrollment.create({
      userId: trainee._id,
      courseId: publishedCourse._id,
      progressPercent: 50,
    });

    // 10 ratings >= 4.5 to earn Top rated
    const raters = await Promise.all(
      Array.from({ length: 10 }, (_, idx) =>
        User.create({
          email: `rater${idx}@example.com`,
          passwordHash: 'hash',
          firstName: `Rater${idx}`,
          lastName: 'Singh',
          role: ROLES.TRAINEE,
          status: USER_STATUS.ACTIVE,
        })
      )
    );
    const ratings = await Promise.all(
      raters.map((u, idx) =>
        LessonRating.create({
          userId: u._id,
          courseId: publishedCourse._id,
          lessonId: String(publishedCourse.lessons[0]._id),
          rating: idx === 0 ? 4 : 5,
          comment: `Great session ${idx}`,
        })
      )
    );

    // 5 graded submissions within 1 day to earn Quick reviewer
    const now = Date.now();
    await Promise.all(
      Array.from({ length: 5 }, (_, idx) =>
        AssignmentSubmission.create({
          userId: raters[idx]._id,
          courseId: publishedCourse._id,
          lessonId: String(publishedCourse.lessons[0]._id),
          objectKey: `assignments/sub-${idx}`,
          fileName: `sub-${idx}.pdf`,
          mimeType: 'application/pdf',
          sizeBytes: 1024,
          attemptNumber: 1,
          status: 'reviewed',
          gradedBy: trainer._id,
          createdAt: new Date(now - 24 * 60 * 60 * 1000),
          gradedAt: new Date(now),
        })
      )
    );

    const res = await request(app)
      .get(`/api/v1/trainers/${trainer._id}`)
      .set('Authorization', `Bearer ${traineeToken}`);

    expect(res.status).toBe(200);
    const data = res.body.data.trainer;
    expect(data.email).toBeUndefined();
    expect(data.courses).toHaveLength(1);
    expect(data.courses[0].title).toBe('Kubernetes Mastery');
    expect(data.stats.coursesCount).toBe(1);
    expect(data.stats.learnersCount).toBe(1);
    expect(data.stats.averageRating).toBe(4.9);
    expect(data.badges.map((b) => b.key)).toEqual(
      expect.arrayContaining(['top_rated', 'quick_reviewer', 'course_creator'])
    );
    expect(data.reviews.totalCount).toBe(10);
    expect(data.reviews.items[0].reviewerName).toMatch(/^Rater\d+ S\.$/);

    // Trainer can report a review on their course; otherTrainer cannot
    const reviewId = ratings[0]._id;
    const forbiddenReport = await request(app)
      .post(`/api/v1/profiles/reviews/${reviewId}/report`)
      .set('Authorization', `Bearer ${otherTrainerToken}`)
      .send({ reason: 'Inappropriate content' });
    expect(forbiddenReport.status).toBe(403);

    const reportRes = await request(app)
      .post(`/api/v1/profiles/reviews/${reviewId}/report`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ reason: 'Off-topic promotional text' });
    expect(reportRes.status).toBe(201);
  });

  it('enforces strict trainee privacy: blocks unrelated users/trainers, scopes trainer view, and respects shareProgress', async () => {
    const trainerCourse = await Course.create({
      title: 'Trainer K8s',
      slug: 'trainer-k8s',
      description: 'Desc',
      category: 'Cloud',
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
      lessons: [{ title: 'L1', videoFileName: 'l1.mp4', durationSeconds: 60 }],
    });
    const otherCourse = await Course.create({
      title: 'Other Course',
      slug: 'other-course',
      description: 'Desc',
      category: 'Cloud',
      trainerId: otherTrainer._id,
      status: COURSE_STATUS.PUBLISHED,
    });

    await Enrollment.create({
      userId: trainee._id,
      courseId: trainerCourse._id,
      status: 'completed',
      progressPercent: 100,
    });
    await Enrollment.create({
      userId: trainee._id,
      courseId: otherCourse._id,
      status: 'enrolled',
      progressPercent: 25,
    });
    await LectureProgress.create({
      userId: trainee._id,
      courseId: trainerCourse._id,
      lessonId: String(trainerCourse.lessons[0]._id),
      completed: true,
    });

    // 7 days of activity for Day streak badge
    await Promise.all(
      Array.from({ length: 7 }, (_, i) =>
        DailyActivity.create({
          userId: trainee._id,
          dateKey: `2026-12-0${i + 1}`,
          minutesWatched: 15,
        })
      )
    );

    const comp = await Competency.create({
      name: 'Container Security',
      category: 'Cloud',
      targetLevel: 3,
      createdBy: admin._id,
    });
    await TraineeCompetency.create({
      userId: trainee._id,
      competencyId: comp._id,
      currentLevel: 3,
    });

    // Another trainee -> 403
    expect(
      (
        await request(app)
          .get(`/api/v1/trainees/${trainee._id}`)
          .set('Authorization', `Bearer ${otherTraineeToken}`)
      ).status
    ).toBe(403);

    // Unrelated trainer -> 403
    const unrelatedTrainer = await User.create({
      email: 'unrelated@example.com',
      passwordHash: 'hash',
      firstName: 'Un',
      lastName: 'Related',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    expect(
      (
        await request(app)
          .get(`/api/v1/trainees/${trainee._id}`)
          .set('Authorization', `Bearer ${generateTokens(unrelatedTrainer).accessToken}`)
      ).status
    ).toBe(403);

    // Enrolled trainer sees ONLY their own course in learning, no certificates
    const trainerViewRes = await request(app)
      .get(`/api/v1/trainees/${trainee._id}`)
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(trainerViewRes.status).toBe(200);
    expect(trainerViewRes.body.data.trainee.learning).toHaveLength(1);
    expect(trainerViewRes.body.data.trainee.learning[0].courseTitle).toBe('Trainer K8s');
    expect(trainerViewRes.body.data.trainee.certificates).toBeUndefined();
    expect(trainerViewRes.body.data.trainee.badges.map((b) => b.key)).toEqual(
      expect.arrayContaining(['day_streak', 'gap_closed', 'course_finisher', 'certified'])
    );

    // Owner sees all enrolled courses + certificates
    const ownerViewRes = await request(app)
      .get(`/api/v1/trainees/${trainee._id}`)
      .set('Authorization', `Bearer ${traineeToken}`);
    expect(ownerViewRes.status).toBe(200);
    expect(ownerViewRes.body.data.trainee.learning).toHaveLength(2);
    expect(ownerViewRes.body.data.trainee.certificates).toHaveLength(1);

    // Toggle shareProgress = false -> trainer no longer sees learning/competencySkills
    await User.findByIdAndUpdate(trainee._id, { shareProgress: false });
    const hiddenRes = await request(app)
      .get(`/api/v1/trainees/${trainee._id}`)
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(hiddenRes.status).toBe(200);
    expect(hiddenRes.body.data.trainee.shareProgress).toBe(false);
    expect(hiddenRes.body.data.trainee.learning).toEqual([]);
    expect(hiddenRes.body.data.trainee.competencySkills).toBeNull();

    // Admin can still view
    const adminRes = await request(app)
      .get(`/api/v1/trainees/${trainee._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
  });
});
