import { describe, it, expect } from 'vitest';
import { ApiError } from './ApiError.js';

describe('ApiError', () => {
  it('should create a bad request error', () => {
    const error = ApiError.badRequest('Invalid input');
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('BAD_REQUEST');
    expect(error.message).toBe('Invalid input');
    expect(error.isOperational).toBe(true);
  });

  it('should create an unauthorized error', () => {
    const error = ApiError.unauthorized();
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe('UNAUTHORIZED');
  });

  it('should create a forbidden error', () => {
    const error = ApiError.forbidden();
    expect(error.statusCode).toBe(403);
    expect(error.code).toBe('FORBIDDEN');
  });

  it('should create a not found error', () => {
    const error = ApiError.notFound('User not found');
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe('User not found');
  });

  it('should create a conflict error', () => {
    const error = ApiError.conflict('Email already exists');
    expect(error.statusCode).toBe(409);
    expect(error.code).toBe('CONFLICT');
  });

  it('should create a too many requests error', () => {
    const error = ApiError.tooManyRequests();
    expect(error.statusCode).toBe(429);
  });

  it('should create an internal error (non-operational)', () => {
    const error = ApiError.internal();
    expect(error.statusCode).toBe(500);
    expect(error.isOperational).toBe(false);
  });

  it('should include validation details', () => {
    const details = [{ field: 'email', message: 'Invalid email' }];
    const error = ApiError.badRequest('Validation failed', details);
    expect(error.details).toEqual(details);
  });

  it('should be an instance of Error', () => {
    const error = ApiError.badRequest('test');
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ApiError);
  });
});

