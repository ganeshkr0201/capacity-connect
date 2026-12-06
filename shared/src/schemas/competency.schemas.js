import { z } from 'zod';
import { COMPETENCY_LEVEL } from '../constants/status.js';

export const createCompetencySchema = z
  .object({
    name: z
      .string()
      .min(2, 'Competency name must be at least 2 characters')
      .max(120, 'Competency name must be at most 120 characters')
      .trim(),
    category: z.string().min(1, 'Category is required').max(100).trim(),
    description: z.string().max(1000).trim().optional().nullable(),
    targetLevel: z
      .coerce
      .number()
      .int()
      .min(COMPETENCY_LEVEL.FOUNDATIONAL)
      .max(COMPETENCY_LEVEL.EXPERT)
      .default(COMPETENCY_LEVEL.ADVANCED),
  })
  .strict();

export const updateTraineeCompetencySchema = z
  .object({
    currentLevel: z
      .coerce
      .number()
      .int()
      .min(COMPETENCY_LEVEL.FOUNDATIONAL)
      .max(COMPETENCY_LEVEL.EXPERT),
  })
  .strict();
