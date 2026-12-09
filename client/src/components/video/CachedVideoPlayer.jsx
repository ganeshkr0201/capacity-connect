import { useEffect, useState } from 'react';
import { fetchVideoChunkWithCache } from '@/lib/video-chunk-cache.js';
import { Spinner } from '@/components/ui';

export function CachedVideoPlayer({
  streamUrl,
  accessToken,
  title = 'Lesson video',
  chunkBytes = 1024 * 1024,
}) {
  const [objectUrl, setObjectUrl] = useState(null);
  const [status, setStatus] = useState('loading');
  const [fromCache, setFromCache] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl = null;

    async function loadInitialChunk() {
      setStatus('loading');
      try {
        const result = await fetchVideoChunkWithCache({
          url: streamUrl,
          start: 0,
          end: chunkBytes - 1,
          token: accessToken,
        });
        if (!active) return;

        const blob = new Blob([result.buffer], { type: 'video/mp4' });
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
        setFromCache(result.fromCache);
        setStatus('ready');
      } catch {
        if (active) {
          setStatus('error');
        }
      }
    }

    if (streamUrl) {
      loadInitialChunk();
    }

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [streamUrl, accessToken, chunkBytes]);

  if (status === 'loading') {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-[12px] border border-slate-200 bg-slate-50">
        <Spinner label="Loading video stream" />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className="flex aspect-video w-full items-center justify-center rounded-[12px] border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800"
      >
        Unable to load the video stream. Please check your connection and try again.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <video
        controls
        preload="metadata"
        src={objectUrl}
        aria-label={title}
        className="aspect-video w-full rounded-[12px] border border-slate-200 bg-black"
      />
      <p className="text-xs text-ink-secondary">
        {fromCache ? 'Loaded from local chunk cache' : 'Streamed via authenticated range request'}
      </p>
    </div>
  );
}
