const DEFAULT_CACHE_NAME = 'cc-video-chunks-v1';

export async function fetchVideoChunkWithCache({
  url,
  start,
  end,
  token,
  cacheName = DEFAULT_CACHE_NAME,
}) {
  const cacheKey = `${url}?range=${start}-${end}`;
  const hasCacheApi = typeof caches !== 'undefined' && typeof caches.open === 'function';

  if (hasCacheApi) {
    try {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(cacheKey);
      if (cached) {
        const buffer = await cached.arrayBuffer();
        return {
          buffer,
          contentRange: cached.headers?.get('Content-Range') || null,
          fromCache: true,
        };
      }
    } catch {
      // Fall back to network if Cache Storage is unavailable
    }
  }

  const headers = {
    Range: `bytes=${start}-${end}`,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Stream request failed with status ${response.status}`);
  }

  if (hasCacheApi) {
    try {
      const cache = await caches.open(cacheName);
      await cache.put(cacheKey, response.clone());
    } catch {
      // Ignore cache write errors (e.g., quota exceeded)
    }
  }

  const buffer = await response.arrayBuffer();
  return {
    buffer,
    contentRange: response.headers?.get('Content-Range') || null,
    fromCache: false,
  };
}
