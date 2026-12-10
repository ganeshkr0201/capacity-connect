import { describe, it, expect } from 'vitest';
import { bannerMetadataSchema, sanitizeBannerLinkUrl } from '../banner.schemas.js';

describe('banner.schemas', () => {
  it('accepts safe https URLs and internal relative paths', () => {
    expect(sanitizeBannerLinkUrl('/trainee/explore')).toBe('/trainee/explore');
    expect(sanitizeBannerLinkUrl('https://capacityconnect.in/courses')).toBe(
      'https://capacityconnect.in/courses'
    );
    expect(sanitizeBannerLinkUrl('')).toBeNull();
    expect(sanitizeBannerLinkUrl(null)).toBeNull();
  });

  it('rejects unsafe javascript:, data:, http:, and protocol-relative // links', () => {
    expect(() => sanitizeBannerLinkUrl('javascript:alert(1)')).toThrow();
    expect(() => sanitizeBannerLinkUrl('data:text/html,<script>alert(1)</script>')).toThrow();
    expect(() => sanitizeBannerLinkUrl('http://insecure.example.com')).toThrow();
    expect(() => sanitizeBannerLinkUrl('//evil.example.com')).toThrow();
  });

  it('validates banner metadata cleanly', () => {
    const parsed = bannerMetadataSchema.parse({
      title: '  New Cloud Track  ',
      altText: 'Cloud track banner',
      linkUrl: '/online-courses',
      order: '2',
      isActive: 'true',
    });

    expect(parsed).toEqual({
      title: 'New Cloud Track',
      altText: 'Cloud track banner',
      linkUrl: '/online-courses',
      order: 2,
      isActive: true,
    });
  });
});
