import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Course AI Description & Lecture Thumbnail (/api/v1/courses)', () => {
  const app = getTestApp();
  let trainerToken;
  let traineeToken;

  beforeEach(async () => {
    const trainer = await User.create({
      email: 'ai.trainer@example.com',
      passwordHash: 'hash',
      firstName: 'Mira',
      lastName: 'Sen',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    const trainee = await User.create({
      email: 'ai.trainee@example.com',
      passwordHash: 'hash',
      firstName: 'Dev',
      lastName: 'Patel',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    trainerToken = generateTokens(trainer).accessToken;
    traineeToken = generateTokens(trainee).accessToken;
  });

  it('forbids trainees from generating course descriptions and generates structured overview for trainers', async () => {
    const forbiddenRes = await request(app)
      .post('/api/v1/courses/generate-description')
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({ title: 'Cloud Native Security' });
    expect(forbiddenRes.status).toBe(403);

    const res = await request(app)
      .post('/api/v1/courses/generate-description')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Applied AI & LLM Integration',
        description: 'Hands-on training covering RAG, agents, and evaluation.',
        category: 'Artificial Intelligence',
        difficulty: 'intermediate',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.generatedDescription).toContain('Applied AI & LLM Integration');
    expect(res.body.data.generatedDescription.length).toBeGreaterThan(60);
    expect(Array.isArray(res.body.data.aboutPoints)).toBe(true);
    expect(res.body.data.aboutPoints.length).toBeGreaterThanOrEqual(3);
  });

  it('creates a course with 4 modules and updates it to add a 5th module while preserving existing ones', async () => {
    const initialModules = Array.from({ length: 4 }, (_, i) => ({
      id: `mod-${i + 1}`,
      title: `Module 0${i + 1}`,
      subtitle: 'Recordings, Assignments',
      lectures: [
        {
          id: `lec-${i + 1}`,
          title: `Lecture ${i + 1}`,
          type: 'video',
          videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
          durationSeconds: 300,
        },
      ],
    }));

    const createRes = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Multi-Module Cloud Engineering',
        description: 'Comprehensive multi-module course.',
        category: 'Cloud',
        phases: [{ id: 'ph-1', title: 'Core Curriculum', modules: initialModules }],
      });

    expect(createRes.status).toBe(201);
    const created = createRes.body.data.course;
    expect(created.phases[0].modules).toHaveLength(4);
    expect(created.thumbnailUrl).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg');

    const updatedModules = [
      ...created.phases[0].modules,
      {
        id: 'mod-5',
        title: 'Module 05',
        subtitle: 'Capstone',
        lectures: [{ id: 'lec-5', title: 'Final Review', type: 'video', durationSeconds: 600 }],
      },
    ];

    const patchRes = await request(app)
      .patch(`/api/v1/courses/${created.id}`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        phases: [{ id: 'ph-1', title: 'Core Curriculum', modules: updatedModules }],
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.course.phases[0].modules).toHaveLength(5);
    expect(patchRes.body.data.course.phases[0].modules[0].title).toBe('Module 01');
    expect(patchRes.body.data.course.phases[0].modules[4].title).toBe('Module 05');
  });
});
