import { describe, it, expect } from 'vitest';
import {
  updateProfileSchema,
  experienceEntrySchema,
  educationEntrySchema,
  officeHoursSchema,
  reportReviewSchema,
} from '../user.schemas.js';

describe('Profile Zod schemas', () => {
  it('validates headline, bio, skills, languages, socialLinks, and privacy flags', () => {
    const parsed = updateProfileSchema.parse({
      headline: 'Cloud and DevOps trainer',
      bio: 'Line 1\nLine 2',
      languages: [
        { name: 'English', level: 'Fluent' },
        { name: 'Hindi', level: 'Native' },
      ],
      skills: ['Kubernetes', 'Terraform', 'Docker'],
      socialLinks: {
        linkedin: 'https://www.linkedin.com/in/asha-rao',
        github: 'https://github.com/asharao',
        x: 'https://x.com/asharao',
        website: 'https://asharao.dev',
      },
      showEmail: true,
      shareProgress: false,
    });

    expect(parsed.headline).toBe('Cloud and DevOps trainer');
    expect(parsed.languages).toHaveLength(2);
    expect(parsed.showEmail).toBe(true);
    expect(parsed.shareProgress).toBe(false);
  });

  it('rejects role, status, and email mutations', () => {
    expect(() => updateProfileSchema.parse({ role: 'admin' })).toThrow();
    expect(() => updateProfileSchema.parse({ status: 'active' })).toThrow();
    expect(() => updateProfileSchema.parse({ email: 'new@example.com' })).toThrow();
  });

  it('rejects headline > 90 chars, bio > 2000 chars, and > 15 skills', () => {
    expect(() => updateProfileSchema.parse({ headline: 'a'.repeat(91) })).toThrow();
    expect(() => updateProfileSchema.parse({ bio: 'a'.repeat(2001) })).toThrow();
    expect(() =>
      updateProfileSchema.parse({
        skills: Array.from({ length: 16 }, (_, i) => `Skill ${i + 1}`),
      })
    ).toThrow();
  });

  it('enforces https-only and host-matching on socialLinks', () => {
    expect(() =>
      updateProfileSchema.parse({
        socialLinks: { linkedin: 'http://linkedin.com/in/test' },
      })
    ).toThrow();

    expect(() =>
      updateProfileSchema.parse({
        socialLinks: { linkedin: 'https://evil.com/in/test' },
      })
    ).toThrow();

    expect(() =>
      updateProfileSchema.parse({
        socialLinks: { github: 'https://gitlab.com/user' },
      })
    ).toThrow();

    expect(() =>
      updateProfileSchema.parse({
        socialLinks: { x: 'https://instagram.com/user' },
      })
    ).toThrow();

    expect(() =>
      updateProfileSchema.parse({
        socialLinks: { website: 'javascript:alert(1)' },
      })
    ).toThrow();
  });

  it('validates experience and education date ranges', () => {
    const validExp = experienceEntrySchema.parse({
      title: 'Senior Engineer',
      organization: 'Acme Corp',
      employmentType: 'Full time',
      location: 'Bengaluru',
      startMonth: 3,
      startYear: 2021,
      current: true,
    });
    expect(validExp.title).toBe('Senior Engineer');

    expect(() =>
      experienceEntrySchema.parse({
        title: 'Engineer',
        organization: 'Acme',
        employmentType: 'Full time',
        startMonth: 6,
        startYear: 2022,
        endMonth: 1,
        endYear: 2021,
        current: false,
      })
    ).toThrow();

    const validEdu = educationEntrySchema.parse({
      degree: 'B.Tech',
      institution: 'NIT',
      fieldOfStudy: 'Computer Science',
      startYear: 2016,
      endYear: 2020,
    });
    expect(validEdu.degree).toBe('B.Tech');

    expect(() =>
      educationEntrySchema.parse({
        degree: 'B.Tech',
        institution: 'NIT',
        startYear: 2022,
        endYear: 2020,
      })
    ).toThrow();
  });

  it('validates officeHours and reportReviewSchema', () => {
    const oh = officeHoursSchema.parse({
      timezone: 'IST',
      note: 'Book via Q&A',
      slots: [{ day: 'Mon', startTime: '18:00', endTime: '19:30' }],
    });
    expect(oh.slots).toHaveLength(1);

    expect(() =>
      officeHoursSchema.parse({
        timezone: 'IST',
        slots: [{ day: 'Mon', startTime: '6pm', endTime: '7pm' }],
      })
    ).toThrow();

    expect(reportReviewSchema.parse({ reason: 'Contains spam links' }).reason).toBe(
      'Contains spam links'
    );
    expect(() => reportReviewSchema.parse({ reason: 'bad' })).toThrow();
  });
});
