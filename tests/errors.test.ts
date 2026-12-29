import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

let app: Awaited<ReturnType<typeof createApp>>;

beforeEach(async () => {
  app = await createApp(':memory:');
});
afterEach(async () => {
  await app.close();
});

describe('AC-6.1 统一错误体 @ac AC-6.1', () => {
  it('未知路由返回 404 且是统一 JSON 错误体 @ac AC-6.1', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/does-not-exist' });
    expect(res.statusCode).toBe(404);
    const body = res.json();
    expect(body).toHaveProperty('error');
    expect(body.error).toHaveProperty('code');
    expect(body.error).toHaveProperty('message');
  });

  it('不存在的 id 返回 404 统一错误体 @ac AC-6.1', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects/9999' });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toHaveProperty('error');
  });

  it('格式非法的 id 返回 400 统一错误体 @ac AC-6.1', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects/abc' });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toHaveProperty('error');
  });

  it('畸形 JSON → 400 统一错误体、不返回堆栈 @ac AC-6.1', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'admin1', password: 'pass-admin-1' },
    });
    const cookie = login.headers['set-cookie'];
    const res = await app.inject({
      method: 'POST',
      url: '/api/admin/projects',
      headers: { cookie, 'content-type': 'application/json' },
      payload: '{ not valid json',
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body).toHaveProperty('error');
    expect(body.error).toHaveProperty('code');
    expect(body.error).toHaveProperty('message');
    expect(JSON.stringify(body)).not.toContain('at ');
  });

  it('非法枚举 evidenceStatus → 400 统一错误体 @ac AC-6.1', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'admin1', password: 'pass-admin-1' },
    });
    const cookie = login.headers['set-cookie'];
    const res = await app.inject({
      method: 'POST',
      url: '/api/admin/projects',
      headers: { cookie },
      payload: { title: 'x', summary: 'x', domain: '教育', evidenceStatus: 'invalid-enum', sources: [] },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toHaveProperty('error');
  });
});
