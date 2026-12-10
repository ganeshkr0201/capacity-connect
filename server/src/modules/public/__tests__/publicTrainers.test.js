import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { ROLES, USER_STATUS, COURSE_STATUS } from '@capacity-connect/shared';
import { getTestApp } from '../../../__tests__/helpers.js';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Public Read-Only Trainer Directory & Profile APIs', () => {
  const app = getTestApp();

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Course.deleteMany({})]);
  });

  it('GET /api/v1/public/trainers returns only active trainers with strictly whitelisted public fields', async () => {
    const activeTrainer = await User.create({
      firstName: 'Kavita',
      lastName: 'Nair',
      email: 'kavita-secret@example.com',
      passwordHash: 'super-secret-hash',
      phone: '9999999999',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
      headline: 'Principal Cloud Architect',
      bio: '10+ years building distributed cloud platforms.',
      photoUrl: 'https://cdn.example.com/kavita.jpg',
      skills: ['Kubernetes', 'Terraform'],
      socialLinks: {
        linkedin: 'https://linkedin.com/in/kavita',
        github: 'https://github.com/kavita',
      },
      showEmail: true,
    });

    await Course.create({
      title: 'Kubernetes in Production',
      slug: 'kubernetes-in-production',
      description: 'Deploy resilient clusters.',
      category: 'Cloud Engineering',
      trainerId: activeTrainer._id,
      status: COURSE_STATUS.PUBLISHED,
    });

    // Draft course must not count in publishedCoursesCount
    await Course.create({
      title: 'Draft Course',
      slug: 'draft-course-hidden',
      description: 'Draft',
      category: 'Cloud Engineering',
      trainerId: activeTrainer._id,
      status: COURSE_STATUS.DRAFT,
    });

    // Pending trainer, trainee, and admin must NEVER appear
    await User.create({
      firstName: 'Pending',
      lastName: 'Trainer',
      email: 'pending@example.com',
      passwordHash: 'hash',
      role: ROLES.TRAINER,
      status: USER_STATUS.PENDING,
    });
    await User.create({
      firstName: 'Asha',
      lastName: 'Trainee',
      email: 'asha@example.com',
      passwordHash: 'hash',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    const res = await request(app).get('/api/v1/public/trainers').expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.trainers).toHaveLength(1);

    const t = res.body.data.trainers[0];
    expect(t.id).toBe(String(activeTrainer._id));
    expect(t.name).toBe('Kavita Nair');
    expect(t.firstName).toBe('Kavita');
    expect(t.lastName).toBe('Nair');
    expect(t.avatarUrl).toBe('https://cdn.example.com/kavita.jpg');
    expect(t.profilePicture).toBe('https://cdn.example.com/kavita.jpg');
    expect(t.headline).toBe('Principal Cloud Architect');
    expect(t.bio).toBe('10+ years building distributed cloud platforms.');
    expect(t.skills).toEqual(['Kubernetes', 'Terraform']);
    expect(t.socialLinks.linkedin).toBe('https://linkedin.com/in/kavita');
    expect(t.publishedCoursesCount).toBe(1);

    // Sensitive fields stripped
    expect(t.email).toBeUndefined();
    expect(t.passwordHash).toBeUndefined();
    expect(t.phone).toBeUndefined();
    expect(t.status).toBeUndefined();
    expect(t.authProviders).toBeUndefined();
  });

  it('GET /api/v1/public/trainers/:trainerId returns read-only public trainer profile and published courses, and 404 for invalid/non-trainer IDs', async () => {
    const trainer = await User.create({
      firstName: 'Rohan',
      lastName: 'Mehta',
      email: 'rohan-private@example.com',
      passwordHash: 'secret-hash',
      phone: '8888888888',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
      headline: 'Full-Stack Mentor',
      bio: 'Teaching Node.js and React.',
      photoUrl: 'https://cdn.example.com/rohan.jpg',
      skills: ['Node.js', 'React'],
      socialLinks: { github: 'https://github.com/rohan' },
      showEmail: true,
    });

    await Course.create({
      title: 'React Architecture',
      slug: 'react-architecture',
      description: 'Scalable React apps.',
      category: 'Frontend',
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
    });

    const trainee = await User.create({
      firstName: 'Dev',
      lastName: 'Student',
      email: 'dev@example.com',
      passwordHash: 'hash',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    const res = await request(app)
      .get(`/api/v1/public/trainers/${trainer._id}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    const profile = res.body.data.trainer;
    expect(profile.id).toBe(String(trainer._id));
    expect(profile.name).toBe('Rohan Mehta');
    expect(profile.avatarUrl).toBe('https://cdn.example.com/rohan.jpg');
    expect(profile.headline).toBe('Full-Stack Mentor');
    expect(profile.bio).toBe('Teaching Node.js and React.');
    expect(profile.skills).toEqual(['Node.js', 'React']);
    expect(profile.publishedCoursesCount).toBe(1);
    expect(profile.courses).toHaveLength(1);
    expect(profile.courses[0].title).toBe('React Architecture');

    // Sensitive fields never leaked
    expect(profile.email).toBeUndefined();
    expect(profile.passwordHash).toBeUndefined();
    expect(profile.phone).toBeUndefined();
    expect(profile.status).toBeUndefined();

    // Non-trainer / non-existent / malformed IDs return 404
    await request(app).get(`/api/v1/public/trainers/${trainee._id}`).expect(404);
    await request(app)
      .get(`/api/v1/public/trainers/${new mongoose.Types.ObjectId()}`)
      .expect(404);
    await request(app).get('/api/v1/public/trainers/not-an-objectid').expect(404);
  });

  it('keeps /api/v1/trainer/* endpoints strictly protected (401 unauthenticated, 403 for trainee)', async () => {
    const trainee = await User.create({
      firstName: 'Asha',
      lastName: 'Rao',
      email: 'asha-guard@example.com',
      passwordHash: 'hash',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    const { accessToken: traineeToken } = generateTokens(trainee);

    await request(app).get('/api/v1/trainer/courses').expect(401);
    await request(app)
      .get('/api/v1/trainer/courses')
      .set('Authorization', `Bearer ${traineeToken}`)
      .expect(403);
    await request(app)
      .post('/api/v1/trainer/courses')
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ title: 'Unauthorized' })
      .expect(403);
  });
});
