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

describe('AC-4.3 去重 + 上限 200 + 归档冻结 @ac AC-4.3', () => {
  it('重复提交完全相同 → 第二次被拒、不建第二条 @ac AC-4.3', async () => {
    const cookie = await login('student1', 'pass-student-1');
    const r1 = await app.inject({ method: 'POST', url: '/api/records', headers: { cookie }, payload: basePayload });
    expect(r1.statusCode).toBe(201);
    const r2 = await app.inject({ method: 'POST', url: '/api/records', headers: { cookie }, payload: basePayload });
    expect(r2.statusCode).toBe(409);

    const list = await app.inject({ method: 'GET', url: '/api/records', headers: { cookie } });
    expect(list.json().length).toBe(1);
  });

  it('同项目集无序比较：[1,2] 与 [2,1] 算重复 @ac AC-4.3', async () => {
    const cookie = await login('student1', 'pass-student-1');
    const r1 = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie },
      payload: { ...basePayload, relatedProjectIds: [1, 2] },
    });
    expect(r1.statusCode).toBe(201);
    const r2 = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie },
      payload: { ...basePayload, relatedProjectIds: [2, 1] },
    });
    expect(r2.statusCode).toBe(409);
  });

  it('归档项目已有记录 PATCH → 409 冻结、内容不变仍可读 @ac AC-4.3', async () => {
    const stuCookie = await login('student1', 'pass-student-1');
    const create = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie: stuCookie },
      payload: basePayload,
    });
    expect(create.statusCode).toBe(201);
    const id = create.json().id;

    // 管理员归档项目 1
    const adminCookie = await login('admin1', 'pass-admin-1');
    const archive = await app.inject({
      method: 'POST',
      url: '/api/admin/projects/1/archive',
      headers: { cookie: adminCookie },
      payload: { version: 1 },
    });
    expect(archive.statusCode).toBe(200);

    const patch = await app.inject({
      method: 'PATCH',
      url: `/api/records/${id}`,
      headers: { cookie: stuCookie },
      payload: { question: '冻结后改' },
    });
    expect(patch.statusCode).toBe(409);

    const get = await app.inject({ method: 'GET', url: `/api/records/${id}`, headers: { cookie: stuCookie } });
    expect(get.statusCode).toBe(200);
    expect(get.json().question).toBe('研究问题');
  });

  it('记录数达 200 上限 → 第 201 条被拒 @ac AC-4.3', async () => {
    const cookie = await login('student1', 'pass-student-1');
    for (let i = 0; i < 200; i++) {
      const r = await app.inject({
        method: 'POST',
        url: '/api/records',
        headers: { cookie },
        payload: { ...basePayload, question: `问题${i}` },
      });
      expect(r.statusCode).toBe(201);
    }
    const r201 = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie },
      payload: { ...basePayload, question: '第201条' },
    });
    expect(r201.statusCode).toBe(409);
  });
});
