import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { verifyOrigin } from './verifyOrigin.js';
import { env } from '../config/environment.js';
import { ApiError } from '../utils/ApiError.js';

describe('verifyOrigin middleware', () => {
  const originalEnv = { ...env };

  beforeEach(() => {
    env.CORS_ORIGIN = 'http://localhost:5173,https://app.capacityconnect.com';
    env.NODE_ENV = 'test';
  });

  afterEach(() => {
    Object.assign(env, originalEnv);
    vi.restoreAllMocks();
  });

  it('should call next() without error when Origin matches a trusted origin', () => {
    const req = { headers: { origin: 'http://localhost:5173' } };
    const res = {};
    const next = vi.fn();

    verifyOrigin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });

  it('should call next() without error when Origin is absent but Referer matches a trusted origin', () => {
    const req = { headers: { referer: 'https://app.capacityconnect.com/dashboard' } };
    const res = {};
    const next = vi.fn();

    verifyOrigin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });

  it('should return 403 CSRF_ORIGIN_INVALID when Origin is malformed', () => {
    const req = { headers: { origin: 'not-a-valid-url' } };
    const res = {};
    const next = vi.fn();

    verifyOrigin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('CSRF_ORIGIN_INVALID');
    expect(err.message).toBe('Invalid request origin');
  });

  it('should return 403 CSRF_ORIGIN_INVALID when Origin is absent and Referer is malformed', () => {
    const req = { headers: { referer: 'not-a-valid-referer' } };
    const res = {};
    const next = vi.fn();

    verifyOrigin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('CSRF_ORIGIN_INVALID');
    expect(err.message).toBe('Invalid request referer');
  });

  it('should return 403 CSRF_ORIGIN_INVALID when both Origin and Referer are absent', () => {
    const req = { headers: {} };
    const res = {};
    const next = vi.fn();

    verifyOrigin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('CSRF_ORIGIN_INVALID');
    expect(err.message).toBe('Missing origin or referer header');
  });

  it('should return 403 CSRF_ORIGIN_INVALID when candidate origin is untrusted', () => {
    const req = { headers: { origin: 'http://malicious-attacker.com' } };
    const res = {};
    const next = vi.fn();

    verifyOrigin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('CSRF_ORIGIN_INVALID');
    expect(err.message).toBe('Untrusted request origin');
  });

  it('should reject localhost candidate origin when running in production', () => {
    env.NODE_ENV = 'production';
    env.CORS_ORIGIN = 'https://app.capacityconnect.com';

    const req = { headers: { origin: 'http://localhost:5173' } };
    const res = {};
    const next = vi.fn();

    verifyOrigin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('CSRF_ORIGIN_INVALID');
    expect(err.message).toBe('Localhost origin not permitted in production');
  });

  it('should handle non-URL entries in CORS_ORIGIN safely', () => {
    env.CORS_ORIGIN = 'not-a-url,https://app.capacityconnect.com';

    const req = { headers: { origin: 'https://app.capacityconnect.com' } };
    const res = {};
    const next = vi.fn();

    verifyOrigin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });
});

