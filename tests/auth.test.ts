import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

let app: Awaited<ReturnType<typeof createApp>>;

beforeEach(async () => {
  app = await createApp(':memory:');
});
afterEach(async () => {
  await app.close();
});

describe('AC-2.1 登录/登出 @ac AC-2.1', () => {
  it('正确凭据登录获会话、me 返回角色 @ac AC-2.1', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'admin1', password: 'pass-admin-1' },
    });
    expect(login.statusCode).toBe(200);
    expect(login.headers['set-cookie']).toBeTruthy();

    const cookie = login.headers['set-cookie'];
    const me = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie } });
    expect(me.statusCode).toBe(200);
    expect(me.json().role).toBe('admin');
  });

  it('错误凭据 401 @ac AC-2.1', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'admin1', password: 'wrong-password' },
    });
    expect(res.statusCode).toBe(401);
  });

  it('登出后 me 401 @ac AC-2.1', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'admin1', password: 'pass-admin-1' },
    });
    const cookie = login.headers['set-cookie'];
    const logout = await app.inject({ method: 'POST', url: '/api/auth/logout', headers: { cookie } });
    expect(logout.statusCode).toBe(200);
    const me = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie } });
    expect(me.statusCode).toBe(401);
  });
});
