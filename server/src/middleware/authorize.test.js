import { describe, it, expect, vi } from 'vitest';
import { authorize } from './authorize.js';
import { ROLES } from '@capacity-connect/shared';
import { ApiError } from '../utils/ApiError.js';

describe('authorize middleware unit tests', () => {
  it('should allow user when user role matches allowed single role', () => {
    const middleware = authorize(ROLES.ADMIN);
    const req = { user: { role: ROLES.ADMIN } };
    const res = {};
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });

  it('should allow user when user role is in allowed multiple roles', () => {
    const middleware = authorize(ROLES.TRAINER, ROLES.ADMIN);
    const req = { user: { role: ROLES.TRAINER } };
    const res = {};
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });

  it('should reject trainee when only trainer is allowed with 403 FORBIDDEN', () => {
    const middleware = authorize(ROLES.TRAINER);
    const req = { user: { role: ROLES.TRAINEE } };
    const res = {};
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('FORBIDDEN');
  });

  it('should reject trainee and trainer when only admin is allowed with 403 FORBIDDEN', () => {
    const middleware = authorize(ROLES.ADMIN);
    const res = {};

    const nextTrainee = vi.fn();
    middleware({ user: { role: ROLES.TRAINEE } }, res, nextTrainee);
    expect(nextTrainee).toHaveBeenCalledTimes(1);
    expect(nextTrainee.mock.calls[0][0].statusCode).toBe(403);
    expect(nextTrainee.mock.calls[0][0].code).toBe('FORBIDDEN');

    const nextTrainer = vi.fn();
    middleware({ user: { role: ROLES.TRAINER } }, res, nextTrainer);
    expect(nextTrainer).toHaveBeenCalledTimes(1);
    expect(nextTrainer.mock.calls[0][0].statusCode).toBe(403);
    expect(nextTrainer.mock.calls[0][0].code).toBe('FORBIDDEN');
  });

  it('should reject with 401 UNAUTHORIZED when req.user is missing (authenticate context missing)', () => {
    const middleware = authorize(ROLES.ADMIN);
    const req = {}; // No req.user
    const res = {};
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('UNAUTHORIZED');
  });

  it('should reject with 401 UNAUTHORIZED when req.user.role is missing', () => {
    const middleware = authorize(ROLES.ADMIN);
    const req = { user: {} };
    const res = {};
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('UNAUTHORIZED');
  });
});

