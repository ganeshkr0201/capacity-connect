import { z } from 'zod';

export const LANGUAGE_LEVELS = ['Native', 'Fluent', 'Intermediate', 'Basic'];
export const EMPLOYMENT_TYPES = [
  'Full time',
  'Part time',
  'Contract',
  'Internship',
  'Freelance',
];
export const OFFICE_HOUR_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function httpsUrlSchema(allowedHosts, label) {
  return z
    .string()
    .trim()
    .max(500, `${label} URL must be at most 500 characters`)
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          if (parsed.protocol !== 'https:') return false;
          if (!allowedHosts || allowedHosts.length === 0) return true;
          const host = parsed.hostname.toLowerCase();
          return allowedHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
        } catch {
          return false;
        }
      },
      {
        message: allowedHosts?.length
          ? `${label} must be an https:// URL on ${allowedHosts.join(' or ')}`
          : `${label} must be a valid https:// URL`,
      }
    )
    .transform((val) => (val === '' ? null : val))
    .optional()
    .nullable();
}

export const languageEntrySchema = z
  .object({
    name: z.string().trim().min(1, 'Language name is required').max(50),
    level: z.enum(LANGUAGE_LEVELS),
  })
  .strict();

export const socialLinksSchema = z
  .object({
    linkedin: httpsUrlSchema(['linkedin.com'], 'LinkedIn'),
    github: httpsUrlSchema(['github.com'], 'GitHub'),
    x: httpsUrlSchema(['x.com', 'twitter.com'], 'X'),
    website: httpsUrlSchema(null, 'Website'),
  })
  .strict();

const currentYear = new Date().getFullYear();

const experienceBaseSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(120),
    organization: z.string().trim().min(1, 'Organization is required').max(120),
    employmentType: z.enum(EMPLOYMENT_TYPES),
    location: z.string().trim().max(120).optional().nullable(),
    startMonth: z.number().int().min(1).max(12),
    startYear: z.number().int().min(1950).max(currentYear + 1),
    endMonth: z.number().int().min(1).max(12).optional().nullable(),
    endYear: z.number().int().min(1950).max(currentYear + 1).optional().nullable(),
    current: z.boolean().optional().default(false),
    description: z.string().trim().max(1000).optional().nullable(),
  })
  .strict();

function validateExperienceDates(data, ctx) {
  if (!data.current && data.endYear != null && data.startYear != null) {
    if (data.endYear < data.startYear) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endYear'],
        message: 'End year cannot be earlier than start year',
      });
    } else if (
      data.endYear === data.startYear &&
      data.endMonth != null &&
      data.startMonth != null &&
      data.endMonth < data.startMonth
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endMonth'],
        message: 'End month cannot be earlier than start month',
      });
    }
  }
}

export const experienceEntrySchema = experienceBaseSchema.superRefine(validateExperienceDates);

export const updateExperienceEntrySchema = experienceBaseSchema
  .partial()
  .strict()
  .superRefine(validateExperienceDates);

const educationBaseSchema = z
  .object({
    degree: z.string().trim().min(1, 'Degree is required').max(120),
    institution: z.string().trim().min(1, 'Institution is required').max(150),
    fieldOfStudy: z.string().trim().max(120).optional().nullable(),
    startYear: z.number().int().min(1950).max(currentYear + 1),
    endYear: z.number().int().min(1950).max(currentYear + 6).optional().nullable(),
  })
  .strict();

function validateEducationDates(data, ctx) {
  if (data.endYear != null && data.startYear != null && data.endYear < data.startYear) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['endYear'],
      message: 'End year cannot be earlier than start year',
    });
  }
}

export const educationEntrySchema = educationBaseSchema.superRefine(validateEducationDates);

export const updateEducationEntrySchema = educationBaseSchema
  .partial()
  .strict()
  .superRefine(validateEducationDates);

export const reorderEntriesSchema = z
  .object({
    orderedIds: z.array(z.string().trim().min(1)).min(1).max(20),
  })
  .strict();

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const officeHourSlotSchema = z
  .object({
    day: z.enum(OFFICE_HOUR_DAYS),
    startTime: z.string().regex(timeRegex, 'Use HH:MM 24-hour format'),
    endTime: z.string().regex(timeRegex, 'Use HH:MM 24-hour format'),
  })
  .strict();

export const officeHoursSchema = z
  .object({
    timezone: z.string().trim().min(1).max(60).default('IST'),
    note: z.string().trim().max(300).optional().nullable(),
    slots: z.array(officeHourSlotSchema).max(14).default([]),
  })
  .strict();

export const reportReviewSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(5, 'Please provide a reason (at least 5 characters)')
      .max(500),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    firstName: z.string().min(1, 'First name is required').max(100).trim().optional(),
    lastName: z.string().min(1, 'Last name is required').max(100).trim().optional(),
    phone: z
      .string()
      .max(20)
      .regex(/^\+?[0-9\s\-()]+$/, 'Invalid phone number format')
      .optional()
      .nullable(),
    headline: z
      .string()
      .trim()
      .max(90, 'Headline must be at most 90 characters')
      .optional()
      .nullable(),
    bio: z.string().max(2000, 'Bio must be at most 2000 characters').optional().nullable(),
    about: z.string().max(2000, 'About must be at most 2000 characters').optional().nullable(),
    organization: z.string().trim().max(200).optional().nullable(),
    designation: z.string().trim().max(200).optional().nullable(),
    languages: z.array(languageEntrySchema).max(10).optional(),
    skills: z.array(z.string().trim().min(1).max(100)).max(15, 'At most 15 skills allowed').optional(),
    interests: z.array(z.string().max(100)).max(50).optional(),
    socialLinks: socialLinksSchema.optional(),
    officeHours: officeHoursSchema.optional().nullable(),
    showEmail: z.boolean().optional(),
    shareProgress: z.boolean().optional(),
  })
  .strict();
