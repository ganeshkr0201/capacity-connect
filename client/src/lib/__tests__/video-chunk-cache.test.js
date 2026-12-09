import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchVideoChunkWithCache } from '../video-chunk-cache.js';

describe('fetchVideoChunkWithCache', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches authenticated Range chunk and stores it in Cache Storage, then serves from cache on repeat', async () => {
    const store = new Map();
    const mockCache = {
      match: vi.fn(async (key) => store.get(key) || undefined),
      put: vi.fn(async (key, response) => {
        store.set(key, response);
      }),
    };

    Object.defineProperty(globalThis, 'caches', {
      value: {
        open: vi.fn(async () => mockCache),
      },
      configurable: true,
    });

    const bytes = new Uint8Array([1, 2, 3, 4]).buffer;
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 206,
      headers: new Headers({ 'Content-Range': 'bytes 0-3/100' }),
      clone: () => ({
        ok: true,
        status: 206,
        headers: new Headers({ 'Content-Range': 'bytes 0-3/100' }),
        arrayBuffer: async () => bytes,
      }),
      arrayBuffer: async () => bytes,
    }));
    vi.stubGlobal('fetch', fetchMock);

    const first = await fetchVideoChunkWithCache({
      url: '/api/v1/streams/c1/l1',
      start: 0,
      end: 3,
      token: 'jwt-123',
    });

    expect(first.fromCache).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(mockCache.put).toHaveBeenCalledTimes(1);

    const second = await fetchVideoChunkWithCache({
      url: '/api/v1/streams/c1/l1',
      start: 0,
      end: 3,
      token: 'jwt-123',
    });

    expect(second.fromCache).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Uncached byte range must trigger a network request
    const third = await fetchVideoChunkWithCache({
      url: '/api/v1/streams/c1/l1',
      start: 4,
      end: 7,
      token: 'jwt-123',
    });

    expect(third.fromCache).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
