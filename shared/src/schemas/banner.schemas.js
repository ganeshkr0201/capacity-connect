import { z } from 'zod';

export function sanitizeBannerLinkUrl(value) {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;

  // Allow safe internal relative paths starting with a single /
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) {
      throw new Error('Protocol-relative URLs are not allowed');
    }
    return trimmed;
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Link URL must be a valid https:// URL or relative path starting with /');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Only https:// URLs or internal / paths are allowed');
  }

  return parsed.toString();
}

const optionalLinkSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val, ctx) => {
    try {
      return sanitizeBannerLinkUrl(val);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err.message,
      });
      return z.NEVER;
    }
  });

const optionalBooleanSchema = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .transform((val) => (typeof val === 'boolean' ? val : val === 'true'));

export const bannerMetadataSchema = z.object({
  title: z.string().trim().max(120, 'Title must be 120 characters or fewer').optional().default(''),
  altText: z
    .string()
    .trim()
    .max(180, 'Alt text must be 180 characters or fewer')
    .optional()
    .default(''),
  linkUrl: optionalLinkSchema.optional().default(null),
  order: z.coerce.number().int().min(0).max(9999).optional().default(0),
  isActive: optionalBooleanSchema.optional().default(true),
});

export const updateBannerSchema = z.object({
  title: z.string().trim().max(120, 'Title must be 120 characters or fewer').optional(),
  altText: z.string().trim().max(180, 'Alt text must be 180 characters or fewer').optional(),
  linkUrl: optionalLinkSchema.optional(),
  order: z.coerce.number().int().min(0).max(9999).optional(),
  isActive: optionalBooleanSchema.optional(),
});
