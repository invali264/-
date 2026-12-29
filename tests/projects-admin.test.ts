import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

let app: Awaited<ReturnType<typeof createApp>>;

beforeEach(async () => {
  app = await createApp(':memory:');
});
afterEach(async () => {
  await app.close();
});

async function loginAsAdmin() {
  const login = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { username: 'admin1', password: 'pass-admin-1' },
  });
  return login.headers['set-cookie'];
}

describe('AC-3.1 管理员建档 @ac AC-3.1', () => {
  it('管理员建档成功：status=draft、version=1、createdBy=本人 @ac AC-3.1', async () => {
    const cookie = await loginAsAdmin();
    const me = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie } });
    const adminId = me.json().id;

    const res = await app.inject({
      method: 'POST',
      url: '/api/admin/projects',
      headers: { cookie },
      payload: {
        title: '新项目',
        summary: '摘要',
        domain: '教育',
        evidenceStatus: 'sourced',
        sources: [],
        nextStep: '下一步',
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.status).toBe('draft');
    expect(body.version).toBe(1);
    expect(body.createdBy).toBe(adminId);
  });

  it('缺 title/summary/evidenceStatus → 400 @ac AC-3.1', async () => {
    const cookie = await loginAsAdmin();
    const res = await app.inject({
      method: 'POST',
      url: '/api/admin/projects',
      headers: { cookie },
      payload: { summary: '缺 title 和 evidenceStatus', domain: '教育' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('sources 超过 10 条 → 400 整单拒绝 @ac AC-3.1', async () => {
    const cookie = await loginAsAdmin();
    const res = await app.inject({
      method: 'POST',
      url: '/api/admin/projects',
      headers: { cookie },
      payload: {
        title: '超限',
        summary: '摘要',
        domain: '教育',
        evidenceStatus: 'sourced',
        sources: Array.from({ length: 11 }, (_, i) => ({ label: `s${i}`, url: 'https://example.com' })),
      },
    });
    expect(res.statusCode).toBe(400);
  });

  it('sources 0 条合法（201） @ac AC-3.1', async () => {
    const cookie = await loginAsAdmin();
    const res = await app.inject({
      method: 'POST',
      url: '/api/admin/projects',
      headers: { cookie },
      payload: {
        title: '零来源',
        summary: '摘要',
        domain: '教育',
        evidenceStatus: 'sourced',
        sources: [],
      },
    });
    expect(res.statusCode).toBe(201);
  });
});
