import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(__dirname, '..');
const publicDir = path.join(clientDir, 'public');

function isValidProductionOrigin(url) {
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

function readEnvFileVar(filePath, key) {
  if (!fs.existsSync(filePath)) return '';
  const raw = fs.readFileSync(filePath, 'utf8');
  const match = raw.match(new RegExp(`^${key}=(.+)$`, 'm'));
  return match ? match[1].trim().replace(/^["']|["']$/g, '') : '';
}

const rawOrigin =
  process.env.VITE_SITE_URL || readEnvFileVar(path.join(clientDir, '.env'), 'VITE_SITE_URL');
const siteOrigin = isValidProductionOrigin(rawOrigin)
  ? rawOrigin.trim().replace(/\/+$/, '')
  : '';

const PUBLIC_ROUTES = ['/'];

const robotsLines = [
  'User-agent: *',
  'Allow: /',
  'Disallow: /api/',
  'Disallow: /app/',
  'Disallow: /trainee/',
  'Disallow: /trainer/',
  'Disallow: /admin/',
  'Disallow: /manage/',
  'Disallow: /profile',
  'Disallow: /403',
  '',
];

if (siteOrigin) {
  robotsLines.push(`Sitemap: ${siteOrigin}/sitemap.xml`);
} else {
  robotsLines.push(
    '# Set VITE_SITE_URL in client/.env to your HTTPS production domain and rebuild to add Sitemap URL.'
  );
}

fs.writeFileSync(path.join(publicDir, 'robots.txt'), `${robotsLines.join('\n')}\n`, 'utf8');

if (siteOrigin) {
  const urlEntries = PUBLIC_ROUTES.map(
    (routePath) =>
      `  <url>\n    <loc>${siteOrigin}${routePath}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`
  ).join('\n');

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`;
  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');
} else {
  // Placeholder sitemap template when production domain is not yet configured
  const placeholderXml = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Configure VITE_SITE_URL (https://your-domain) and rebuild to emit production URLs -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n`;
  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), placeholderXml, 'utf8');
}
