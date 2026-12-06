import { z } from 'zod';
import { isSafeHttpsUrl, parseYouTubeUrl, isGoogleMeetUrl } from '../utils/url.js';

export const LIVESTREAM_STATUS = {
  SCHEDULED: 'scheduled',
  LIVE: 'live',
  ENDED: 'ended',
};

export const recordedLectureSchema = z
  .object({
    title: z
      .string()
      .min(2, 'Lecture title must be at least 2 characters')
      .max(200, 'Lecture title must be at most 200 characters')
      .trim(),
    videoUrl: z
      .string()
      .max(1000)
      .trim()
      .refine(isSafeHttpsUrl, 'Lecture URL must be a valid https:// URL'),
    durationSeconds: z.coerce.number().int().min(0).max(86400).optional(),
    description: z.string().max(1000).trim().optional().nullable(),
  })
  .strict();

export const livestreamSessionSchema = z
  .object({
    title: z
      .string()
      .min(3, 'Livestream title must be at least 3 characters')
      .max(200, 'Livestream title must be at most 200 characters')
      .trim(),
    youtubeUrl: z
      .string()
      .max(1000)
      .trim()
      .refine((v) => parseYouTubeUrl(v) !== null, 'Must be a valid https:// YouTube URL')
      .optional()
      .nullable(),
    meetUrl: z
      .string()
      .max(1000)
      .trim()
      .refine(isGoogleMeetUrl, 'Must be a valid https://meet.google.com/... URL')
      .optional()
      .nullable(),
    status: z
      .enum(Object.values(LIVESTREAM_STATUS))
      .default(LIVESTREAM_STATUS.SCHEDULED),
    scheduledAt: z.string().max(100).trim().optional().nullable(),
  })
  .strict()
  .refine((data) => Boolean(data.youtubeUrl || data.meetUrl), {
    message: 'Provide at least a YouTube livestream URL or a Google Meet URL',
    path: ['youtubeUrl'],
  });

export const lectureCommentSchema = z
  .object({
    body: z
      .string()
      .trim()
      .min(1, 'Comment cannot be empty')
      .max(1000, 'Comment must be at most 1000 characters'),
  })
  .strict();

export const liveChatMessageSchema = z
  .object({
    body: z
      .string()
      .trim()
      .min(1, 'Message cannot be empty')
      .max(500, 'Message must be at most 500 characters'),
  })
  .strict();
