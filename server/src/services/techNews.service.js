import { env } from '../config/environment.js';
import { logger } from '../config/logger.js';

const CACHE_TTL_MS = 5 * 60 * 1000;
const DEVTO_TECH_URL = 'https://dev.to/api/articles?tag=technology&per_page=15';

let cachedEntry = null;

function isEnglishArticle(item) {
  if (item?.language && !/^en(-|$)/i.test(String(item.language).trim())) {
    return false;
  }
  const title = item?.title?.trim();
  if (!title) return false;
  // Allow standard ASCII printable characters and common English typographic punctuation/currency
  return !/[^\u0020-\u007E\u2010-\u2026\u00A0\u20AC\u20B9£]/.test(title);
}

function isValidHttpsUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeItems(rawItems, defaultSource) {
  if (!Array.isArray(rawItems)) return [];
  const results = [];
  for (const item of rawItems) {
    const url = item?.url?.trim();
    const title = item?.title?.trim();
    if (!title || !isValidHttpsUrl(url) || !isEnglishArticle(item)) continue;

    const rawThumb = item?.cover_image || item?.social_image || item?.image || item?.thumbnailUrl;
    const thumbnailUrl = isValidHttpsUrl(rawThumb) ? rawThumb.trim() : null;

    results.push({
      id: String(item.id || url),
      title,
      url,
      thumbnailUrl,
      source: item?.source?.name || item?.source || defaultSource,
      publishedAt: item?.published_at || item?.publishedAt || new Date().toISOString(),
    });
  }
  return results.slice(0, 4);
}

export function clearTechNewsCache() {
  cachedEntry = null;
}

export async function getTechNews({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedEntry && now - cachedEntry.fetchedAt < CACHE_TTL_MS) {
    return { items: cachedEntry.items, cached: true, fetchedAt: cachedEntry.fetchedAtIso };
  }

  try {
    const apiKey = env.TECH_NEWS_API_KEY?.trim();
    const useGNews = Boolean(apiKey);
    const endpoint = useGNews
      ? `https://gnews.io/api/v4/top-headlines?category=technology&lang=en&max=8&apikey=${encodeURIComponent(apiKey)}`
      : DEVTO_TECH_URL;

    const response = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
      signal: typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(5000) : undefined,
    });

    if (!response.ok) {
      throw new Error(`Upstream tech news responded with ${response.status}`);
    }

    const payload = await response.json();
    const items = useGNews
      ? normalizeItems(payload?.articles, 'GNews Tech')
      : normalizeItems(payload, 'DEV Community');

    const fetchedAtIso = new Date(now).toISOString();
    cachedEntry = { items, fetchedAt: now, fetchedAtIso };
    return { items, cached: false, fetchedAt: fetchedAtIso };
  } catch (error) {
    logger.warn(`Tech news feed unavailable: ${error.message}`);
    return {
      items: cachedEntry?.items || [],
      cached: Boolean(cachedEntry),
      fetchedAt: cachedEntry?.fetchedAtIso || new Date(now).toISOString(),
    };
  }
}
