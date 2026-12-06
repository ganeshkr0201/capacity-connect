import { z } from 'zod';
import { RESOURCE_TYPE } from '../constants/status.js';

export const createResourceSchema = z
  .object({
    title: z
      .string()
      .min(2, 'Resource title must be at least 2 characters')
      .max(200, 'Resource title must be at most 200 characters')
      .trim(),
    type: z.enum(Object.values(RESOURCE_TYPE)),
    url: z.string().url('Must be a valid URL').max(2000).optional().nullable(),
    lessonId: z.string().max(100).optional().nullable(),
  })
  .strict();

export const updateResourceSchema = createResourceSchema.partial().strict();
