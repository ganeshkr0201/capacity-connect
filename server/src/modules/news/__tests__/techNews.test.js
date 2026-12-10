import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import { User } from '../../../models/user.model.js';
import { generateTokens } from '../../../services/token.service.js';
import { clearTechNewsCache } from '../../../services/techNews.service.js';

const app = getTestApp();

describe('Tech News API (GET /api/v1/news/tech)', () => {
  beforeEach(async () => {
    await User.deleteMany({});
    clearTechNewsCache();
    vi.restoreAllMocks();
  });

  it('fetches, normalizes, filters non-https URLs, and caches live tech news without an API key', async () => {
    const trainee = await User.create({
      firstName: 'Asha',
      lastName: 'Rao',
      email: 'asha-news@example.com',
      passwordHash: 'hashed',
      role: 'trainee',
      status: 'active',
    });
    const { accessToken } = generateTokens(trainee);

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 101,
          title: 'Node 22 Performance Improvements',
          url: 'https://dev.to/example/node-22',
          cover_image: 'https://media.dev.to/node22.png',
          published_at: new Date().toISOString(),
        },
        {
          id: 102,
          title: 'Insecure HTTP Link Should Be Filtered',
          url: 'http://insecure.example.com/post',
          published_at: new Date().toISOString(),
        },
        {
          id: 103,
          title: 'Hướng dẫn lập trình Node.js tiếng Việt',
          url: 'https://dev.to/example/vietnamese-post',
          published_at: new Date().toISOString(),
        },
        {
          id: 107,
          title: '日本語のテクノロジー記事',
          url: 'https://dev.to/example/japanese-post',
          published_at: new Date().toISOString(),
        },
        {
          id: 108,
          title: 'Item 2 With Insecure Thumbnail',
          url: 'https://dev.to/example/item-2',
          cover_image: 'http://insecure.example.com/img.png',
          published_at: new Date().toISOString(),
        },
        {
          id: 104,
          title: 'Item 3',
          url: 'https://dev.to/example/item-3',
          published_at: new Date().toISOString(),
        },
        {
          id: 105,
          title: 'Item 4',
          url: 'https://dev.to/example/item-4',
          published_at: new Date().toISOString(),
        },
        {
          id: 106,
          title: 'Item 5 Should Be Capped At 4',
          url: 'https://dev.to/example/item-5',
          published_at: new Date().toISOString(),
        },
      ],
    });

    const res1 = await request(app)
      .get('/api/v1/news/tech')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res1.status).toBe(200);
    expect(res1.body.data.items).toHaveLength(4);
    expect(res1.body.data.items.map((i) => i.id)).toEqual(['101', '108', '104', '105']);
    expect(res1.body.data.items[0]).toMatchObject({
      id: '101',
      title: 'Node 22 Performance Improvements',
      url: 'https://dev.to/example/node-22',
      thumbnailUrl: 'https://media.dev.to/node22.png',
      source: 'DEV Community',
    });
    expect(res1.body.data.items[1].thumbnailUrl).toBeNull();
    expect(res1.body.data.items[0].publishedAt).toBeTruthy();

    // Second request within TTL should hit in-memory cache
    const res2 = await request(app)
      .get('/api/v1/news/tech')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res2.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns an empty list gracefully when upstream feed is unreachable', async () => {
    const trainee = await User.create({
      firstName: 'Asha',
      lastName: 'Rao',
      email: 'asha-news-err@example.com',
      passwordHash: 'hashed',
      role: 'trainee',
      status: 'active',
    });
    const { accessToken } = generateTokens(trainee);

    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));

    const res = await request(app)
      .get('/api/v1/news/tech?refresh=true')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([]);
  });
});
