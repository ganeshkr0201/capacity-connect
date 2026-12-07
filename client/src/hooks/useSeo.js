import { useEffect } from 'react';
import { SEO_CONFIG, buildAbsoluteUrl } from '@/config/seo.js';
import { SITE } from '@/config/site.js';

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  const existing = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    if (existing) existing.remove();
    return;
  }
  if (existing) {
    existing.setAttribute('href', href);
  } else {
    const link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    link.setAttribute('href', href);
    document.head.appendChild(link);
  }
}

/**
 * Updates per-route document title, meta description, robots directive,
 * canonical URL, Open Graph, and Twitter card metadata.
 */
export function useSeo({
  title = '',
  description = SEO_CONFIG.defaultDescription,
  canonicalPath,
  robots = 'index, follow',
  ogType = 'website',
  imagePath = SEO_CONFIG.defaultImagePath,
} = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE.name}` : SITE.name;
    document.title = fullTitle;

    if (description) {
      upsertMeta('name', 'description', description);
    }
    if (robots) {
      upsertMeta('name', 'robots', robots);
    }

    const canonicalUrl = canonicalPath ? buildAbsoluteUrl(canonicalPath) : '';
    upsertCanonical(canonicalUrl);

    const imageUrl = buildAbsoluteUrl(imagePath);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', SITE.name);
    if (canonicalUrl) {
      upsertMeta('property', 'og:url', canonicalUrl);
    }
    if (imageUrl) {
      upsertMeta('property', 'og:image', imageUrl);
    }

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);
    if (imageUrl) {
      upsertMeta('name', 'twitter:image', imageUrl);
    }
  }, [title, description, canonicalPath, robots, ogType, imagePath]);
}
