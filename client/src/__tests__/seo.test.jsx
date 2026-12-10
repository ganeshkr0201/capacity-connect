import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { isValidProductionOrigin } from '@/config/seo.js';
import { StructuredData } from '@/components/seo/StructuredData.jsx';
import { useSeo } from '@/hooks/useSeo.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

function TestPublicPage() {
  useSeo({
    title: '',
    description: 'Capacity Connect maps team competencies and closes skill gaps.',
    canonicalPath: '/',
    robots: 'index, follow',
  });
  return <StructuredData />;
}

function TestPrivatePage() {
  useDocumentTitle('Sign in', 'Sign in to Capacity Connect');
  return <div>Private</div>;
}

describe('SEO configuration and metadata', () => {
  it('validates production origins and rejects localhost or placeholder hosts', () => {
    expect(isValidProductionOrigin('https://capacityconnect.in')).toBe(true);
    expect(isValidProductionOrigin('https://www.capacityconnect.in/')).toBe(true);
    expect(isValidProductionOrigin('http://capacityconnect.in')).toBe(false);
    expect(isValidProductionOrigin('https://localhost:5173')).toBe(false);
    expect(isValidProductionOrigin('https://127.0.0.1:5173')).toBe(false);
    expect(isValidProductionOrigin('https://YOUR_PRODUCTION_DOMAIN')).toBe(false);
    expect(isValidProductionOrigin('https://example.com')).toBe(false);
  });

  it('sets indexable metadata, Open Graph tags, and valid JSON-LD for public pages', () => {
    render(
      <MemoryRouter>
        <TestPublicPage />
      </MemoryRouter>
    );

    expect(document.title).toBe('Capacity Connect');
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'index, follow'
    );
    expect(document.head.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe(
      'Capacity Connect'
    );

    const ldScript = document.getElementById('capacity-connect-jsonld');
    expect(ldScript).not.toBeNull();
    const parsed = JSON.parse(ldScript.text);
    expect(parsed['@context']).toBe('https://schema.org');
    expect(parsed['@graph'].map((node) => node['@type'])).toEqual(['Organization', 'WebSite']);
  });

  it('sets noindex, nofollow on private/auth pages using useDocumentTitle', () => {
    render(
      <MemoryRouter>
        <TestPrivatePage />
      </MemoryRouter>
    );

    expect(document.title).toBe('Sign in | Capacity Connect');
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex, nofollow'
    );
  });
});
