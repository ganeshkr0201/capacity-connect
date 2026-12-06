import { describe, it, expect } from 'vitest';
import { User } from '../user.model.js';
import { RefreshSession } from '../refreshSession.model.js';
import { EmailOtp } from '../emailOtp.model.js';

describe('Database Indexes & Auth Readiness', () => {
  it('User model has explicit unique/compound indexes and Google Auth readiness fields', async () => {
    await User.syncIndexes();
    const indexes = await User.collection.indexes();
    const indexNames = indexes.map((idx) => Object.keys(idx.key).join(','));

    expect(indexNames).toContain('email');
    expect(indexNames).toContain('googleId');
    expect(indexNames).toContain('role,status,createdAt');

    const googleIdx = indexes.find((idx) => idx.key.googleId === 1);
    expect(googleIdx?.unique).toBe(true);
    expect(googleIdx?.sparse).toBe(true);
  });

  it('RefreshSession model has jti unique, userId+revokedAt, familyId, and TTL expiresAt indexes', async () => {
    await RefreshSession.syncIndexes();
    const indexes = await RefreshSession.collection.indexes();
    const indexNames = indexes.map((idx) => Object.keys(idx.key).join(','));

    expect(indexNames).toContain('jti');
    expect(indexNames).toContain('userId,revokedAt');
    expect(indexNames).toContain('familyId');
    expect(indexNames).toContain('expiresAt');

    const ttlIdx = indexes.find((idx) => idx.key.expiresAt === 1);
    expect(ttlIdx?.expireAfterSeconds).toBe(0);
  });

  it('EmailOtp model has email+purpose and TTL expiresAt indexes', async () => {
    await EmailOtp.syncIndexes();
    const indexes = await EmailOtp.collection.indexes();
    const indexNames = indexes.map((idx) => Object.keys(idx.key).join(','));

    expect(indexNames).toContain('email,purpose');
    expect(indexNames).toContain('expiresAt');

    const ttlIdx = indexes.find((idx) => idx.key.expiresAt === 1);
    expect(ttlIdx?.expireAfterSeconds).toBe(0);
  });
});
