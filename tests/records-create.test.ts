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

describe('AC-4.1 创建研究记录（含快照） @ac AC-4.1', () => {
  it('学生创建记录成功：201、userId=本人、归属正确 @ac AC-4.1', async () => {
    const cookie = await login('student1', 'pass-student-1');
    const me = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { cookie } });

    const res = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie },
      payload: basePayload,
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.userId).toBe(me.json().id);
    expect(body.question).toBe('研究问题');
    expect(body.relatedProjectIds).toEqual([1]);
  });

  it('带 collisionRuleId 时服务端生成快照 @ac AC-4.1', async () => {
    const cookie = await login('student1', 'pass-student-1');
    const res = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie },
      payload: { ...basePayload, relatedProjectIds: [1, 2], collisionRuleId: 'T2' },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.collisionRuleId).toBe('T2');
    expect(body.collisionSnapshot).toBeTruthy();
    expect(typeof body.collisionSnapshot).toBe('object');
  });

  it('缺 question/hypothesis → 400 @ac AC-4.1', async () => {
    const cookie = await login('student1', 'pass-student-1');
    const res = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie },
      payload: { hypothesis: 'h', relatedProjectIds: [1] },
    });
    expect(res.statusCode).toBe(400);
  });

  it('relatedProjectIds 空或 >2 → 400 @ac AC-4.1', async () => {
    const cookie = await login('student1', 'pass-student-1');
    const empty = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie },
      payload: { ...basePayload, relatedProjectIds: [] },
    });
    expect(empty.statusCode).toBe(400);
    const three = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie },
      payload: { ...basePayload, relatedProjectIds: [1, 2, 3] },
    });
    expect(three.statusCode).toBe(400);
  });

  it('引用项目非 published/不存在 → 404 @ac AC-4.1', async () => {
    const cookie = await login('student1', 'pass-student-1');
    const draft = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie },
      payload: { ...basePayload, relatedProjectIds: [5] },
    });
    expect(draft.statusCode).toBe(404);
    const missing = await app.inject({
      method: 'POST',
      url: '/api/records',
      headers: { cookie },
      payload: { ...basePayload, relatedProjectIds: [9999] },
    });
    expect(missing.statusCode).toBe(404);
  });

  it('未登录创建 → 401 @ac AC-4.1', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/records', payload: basePayload });
    expect(res.statusCode).toBe(401);
  });
});
