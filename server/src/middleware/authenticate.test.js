import { describe, it, expect, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { authenticate } from './authenticate.js';
import { User } from '../models/user.model.js';
import { USER_STATUS } from '@capacity-connect/shared';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/environment.js';

describe('authenticate middleware unit tests', () => {
  it('should reject request without Authorization header', async () => {
    const req = { headers: {} };
    const res = {};
    const next = vi.fn();

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe('UNAUTHORIZED');
  });

  it('should reject request with Authorization header that does not start with Bearer', async () => {
    const req = { headers: { authorization: 'Basic 12345' } };
    const res = {};
    const next = vi.fn();

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(401);
  });

  it('should reject request with Bearer but empty token string', async () => {
    const req = { headers: { authorization: 'Bearer ' } };
    const res = {};
    const next = vi.fn();

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(401);
  });

  it('should reject token lacking sub claim', async () => {
    const tokenWithoutSub = jwt.sign({ role: 'trainee' }, env.JWT_ACCESS_SECRET);
    const req = { headers: { authorization: `Bearer ${tokenWithoutSub}` } };
    const res = {};
    const next = vi.fn();

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(401);
  });

  it('should reject token when user does not exist in database', async () => {
    const validToken = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, env.JWT_ACCESS_SECRET);
    const req = { headers: { authorization: `Bearer ${validToken}` } };
    const res = {};
    const next = vi.fn();

    vi.spyOn(User, 'findById').mockResolvedValueOnce(null);

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe('User not found');
  });

  it('should call next() and attach user when token is valid and user is active', async () => {
    const mockUser = {
      _id: '507f1f77bcf86cd799439011',
      status: USER_STATUS.ACTIVE,
      role: 'trainee',
    };
    const validToken = jwt.sign({ sub: mockUser._id }, env.JWT_ACCESS_SECRET);
    const req = { headers: { authorization: `Bearer ${validToken}` } };
    const res = {};
    const next = vi.fn();

    vi.spyOn(User, 'findById').mockResolvedValueOnce(mockUser);

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
    expect(req.user).toBe(mockUser);
  });
});

