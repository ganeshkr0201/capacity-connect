const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

export function isSafeHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || /[\s<>]/.test(trimmed)) return false;

  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export function parseYouTubeUrl(value) {
  if (!isSafeHttpsUrl(value)) return null;

  const url = new URL(value.trim());
  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;

  let videoId = null;
  const segments = url.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    videoId = segments[0] || null;
  } else if (url.pathname === '/watch') {
    videoId = url.searchParams.get('v');
  } else if (segments[0] === 'live' || segments[0] === 'embed') {
    videoId = segments[1] || null;
  }

  if (!videoId || !YOUTUBE_ID_REGEX.test(videoId)) return null;

  return {
    videoId,
    embedUrl: `https://www.youtube.com/embed/${videoId}`,
    nocookieEmbedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

export function isGoogleMeetUrl(value) {
  if (!isSafeHttpsUrl(value)) return false;
  const url = new URL(value.trim());
  if (url.hostname.toLowerCase() !== 'meet.google.com') return false;
  const path = url.pathname.replace(/^\/+|\/+$/g, '');
  return path.length >= 3;
}
