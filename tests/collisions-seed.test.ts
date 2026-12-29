import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

let app: Awaited<ReturnType<typeof createApp>>;

beforeEach(async () => {
  app = await createApp(':memory:');
});
afterEach(async () => {
  await app.close();
});

describe('AC-5.3 确定性与轮换 @ac AC-5.3', () => {
  it('同 seed 两次结果 JSON 完全一致 @ac AC-5.3', async () => {
    const r1 = await app.inject({ method: 'GET', url: '/api/collisions?a=1&b=2&seed=0' });
    const r2 = await app.inject({ method: 'GET', url: '/api/collisions?a=1&b=2&seed=0' });
    expect(r1.statusCode).toBe(200);
    expect(r1.json()).toEqual(r2.json());
  });

  it('换 seed + exclude 首个 ruleId 不重复、首条不同 @ac AC-5.3', async () => {
    const r0 = await app.inject({ method: 'GET', url: '/api/collisions?a=1&b=2&seed=0' });
    const first0 = r0.json().prompts[0].ruleId;
    const r1 = await app.inject({
      method: 'GET',
      url: `/api/collisions?a=1&b=2&seed=1&exclude=${first0}`,
    });
    const ids = r1.json().prompts.map((p: { ruleId: string }) => p.ruleId);
    expect(ids).not.toContain(first0);
    expect(ids[0]).not.toBe(first0);
  });

  it('规则用尽 → prompts:[] + exhausted:true @ac AC-5.3', async () => {
    const r0 = await app.inject({ method: 'GET', url: '/api/collisions?a=1&b=2&seed=0' });
    const all = r0.json().prompts.map((p: { ruleId: string }) => p.ruleId);
    const res = await app.inject({
      method: 'GET',
      url: `/api/collisions?a=1&b=2&seed=0&exclude=${all.join(',')}`,
    });
    const body = res.json();
    expect(body.prompts).toEqual([]);
    expect(body.exhausted).toBe(true);
  });
});
