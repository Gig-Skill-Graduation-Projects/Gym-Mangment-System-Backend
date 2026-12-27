import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

const findUnique = vi.hoisted(() => vi.fn());
vi.mock('../src/config/prisma', () => ({ prisma: { user: { findUnique } } }));

vi.hoisted(() => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_ACCESS_SECRET = 'a'.repeat(32);
  process.env.JWT_REFRESH_SECRET = 'b'.repeat(32);
});

import { app } from '../src/app';
import { signAccessToken } from '../src/utils/tokens';

describe('auth', () => {
  it('rejects an unknown email with INVALID_CREDENTIALS', async () => {
    findUnique.mockResolvedValue(null);
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'x@y.com', password: 'Wrong@123' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('validates the login body', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'bad' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires a token on /me', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.body.error.code).toBe('TOKEN_MISSING');
  });

  it('blocks a deactivated account', async () => {
    findUnique.mockResolvedValue({ id: '1', role: 'ADMIN', isActive: false, mustChangePassword: false });
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${signAccessToken('1')}`);
    expect(res.body.error.code).toBe('ACCOUNT_INACTIVE');
  });
});
