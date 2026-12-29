import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

let app: Awaited<ReturnType<typeof createApp>>;

beforeEach(async () => {
  app = await createApp(':memory:');
});
afterEach(async () => {
  await app.close();
});

const payload = { title: 'x', summary: 'x', domain: '教育', evidenceStatus: 'sourced' };

describe('AC-2.2 越权被拒 + 鉴权先于存在性 @ac AC-2.2', () => {
  it('未登录访问管理接口 401 @ac AC-2.2', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/admin/projects', payload });
    expect(res.statusCode).toBe(401);
  });

  it('学生访问管理接口 403 @ac AC-2.2', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'student1', password: 'pass-student-1' },
    });
    const cookie = login.headers['set-cookie'];
    const res = await app.inject({ method: 'POST', url: '/api/admin/projects', headers: { cookie }, payload });
    expect(res.statusCode).toBe(403);
  });

  it('鉴权先于存在性：未登录 + 畸形 body 仍 401 而非 400/404 @ac AC-2.2', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/admin/projects', payload: 'not-json' });
    expect(res.statusCode).toBe(401);
  });
});
