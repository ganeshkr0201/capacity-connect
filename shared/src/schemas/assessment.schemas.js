import { z } from 'zod';
import {
  ASSESSMENT_STATUS,
  COMPETENCY_LEVEL,
  QUESTION_SOURCE,
} from '../constants/status.js';

export const questionSchema = z
  .object({
    prompt: z
      .string()
      .min(5, 'Question prompt must be at least 5 characters')
      .max(1000)
      .trim(),
    options: z
      .array(z.string().min(1, 'Option cannot be empty').max(500).trim())
      .min(2, 'At least 2 options are required')
      .max(6, 'At most 6 options allowed'),
    correctOptionIndex: z.coerce.number().int().min(0).max(5),
    competencyTag: z.string().max(100).trim().optional(),
    level: z
      .coerce
      .number()
      .int()
      .min(COMPETENCY_LEVEL.FOUNDATIONAL)
      .max(COMPETENCY_LEVEL.EXPERT)
      .optional(),
    weight: z.coerce.number().min(1).max(10).optional(),
    source: z.enum(Object.values(QUESTION_SOURCE)).optional(),
  })
  .strict()
  .refine((q) => q.correctOptionIndex < q.options.length, {
    message: 'correctOptionIndex must reference a valid option',
    path: ['correctOptionIndex'],
  });

export const createAssessmentSchema = z
  .object({
    title: z
      .string()
      .min(3, 'Assessment title must be at least 3 characters')
      .max(200)
      .trim(),
    description: z.string().max(2000).trim().optional().nullable(),
    passingScore: z.coerce
      .number()
      .min(80, 'Minimum passing score is 80%')
      .max(100, 'Passing score cannot exceed 100%')
      .default(80),
    status: z.enum(Object.values(ASSESSMENT_STATUS)).optional(),
    questions: z
      .array(questionSchema)
      .min(1, 'At least 1 question is required')
      .max(100),
  })
  .strict();

export const submitAssessmentSchema = z
  .object({
    answers: z
      .array(
        z
          .object({
            questionId: z.string().min(1, 'questionId is required'),
            selectedOptionIndex: z.coerce.number().int().min(0).max(5),
          })
          .strict()
      )
      .min(1, 'At least one answer is required'),
  })
  .strict();
