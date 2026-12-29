import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

let app: Awaited<ReturnType<typeof createApp>>;

beforeEach(async () => {
  app = await createApp(':memory:');
});
afterEach(async () => {
  await app.close();
});

async function login(username: string, password: string) {
  const login = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { username, password },
  });
  return login.headers['set-cookie'];
}

describe('AC-3.3 乐观锁并发编辑 @ac AC-3.3', () => {
  it('两个管理员同 version=1 编辑：恰好一个成功、一个 409、version 只 +1、无半更新 @ac AC-3.3', async () => {
    const c1 = await login('admin1', 'pass-admin-1');
    const c2 = await login('admin2', 'pass-admin-2');

    const r1 = await app.inject({
      method: 'PATCH',
      url: '/api/admin/projects/5',
      headers: { cookie: c1 },
      payload: { title: '管理员1改', summary: '摘要', evidenceStatus: 'sourced', version: 1 },
    });
    const r2 = await app.inject({
      method: 'PATCH',
      url: '/api/admin/projects/5',
      headers: { cookie: c2 },
      payload: { title: '管理员2改', summary: '摘要', evidenceStatus: 'sourced', version: 1 },
    });

    expect([r1.statusCode, r2.statusCode].sort()).toEqual([200, 409]);
    const ok = r1.statusCode === 200 ? r1 : r2;
    const conflict = r1.statusCode === 409 ? r1 : r2;
    expect(ok.json().version).toBe(2);
    expect(conflict.json().error.code).toBe('VERSION_CONFLICT');

    // 无半更新 + 版本只 +1：用 winner 的 version=2 发布成功，公开详情标题 = winner 的标题
    const pub = await app.inject({
      method: 'POST',
      url: '/api/admin/projects/5/publish',
      headers: { cookie: c1 },
      payload: { version: 2 },
    });
    expect(pub.statusCode).toBe(200);
    const detail = await app.inject({ method: 'GET', url: '/api/projects/5' });
    expect(detail.json().title).toBe(ok.json().title);
    expect(detail.json().version).toBe(3);
  });

  it('两个管理员同 version=1 发布：恰好一个成功、一个 409 @ac AC-3.3', async () => {
    const c1 = await login('admin1', 'pass-admin-1');
    const c2 = await login('admin2', 'pass-admin-2');

    const r1 = await app.inject({
      method: 'POST',
      url: '/api/admin/projects/5/publish',
      headers: { cookie: c1 },
      payload: { version: 1 },
    });
    const r2 = await app.inject({
      method: 'POST',
      url: '/api/admin/projects/5/publish',
      headers: { cookie: c2 },
      payload: { version: 1 },
    });

    expect([r1.statusCode, r2.statusCode].sort()).toEqual([200, 409]);
    const ok = r1.statusCode === 200 ? r1 : r2;
    expect(ok.json().status).toBe('published');
    expect(ok.json().version).toBe(2);
  });
});
