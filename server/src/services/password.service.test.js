import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from './password.service.js';

describe('Password Service', () => {
  it('should hash a password using Argon2id', async () => {
    const password = 'SecurePassword123!';
    const hash = await hashPassword(password);

    expect(hash).toMatch(/^\$argon2id\$/);
    expect(hash).not.toContain(password);
  });

  it('should verify correct password against hash', async () => {
    const password = 'SecurePassword123!';
    const hash = await hashPassword(password);

    const isMatch = await verifyPassword(hash, password);
    expect(isMatch).toBe(true);
  });

  it('should reject incorrect password', async () => {
    const password = 'SecurePassword123!';
    const hash = await hashPassword(password);

    const isMatch = await verifyPassword(hash, 'WrongPassword123!');
    expect(isMatch).toBe(false);
  });

  it('should safely return false for malformed hash strings without throwing', async () => {
    const isMatch = await verifyPassword('not-a-valid-argon-hash', 'SomePassword123!');
    expect(isMatch).toBe(false);
  });

  it('should safely return false for non-string hash inputs without throwing', async () => {
    expect(await verifyPassword(null, 'SomePassword123!')).toBe(false);
    expect(await verifyPassword(undefined, 'SomePassword123!')).toBe(false);
    expect(await verifyPassword(12345, 'SomePassword123!')).toBe(false);
    expect(await verifyPassword({}, 'SomePassword123!')).toBe(false);
  });
});

