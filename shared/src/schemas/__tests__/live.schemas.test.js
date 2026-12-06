import { describe, expect, it } from 'vitest';
import {
  recordedLectureSchema,
  livestreamSessionSchema,
  lectureCommentSchema,
  liveChatMessageSchema,
} from '../live.schemas.js';

describe('live.schemas', () => {
  it('validates recorded lecture items with strict https URL', () => {
    const valid = recordedLectureSchema.safeParse({
      title: 'Module 1: Safety Fundamentals',
      videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
      durationSeconds: 420,
    });
    expect(valid.success).toBe(true);

    const invalid = recordedLectureSchema.safeParse({
      title: 'Bad URL Lecture',
      videoUrl: 'javascript:alert(1)',
    });
    expect(invalid.success).toBe(false);
  });

  it('validates livestream session with YouTube URL and/or Google Meet URL', () => {
    const ytOnly = livestreamSessionSchema.safeParse({
      title: 'Live Q&A Session',
      youtubeUrl: 'https://www.youtube.com/live/dQw4w9WgXcQ',
      status: 'live',
    });
    expect(ytOnly.success).toBe(true);

    const meetOnly = livestreamSessionSchema.safeParse({
      title: 'Cohort Sync',
      meetUrl: 'https://meet.google.com/abc-defg-hij',
      status: 'scheduled',
    });
    expect(meetOnly.success).toBe(true);

    const missingBoth = livestreamSessionSchema.safeParse({
      title: 'Empty Live Session',
      status: 'live',
    });
    expect(missingBoth.success).toBe(false);

    const badMeet = livestreamSessionSchema.safeParse({
      title: 'Invalid Meet',
      meetUrl: 'https://evil.example.com/abc',
    });
    expect(badMeet.success).toBe(false);
  });

  it('validates lecture comments and live chat messages', () => {
    expect(lectureCommentSchema.safeParse({ body: 'Very clear explanation!' }).success).toBe(true);
    expect(lectureCommentSchema.safeParse({ body: '   ' }).success).toBe(false);
    expect(lectureCommentSchema.safeParse({ body: 'a'.repeat(1001) }).success).toBe(false);

    expect(liveChatMessageSchema.safeParse({ body: 'Hello everyone!' }).success).toBe(true);
    expect(liveChatMessageSchema.safeParse({ body: '' }).success).toBe(false);
    expect(liveChatMessageSchema.safeParse({ body: 'a'.repeat(501) }).success).toBe(false);
  });
});
