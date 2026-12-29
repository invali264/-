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

const editPayload = (version: number) => ({
  title: '改名',
  summary: '新摘要',
  domain: '教育',
  evidenceStatus: 'sourced',
  sources: [],
  nextStep: '下一步',
  version,
});

describe('AC-3.2 编辑/发布/归档 @ac AC-3.2', () => {
  it('编辑 draft 项目：字段更新、version+1、status 不变 @ac AC-3.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/admin/projects/5',
      headers: { cookie },
      payload: editPayload(1),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.title).toBe('改名');
    expect(body.status).toBe('draft');
    expect(body.version).toBe(2);
  });

  it('发布 draft 项目：status=published、version+1、学生列表可见 @ac AC-3.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const pub = await app.inject({
      method: 'POST',
      url: '/api/admin/projects/5/publish',
      headers: { cookie },
      payload: { version: 1 },
    });
    expect(pub.statusCode).toBe(200);
    expect(pub.json().status).toBe('published');
    expect(pub.json().version).toBe(2);

    const list = await app.inject({ method: 'GET', url: '/api/projects' });
    expect(list.json().some((p: { id: number }) => p.id === 5)).toBe(true);
  });

  it('归档 published 项目：status=archived、学生列表与详情不可见 @ac AC-3.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const arc = await app.inject({
      method: 'POST',
      url: '/api/admin/projects/1/archive',
      headers: { cookie },
      payload: { version: 1 },
    });
    expect(arc.statusCode).toBe(200);
    expect(arc.json().status).toBe('archived');
    expect(arc.json().version).toBe(2);

    const list = await app.inject({ method: 'GET', url: '/api/projects' });
    expect(list.json().some((p: { id: number }) => p.id === 1)).toBe(false);
    const detail = await app.inject({ method: 'GET', url: '/api/projects/1' });
    expect(detail.statusCode).toBe(404);
  });

  it('非法转换：draft 直接归档 → 409 @ac AC-3.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const res = await app.inject({
      method: 'POST',
      url: '/api/admin/projects/5/archive',
      headers: { cookie },
      payload: { version: 1 },
    });
    expect(res.statusCode).toBe(409);
  });

  it('非法转换：重复发布 → 409 @ac AC-3.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const res = await app.inject({
      method: 'POST',
      url: '/api/admin/projects/1/publish',
      headers: { cookie },
      payload: { version: 1 },
    });
    expect(res.statusCode).toBe(409);
  });

  it('非法转换：归档 archived 项目 → 409 @ac AC-3.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const res = await app.inject({
      method: 'POST',
      url: '/api/admin/projects/6/archive',
      headers: { cookie },
      payload: { version: 1 },
    });
    expect(res.statusCode).toBe(409);
  });

  it('非法转换：发布 archived 项目 → 409 @ac AC-3.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const res = await app.inject({
      method: 'POST',
      url: '/api/admin/projects/6/publish',
      headers: { cookie },
      payload: { version: 1 },
    });
    expect(res.statusCode).toBe(409);
  });

  it('编辑 archived 项目 → 409 只读 @ac AC-3.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/admin/projects/6',
      headers: { cookie },
      payload: editPayload(1),
    });
    expect(res.statusCode).toBe(409);
  });

  it('编辑缺 title → 400 整单拒绝 @ac AC-3.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/admin/projects/5',
      headers: { cookie },
      payload: { summary: '缺 title', evidenceStatus: 'sourced', version: 1 },
    });
    expect(res.statusCode).toBe(400);
  });

  it('编辑 sources 超 10 条 → 400 整单拒绝 @ac AC-3.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/admin/projects/5',
      headers: { cookie },
      payload: {
        title: '超限',
        summary: '摘要',
        evidenceStatus: 'sourced',
        sources: Array.from({ length: 11 }, (_, i) => ({ label: `s${i}`, url: 'https://example.com' })),
        version: 1,
      },
    });
    expect(res.statusCode).toBe(400);
  });

  it('编辑带错误 version → 409 VERSION_CONFLICT @ac AC-3.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/admin/projects/5',
      headers: { cookie },
      payload: editPayload(99),
    });
    expect(res.statusCode).toBe(409);
  });

  it('未登录编辑 401、学生编辑 403 @ac AC-3.2', async () => {
    const anon = await app.inject({
      method: 'PATCH',
      url: '/api/admin/projects/5',
      payload: editPayload(1),
    });
    expect(anon.statusCode).toBe(401);

    const cookie = await login('student1', 'pass-student-1');
    const stu = await app.inject({
      method: 'PATCH',
      url: '/api/admin/projects/5',
      headers: { cookie },
      payload: editPayload(1),
    });
    expect(stu.statusCode).toBe(403);
  });
});
