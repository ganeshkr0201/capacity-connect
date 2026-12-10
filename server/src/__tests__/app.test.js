import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { getTestApp } from './helpers.js';

describe('App Foundation', () => {
  const app = getTestApp();

  describe('Health Check Endpoints (ADR-007)', () => {
    it('GET /api/v1/health should return 200 with healthy status', async () => {
      const response = await request(app).get('/api/v1/health');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: {
          status: 'healthy',
          environment: 'test',
        },
      });
      expect(response.body.data.timestamp).toBeDefined();
    });

    it('GET /api/health should return 200 with healthy status (backward compatibility)', async () => {
      const response = await request(app).get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: {
          status: 'healthy',
          environment: 'test',
        },
      });
      expect(response.body.data.timestamp).toBeDefined();
    });

    it('both health endpoints should return identical JSON payload structures and neither redirects', async () => {
      const resV1 = await request(app).get('/api/v1/health');
      const resLegacy = await request(app).get('/api/health');

      expect(resV1.status).toBe(200);
      expect(resLegacy.status).toBe(200);
      expect(resV1.body.success).toBe(resLegacy.body.success);
      expect(resV1.body.data.status).toBe(resLegacy.body.data.status);
      expect(resV1.body.data.environment).toBe(resLegacy.body.data.environment);
      expect(typeof resV1.body.data.timestamp).toBe('string');
      expect(typeof resLegacy.body.data.timestamp).toBe('string');
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for undefined routes', async () => {
      const response = await request(app).get('/api/v1/nonexistent');

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'The requested resource does not exist',
        },
      });
    });
  });

  describe('Security Headers', () => {
    it('should include security headers', async () => {
      const response = await request(app).get('/api/v1/health');

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
    });
  });

  describe('CORS', () => {
    it('should allow requests from configured origin', async () => {
      const response = await request(app)
        .options('/api/v1/health')
        .set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'GET');

      expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    });
  });
});

