import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || 'http://localhost:5001';
  const siteOrigin = isValidProductionOrigin(env.VITE_SITE_URL)
    ? env.VITE_SITE_URL.trim().replace(/\/+$/, '')
    : '';
  const gscToken = (env.VITE_GOOGLE_SITE_VERIFICATION || '').trim();

  const seoHtmlPlugin = {
    name: 'capacity-connect-seo-html',
    transformIndexHtml(html) {
      const tags = [];
      if (siteOrigin) {
        tags.push(`    <link rel="canonical" href="${siteOrigin}/" />`);
        tags.push(`    <meta property="og:url" content="${siteOrigin}/" />`);
        tags.push(
          `    <meta property="og:image" content="${siteOrigin}/brand/new-capacity-connect-logo.png" />`
        );
        tags.push(
          `    <meta name="twitter:image" content="${siteOrigin}/brand/new-capacity-connect-logo.png" />`
        );
      }
      if (gscToken) {
        tags.push(`    <meta name="google-site-verification" content="${gscToken}" />`);
      }
      if (tags.length === 0) return html;
      return html.replace('</head>', `${tags.join('\n')}\n  </head>`);
    },
  };

  return {
    plugins: [react(), tailwindcss(), seoHtmlPlugin],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@shared': path.resolve(__dirname, '../shared/src'),
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/socket.io': {
          target: proxyTarget,
          ws: true,
          changeOrigin: true,
        },
      },
    },
  };
});
