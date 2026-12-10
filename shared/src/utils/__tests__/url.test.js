import { describe, it, expect } from 'vitest';
import {
  isSafeHttpsUrl,
  parseYouTubeUrl,
  isGoogleMeetUrl,
  getYouTubeThumbnailUrl,
  deriveCourseThumbnail,
} from '../url.js';

describe('URL & Thumbnail helpers', () => {
  it('validates safe https URLs', () => {
    expect(isSafeHttpsUrl('https://example.com')).toBe(true);
    expect(isSafeHttpsUrl('http://example.com')).toBe(false);
    expect(isSafeHttpsUrl('javascript:alert(1)')).toBe(false);
  });

  it('parses YouTube URLs and derives thumbnail URLs', () => {
    const parsed = parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ');
    expect(parsed?.videoId).toBe('dQw4w9WgXcQ');
    expect(getYouTubeThumbnailUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg'
    );
    expect(getYouTubeThumbnailUrl('https://example.com/video.mp4')).toBeNull();
  });

  it('validates Google Meet URLs', () => {
    expect(isGoogleMeetUrl('https://meet.google.com/abc-defg-hij')).toBe(true);
    expect(isGoogleMeetUrl('https://zoom.us/j/123')).toBe(false);
  });

  it('derives course thumbnail from explicit thumbnailUrl, module lectures, or flat lessons', () => {
    expect(
      deriveCourseThumbnail({
        thumbnailUrl: 'https://cdn.example.com/thumb.jpg',
        lessons: [{ videoUrl: 'https://youtu.be/dQw4w9WgXcQ' }],
      })
    ).toBe('https://cdn.example.com/thumb.jpg');

    expect(
      deriveCourseThumbnail({
        phases: [
          {
            modules: [
              {
                lectures: [{ title: 'Intro', videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }],
              },
            ],
          },
        ],
      })
    ).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg');

    expect(
      deriveCourseThumbnail({
        lessons: [{ title: 'L1', videoUrl: 'https://youtu.be/dQw4w9WgXcQ' }],
      })
    ).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg');

    expect(deriveCourseThumbnail({ lessons: [{ title: 'L1' }] })).toBeNull();
  });
});
