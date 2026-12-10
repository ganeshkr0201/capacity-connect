import { z } from 'zod';
import { COURSE_STATUS, DIFFICULTY } from '../constants/status.js';

export const lessonInputSchema = z
  .object({
    id: z.string().max(120).optional(),
    title: z.string().min(2, 'Lesson title must be at least 2 characters').max(200).trim(),
    type: z.enum(['video', 'assignment']).optional(),
    videoFileName: z.string().min(1).max(255).trim().optional(),
    videoUrl: z.string().max(1000).trim().optional().nullable(),
    durationSeconds: z.coerce.number().int().min(0).max(86400).optional(),
    maxPoints: z.coerce.number().int().min(1).max(1000).optional(),
    maxAttempts: z.coerce.number().int().min(1).max(20).optional(),
    dueDate: z.string().max(100).trim().optional().nullable(),
    instructions: z.string().max(5000).trim().optional().nullable(),
    attachments: z
      .array(
        z.object({
          id: z.string().max(120).optional(),
          title: z.string().min(1).max(200).trim(),
          url: z.string().min(1).max(1000).trim(),
        })
      )
      .max(20)
      .optional(),
  })
  .strict();

export const createCourseSchema = z
  .object({
    title: z
      .string()
      .min(3, 'Title must be at least 3 characters')
      .max(200, 'Title must be at most 200 characters')
      .trim(),
    description: z
      .string()
      .min(10, 'Description must be at least 10 characters')
      .max(5000, 'Description must be at most 5000 characters')
      .trim(),
    category: z.string().min(1, 'Category is required').max(100).trim(),
    difficulty: z
      .enum([DIFFICULTY.BEGINNER, DIFFICULTY.INTERMEDIATE, DIFFICULTY.ADVANCED])
      .default(DIFFICULTY.BEGINNER),
    duration: z.coerce.number().int().min(1, 'Duration must be at least 1 hour').max(1000).optional(),
    thumbnailUrl: z.string().max(1000).trim().optional().nullable(),
    aboutPoints: z.array(z.union([z.string().max(500), z.record(z.unknown())])).max(30).optional(),
    phases: z.array(z.record(z.unknown())).max(30).optional(),
    skills: z.array(z.string()).max(20).optional(),
    prerequisites: z.string().max(2000).optional().nullable(),
    status: z.enum([COURSE_STATUS.DRAFT, COURSE_STATUS.PUBLISHED]).optional(),
    lessons: z.array(lessonInputSchema).max(100).optional(),
  })
  .strict();

export const updateCourseSchema = createCourseSchema
  .partial()
  .extend({
    status: z
      .enum([COURSE_STATUS.DRAFT, COURSE_STATUS.PUBLISHED, COURSE_STATUS.ARCHIVED])
      .optional(),
  })
  .strict();

export const lessonProgressSchema = z
  .object({
    completed: z.boolean().default(true),
  })
  .strict();

export const generateCourseDescriptionSchema = z
  .object({
    title: z.string().trim().min(3, 'Course title must be at least 3 characters').max(200),
    description: z.string().trim().max(5000).optional().nullable(),
    category: z.string().trim().max(100).optional().nullable(),
    difficulty: z.string().trim().max(50).optional().nullable(),
  })
  .strict();
