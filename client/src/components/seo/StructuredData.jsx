import { useEffect } from 'react';
import { SEO_CONFIG, buildAbsoluteUrl } from '@/config/seo.js';
import { SITE } from '@/config/site.js';

export function StructuredData() {
  useEffect(() => {
    const origin = SEO_CONFIG.siteOrigin;
    const logoUrl = buildAbsoluteUrl(SEO_CONFIG.defaultImagePath);

    const graph = [
      {
        '@type': 'Organization',
        ...(origin ? { '@id': `${origin}/#organization`, url: `${origin}/` } : {}),
        name: SITE.name,
        description: SITE.tagline,
        ...(logoUrl ? { logo: logoUrl } : {}),
        ...(SITE.supportEmail
          ? {
              contactPoint: {
                '@type': 'ContactPoint',
                contactType: 'customer support',
                email: SITE.supportEmail,
              },
            }
          : {}),
      },
      {
        '@type': 'WebSite',
        ...(origin
          ? {
              '@id': `${origin}/#website`,
              url: `${origin}/`,
              publisher: { '@id': `${origin}/#organization` },
            }
          : {}),
        name: SITE.name,
        description:
          'Competency-based capacity building portal that maps team skills, identifies gaps, and recommends targeted courses.',
        inLanguage: 'en',
      },
    ];

    const payload = {
      '@context': 'https://schema.org',
      '@graph': graph,
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'capacity-connect-jsonld';
    script.text = JSON.stringify(payload).replace(/</g, '\\u003c');

    const existing = document.getElementById('capacity-connect-jsonld');
    if (existing) existing.remove();
    document.head.appendChild(script);

    return () => {
      script.remove();
    };
  }, []);

  return null;
}
