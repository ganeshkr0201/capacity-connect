import { z } from 'zod';

export const updateProfileSchema = z.object({
  firstName: z
    .string()
    .min(1, 'First name is required')
    .max(100)
    .trim()
    .optional(),
  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(100)
    .trim()
    .optional(),
  phone: z
    .string()
    .max(20)
    .regex(/^\+?[0-9\s\-()]+$/, 'Invalid phone number format')
    .optional()
    .nullable(),
  bio: z.string().max(1000, 'Bio must be at most 1000 characters').optional().nullable(),
  organization: z.string().max(200).optional().nullable(),
  designation: z.string().max(200).optional().nullable(),
  qualifications: z
    .array(
      z.object({
        degree: z.string().max(200),
        institution: z.string().max(200),
        year: z.number().int().min(1950).max(new Date().getFullYear()),
      })
    )
    .max(20)
    .optional(),
  workExperience: z
    .array(
      z.object({
        title: z.string().max(200),
        organization: z.string().max(200),
        startYear: z.number().int().min(1950),
        endYear: z.number().int().min(1950).optional().nullable(),
        current: z.boolean().optional(),
      })
    )
    .max(20)
    .optional(),
  skills: z.array(z.string().max(100)).max(50).optional(),
  interests: z.array(z.string().max(100)).max(50).optional(),
}).strict();

