import { useSeo } from '@/hooks/useSeo.js';
import { SEO_CONFIG } from '@/config/seo.js';

export function useDocumentTitle(title, description = SEO_CONFIG.defaultDescription) {
  useSeo({
    title,
    description,
    robots: 'noindex, nofollow',
  });
}
