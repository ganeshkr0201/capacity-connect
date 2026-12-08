import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { getTestApp } from '../../../__tests__/helpers.js';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { generateTokens } from '../../../services/token.service.js';

describe('Users Profile API (/api/v1/users/me)', () => {
  const app = getTestApp();
  let trainee;
  let token;

  beforeEach(async () => {
    trainee = await User.create({
      email: 'profile.user@example.com',
      passwordHash: 'hash',
      firstName: 'Asha',
      lastName: 'Rao',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    token = generateTokens(trainee).accessToken;
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/v1/users/me');
    expect(res.status).toBe(401);
  });

  it('returns and updates allowed profile fields while blocking role/status escalation', async () => {
    const getRes = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.user.email).toBe('profile.user@example.com');

    const patchRes = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        firstName: 'AshaUpdated',
        bio: 'Field safety engineer',
        organization: 'Metro Rail',
        designation: 'Senior Engineer',
        skills: ['Safety', 'Compliance'],
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.user.firstName).toBe('AshaUpdated');
    expect(patchRes.body.data.user.bio).toBe('Field safety engineer');
    expect(patchRes.body.data.user.skills).toEqual(['Safety', 'Compliance']);

    const escalateRes = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ role: ROLES.ADMIN });
    expect(escalateRes.status).toBe(400);
    expect(escalateRes.body.error.code).toBe('VALIDATION_ERROR');
  });
});
