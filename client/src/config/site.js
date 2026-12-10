export const SITE = {
  name: import.meta.env.VITE_APP_NAME || 'Capacity Connect',
  shortName: import.meta.env.VITE_APP_SHORT_NAME || 'CC',
  tagline:
    import.meta.env.VITE_APP_TAGLINE ||
    'Digital Capacity Building & Competency-Based Learning Management Portal',
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL || '',
  adminEmail: import.meta.env.VITE_ADMIN_EMAIL || '',
  supportPhone: import.meta.env.VITE_SUPPORT_PHONE || '+91 6205106008',
  supportPhoneHref: 'tel:+916205106008',
  githubUrl: import.meta.env.VITE_GITHUB_URL || '',
  programLabel: 'Smart Education · SIH26075',
  socialLinks: {
    linkedin: import.meta.env.VITE_LINKEDIN_URL || 'https://www.linkedin.com/company/capacity-connect',
    instagram: import.meta.env.VITE_INSTAGRAM_URL || 'https://www.instagram.com/capacityconnect',
    twitter: import.meta.env.VITE_TWITTER_URL || 'https://x.com/capacityconnect',
  },
};
