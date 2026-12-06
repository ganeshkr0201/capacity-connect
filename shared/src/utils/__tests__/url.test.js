import { describe, expect, it } from 'vitest';
import { isSafeHttpsUrl, parseYouTubeUrl, isGoogleMeetUrl } from '../url.js';

describe('shared URL & livestream helpers', () => {
  describe('isSafeHttpsUrl', () => {
    it('accepts valid https URLs', () => {
      expect(isSafeHttpsUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(true);
      expect(isSafeHttpsUrl('https://meet.google.com/abc-defg-hij')).toBe(true);
    });

    it('rejects http, javascript, data, malformed URLs, and raw HTML', () => {
      expect(isSafeHttpsUrl('http://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(false);
      expect(isSafeHttpsUrl('javascript:alert(1)')).toBe(false);
      expect(isSafeHttpsUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
      expect(isSafeHttpsUrl('not a url')).toBe(false);
      expect(isSafeHttpsUrl('https://example.com/<script>alert(1)</script>')).toBe(false);
      expect(isSafeHttpsUrl('')).toBe(false);
      expect(isSafeHttpsUrl(null)).toBe(false);
    });
  });

  describe('parseYouTubeUrl', () => {
    it('normalizes watch, youtu.be, live, and embed URLs into embed and watch URLs', () => {
      const id = 'dQw4w9WgXcQ';
      const expected = {
        videoId: id,
        embedUrl: `https://www.youtube.com/embed/${id}`,
        nocookieEmbedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        watchUrl: `https://www.youtube.com/watch?v=${id}`,
      };

      expect(parseYouTubeUrl(`https://www.youtube.com/watch?v=${id}`)).toEqual(expected);
      expect(parseYouTubeUrl(`https://youtu.be/${id}?si=share123`)).toEqual(expected);
      expect(parseYouTubeUrl(`https://www.youtube.com/live/${id}?feature=share`)).toEqual(expected);
      expect(parseYouTubeUrl(`https://www.youtube.com/embed/${id}`)).toEqual(expected);
      expect(parseYouTubeUrl(`https://www.youtube-nocookie.com/embed/${id}`)).toEqual(expected);
    });

    it('rejects non-YouTube URLs, http URLs, and invalid video IDs', () => {
      expect(parseYouTubeUrl('https://vimeo.com/123456789')).toBeNull();
      expect(parseYouTubeUrl('http://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
      expect(parseYouTubeUrl('https://www.youtube.com/watch?v=short')).toBeNull();
      expect(parseYouTubeUrl('javascript:alert(1)')).toBeNull();
    });
  });

  describe('isGoogleMeetUrl', () => {
    it('accepts valid https://meet.google.com/... URLs', () => {
      expect(isGoogleMeetUrl('https://meet.google.com/abc-defg-hij')).toBe(true);
    });

    it('rejects non-Meet URLs, http URLs, and bare domain without meeting code', () => {
      expect(isGoogleMeetUrl('http://meet.google.com/abc-defg-hij')).toBe(false);
      expect(isGoogleMeetUrl('https://meet.google.com/')).toBe(false);
      expect(isGoogleMeetUrl('https://zoom.us/j/123456')).toBe(false);
    });
  });
});
