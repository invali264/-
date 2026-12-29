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

const basePayload = {
  question: '研究问题',
  hypothesis: '假设',
  basis: '依据',
  validationPlan: '验证计划',
  relatedProjectIds: [1],
};

describe('AC-4.2 记录归属与越权 @ac AC-4.2', () => {
  it('B/管理员访问他人记录 → 403；A 看自己 → 200 @ac AC-4.2', async () => {
    const aCookie = await login('student1', 'pass-student-1');
    const create = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie: aCookie },
      payload: basePayload,
    });
    const id = create.json().id;

    const bCookie = await login('student2', 'pass-student-2');
    const bGet = await app.inject({ method: 'GET', url: `/api/records/${id}`, headers: { cookie: bCookie } });
    expect(bGet.statusCode).toBe(403);

    const adminCookie = await login('admin1', 'pass-admin-1');
    const adminGet = await app.inject({ method: 'GET', url: `/api/records/${id}`, headers: { cookie: adminCookie } });
    expect(adminGet.statusCode).toBe(403);

    const aGet = await app.inject({ method: 'GET', url: `/api/records/${id}`, headers: { cookie: aCookie } });
    expect(aGet.statusCode).toBe(200);
  });

  it('A 只能改四个字段，改关联项目/快照 → 400 @ac AC-4.2', async () => {
    const aCookie = await login('student1', 'pass-student-1');
    const create = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie: aCookie },
      payload: basePayload,
    });
    const id = create.json().id;

    const ok = await app.inject({
      method: 'PATCH',
      url: `/api/records/${id}`,
      headers: { cookie: aCookie },
      payload: { question: '改', hypothesis: '改', basis: '改', validationPlan: '改' },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().question).toBe('改');

    const bad = await app.inject({
      method: 'PATCH',
      url: `/api/records/${id}`,
      headers: { cookie: aCookie },
      payload: { relatedProjectIds: [1, 2] },
    });
    expect(bad.statusCode).toBe(400);
  });

  it('列表只返回自己的记录，不泄露他人 @ac AC-4.2', async () => {
    const aCookie = await login('student1', 'pass-student-1');
    const bCookie = await login('student2', 'pass-student-2');
    const meA = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie: aCookie } });

    await app.inject({ method: 'POST', url: '/api/records', headers: { cookie: aCookie }, payload: basePayload });
    await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie: bCookie },
      payload: { ...basePayload, question: 'B 的问题' },
    });

    const listA = await app.inject({ method: 'GET', url: '/api/records', headers: { cookie: aCookie } });
    expect(listA.statusCode).toBe(200);
    const list = listA.json();
    expect(list.length).toBe(1);
    expect(list.every((r: { userId: number }) => r.userId === meA.json().id)).toBe(true);
  });

  it('B 修改他人记录 → 403 @ac AC-4.2', async () => {
    const aCookie = await login('student1', 'pass-student-1');
    const bCookie = await login('student2', 'pass-student-2');
    const create = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie: aCookie },
      payload: basePayload,
    });
    const id = create.json().id;

    const bPatch = await app.inject({
      method: 'PATCH',
      url: `/api/records/${id}`,
      headers: { cookie: bCookie },
      payload: { question: '越权改' },
    });
    expect(bPatch.statusCode).toBe(403);
  });
});
