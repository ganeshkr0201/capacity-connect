import { SITE } from './site.js';

export function isValidProductionOrigin(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed.startsWith('https://')) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('localhost') ||
    lower.includes('127.0.0.1') ||
    lower.includes('your_production_domain') ||
    lower.includes('example.com')
  ) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

const rawSiteUrl = import.meta.env.VITE_SITE_URL || '';
export const SEO_CONFIG = {
  siteOrigin: isValidProductionOrigin(rawSiteUrl)
    ? rawSiteUrl.trim().replace(/\/+$/, '')
    : '',
  siteName: SITE.name,
  defaultDescription: SITE.tagline,
  defaultImagePath: '/brand/new-capacity-connect-logo.png',
  defaultLocale: 'en_IN',
  googleSiteVerification: import.meta.env.VITE_GOOGLE_SITE_VERIFICATION || '',
};

export function buildAbsoluteUrl(pathname = '/') {
  if (!SEO_CONFIG.siteOrigin) return '';
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${SEO_CONFIG.siteOrigin}${cleanPath}`;
}
