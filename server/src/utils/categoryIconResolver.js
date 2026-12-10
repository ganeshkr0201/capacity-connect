import {
  isTrustedIconUrl,
  resolveCategoryIconUrl,
} from '@capacity-connect/shared';

const resolvedCache = new Map();

export async function resolveCategoryIconWithFallback(categoryTitle) {
  const key = String(categoryTitle || '').trim().toLowerCase();
  if (!key) return null;

  const deterministic = resolveCategoryIconUrl(categoryTitle);
  if (deterministic) return deterministic;

  if (resolvedCache.has(key)) {
    return resolvedCache.get(key);
  }

  const apiKey = process.env.FLATICON_API_KEY;
  if (!apiKey) {
    resolvedCache.set(key, null);
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const url = `https://api.flaticon.com/v3/search/icons/priority?q=${encodeURIComponent(
      categoryTitle
    )}&limit=1`;
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
    });
    if (!response.ok) {
      resolvedCache.set(key, null);
      return null;
    }
    const payload = await response.json();
    const first = payload?.data?.[0];
    const candidate = first?.images?.['512'] || first?.images?.['256'] || first?.images?.['128'];
    const safeUrl = isTrustedIconUrl(candidate) ? candidate : null;
    resolvedCache.set(key, safeUrl);
    return safeUrl;
  } catch {
    resolvedCache.set(key, null);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
