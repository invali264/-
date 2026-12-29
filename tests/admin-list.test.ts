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

describe('AC-6.2 列表可见性与全量返回 @ac AC-6.2', () => {
  it('管理员见全部 12 条（含 draft/archived） @ac AC-6.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const res = await app.inject({ method: 'GET', url: '/api/admin/projects', headers: { cookie } });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.length).toBe(12);
    const statuses = new Set(body.map((p: { status: string }) => p.status));
    expect(statuses.has('draft')).toBe(true);
    expect(statuses.has('archived')).toBe(true);
  });

  it('学生/未登录只见 published（9 条），不含 draft/archived @ac AC-6.2', async () => {
    const list = await app.inject({ method: 'GET', url: '/api/projects' });
    expect(list.statusCode).toBe(200);
    const body = list.json();
    expect(body.length).toBe(9);
    expect(body.every((p: { status: string }) => p.status === 'published')).toBe(true);
  });

  it('学生访问管理员列表 403、未登录 401 @ac AC-6.2', async () => {
    const anon = await app.inject({ method: 'GET', url: '/api/admin/projects' });
    expect(anon.statusCode).toBe(401);

    const cookie = await login('student1', 'pass-student-1');
    const stu = await app.inject({ method: 'GET', url: '/api/admin/projects', headers: { cookie } });
    expect(stu.statusCode).toBe(403);
  });

  it('未知查询参数被忽略 @ac AC-6.2', async () => {
    const cookie = await login('admin1', 'pass-admin-1');
    const res = await app.inject({ method: 'GET', url: '/api/admin/projects?q=xyz&unknown=1', headers: { cookie } });
    expect(res.statusCode).toBe(200);
    expect(res.json().length).toBe(12);
  });
});
