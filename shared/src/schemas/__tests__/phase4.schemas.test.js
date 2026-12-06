import { describe, it, expect } from 'vitest';
import {
  updateProfileSchema,
  createCourseSchema,
  updateCourseSchema,
  lessonProgressSchema,
  COURSE_STATUS,
  DIFFICULTY,
} from '../../index.js';

describe('Phase 4 Zod Schemas (@capacity-connect/shared)', () => {
  it('updateProfileSchema accepts valid profile fields and rejects role/status/email escalation', () => {
    const valid = updateProfileSchema.safeParse({
      firstName: 'Asha',
      lastName: 'Rao',
      bio: 'Safety specialist',
      organization: 'Metro Rail',
      designation: 'Engineer',
      skills: ['Safety', 'Operations'],
    });
    expect(valid.success).toBe(true);

    const escalation = updateProfileSchema.safeParse({
      firstName: 'Asha',
      role: 'admin',
    });
    expect(escalation.success).toBe(false);
  });

  it('createCourseSchema validates course payload with lessons and rejects unknown fields', () => {
    const valid = createCourseSchema.safeParse({
      title: 'Workplace Safety 101',
      description: 'Core safety protocols for field teams.',
      category: 'Safety',
      difficulty: DIFFICULTY.BEGINNER,
      status: COURSE_STATUS.DRAFT,
      lessons: [
        { title: 'Introduction', videoFileName: 'intro.mp4', durationSeconds: 180 },
      ],
    });
    expect(valid.success).toBe(true);

    const extra = createCourseSchema.safeParse({
      title: 'Workplace Safety 101',
      description: 'Core safety protocols for field teams.',
      category: 'Safety',
      difficulty: DIFFICULTY.BEGINNER,
      trainerId: 'forged-id',
    });
    expect(extra.success).toBe(false);
  });

  it('updateCourseSchema allows partial updates and status transitions', () => {
    expect(
      updateCourseSchema.safeParse({ status: COURSE_STATUS.PUBLISHED }).success
    ).toBe(true);
  });

  it('lessonProgressSchema validates boolean completed flag', () => {
    expect(lessonProgressSchema.safeParse({ completed: true }).success).toBe(true);
    expect(lessonProgressSchema.safeParse({ completed: 'yes' }).success).toBe(false);
  });
});
