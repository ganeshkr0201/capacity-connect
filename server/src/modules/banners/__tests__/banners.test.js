import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import sharp from 'sharp';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { getTestApp } from '../../../__tests__/helpers.js';
import { User } from '../../../models/user.model.js';
import { Banner } from '../../../models/banner.model.js';
import { generateTokens } from '../../../services/token.service.js';

async function createSamplePngBuffer(width = 1920, height = 1080) {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 15, g: 37, b: 74 },
    },
  })
    .png()
    .toBuffer();
}

describe('Homepage Banners API (Public Read & Admin-Only Management)', () => {
  const app = getTestApp();
  let adminUser;
  let trainerUser;
  let traineeUser;
  let adminToken;
  let trainerToken;
  let traineeToken;

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Banner.deleteMany({})]);

    adminUser = await User.create({
      email: 'admin.banner@example.com',
      passwordHash: 'hash',
      firstName: 'Admin',
      lastName: 'One',
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    });
    trainerUser = await User.create({
      email: 'trainer.banner@example.com',
      passwordHash: 'hash',
      firstName: 'Trainer',
      lastName: 'One',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    traineeUser = await User.create({
      email: 'trainee.banner@example.com',
      passwordHash: 'hash',
      firstName: 'Trainee',
      lastName: 'One',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    adminToken = generateTokens(adminUser).accessToken;
    trainerToken = generateTokens(trainerUser).accessToken;
    traineeToken = generateTokens(traineeUser).accessToken;
  });

  it('rejects unauthenticated, trainee, and trainer access to admin banner endpoints', async () => {
    const pngBuf = await createSamplePngBuffer();

    await request(app).get('/api/v1/admin/banners').expect(401);
    await request(app)
      .get('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${traineeToken}`)
      .expect(403);
    await request(app)
      .get('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${trainerToken}`)
      .expect(403);

    await request(app)
      .post('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${trainerToken}`)
      .attach('image', pngBuf, 'banner.png')
      .expect(403);
  });

  it('rejects invalid file types and unsafe link URLs on upload', async () => {
    const pngBuf = await createSamplePngBuffer();

    // Non-image spoofed payload
    await request(app)
      .post('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('image', Buffer.from('not-an-image'), 'fake.png')
      .expect(400);

    // Unsafe javascript: linkUrl
    await request(app)
      .post('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('title', 'Bad Link Banner')
      .field('linkUrl', 'javascript:alert(1)')
      .attach('image', pngBuf, 'banner.png')
      .expect(400);
  });

  it('accepts banners up to 7 MB and rejects files over 7 MB', async () => {
    const pngBuf = await createSamplePngBuffer(200, 100);
    const sixMbPng = Buffer.concat([pngBuf, Buffer.alloc(6 * 1024 * 1024)]);

    const sixMbRes = await request(app)
      .post('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('title', '6MB Crisp Banner')
      .attach('image', sixMbPng, 'six-mb.png')
      .expect(201);

    expect(sixMbRes.body.data.banner.title).toBe('6MB Crisp Banner');

    const eightMbBuf = Buffer.concat([pngBuf, Buffer.alloc(8 * 1024 * 1024)]);
    const overLimitRes = await request(app)
      .post('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('image', eightMbBuf, 'eight-mb.png')
      .expect(400);

    expect(overLimitRes.body.error.message).toMatch(/7 MB or smaller/i);
  });

  it('allows admin to upload, list, toggle visibility, serve publicly, and delete banners', async () => {
    const pngBuf = await createSamplePngBuffer();

    const createRes = await request(app)
      .post('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('title', 'Spring Cohort Open')
      .field('altText', 'Spring Cohort Open banner')
      .field('linkUrl', '/trainee/explore')
      .field('order', '1')
      .attach('image', pngBuf, 'spring-banner.png')
      .expect(201);

    expect(createRes.body.success).toBe(true);
    const created = createRes.body.data.banner;
    expect(created.title).toBe('Spring Cohort Open');
    expect(created.linkUrl).toBe('/trainee/explore');
    expect(created.isActive).toBe(true);
    expect(created.imageUrl).toMatch(/^\/api\/v1\/banners\/images\//);

    // Publicly readable without auth
    const publicRes = await request(app).get('/api/v1/banners').expect(200);
    expect(publicRes.body.data.banners).toHaveLength(1);
    expect(publicRes.body.data.banners[0].id).toBe(created.id);

    // Image bytes served publicly with 100% original MIME type and 1920x1080 dimensions
    const imgRes = await request(app).get(created.imageUrl).expect(200);
    expect(imgRes.headers['content-type']).toMatch(/image\/png/);
    const servedMeta = await sharp(imgRes.body).metadata();
    expect(servedMeta.width).toBe(1920);
    expect(servedMeta.height).toBe(1080);
    expect(Buffer.compare(imgRes.body, pngBuf)).toBe(0);

    // Toggle inactive via PATCH
    const patchRes = await request(app)
      .patch(`/api/v1/admin/banners/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false, title: 'Updated Cohort Banner' })
      .expect(200);

    expect(patchRes.body.data.banner.isActive).toBe(false);
    expect(patchRes.body.data.banner.title).toBe('Updated Cohort Banner');

    // Public feed excludes inactive banners, while admin list still includes it
    const publicAfterHide = await request(app).get('/api/v1/banners').expect(200);
    expect(publicAfterHide.body.data.banners).toHaveLength(0);

    const adminList = await request(app)
      .get('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(adminList.body.data.banners).toHaveLength(1);

    // Delete banner
    await request(app)
      .delete(`/api/v1/admin/banners/${created.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const adminListAfterDelete = await request(app)
      .get('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(adminListAfterDelete.body.data.banners).toHaveLength(0);
  });
});
