import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

let app: Awaited<ReturnType<typeof createApp>>;

beforeEach(async () => {
  app = await createApp(':memory:');
});
afterEach(async () => {
  await app.close();
});

describe('AC-5.1 两项目规则碰撞 @ac AC-5.1', () => {
  it('两个 published 项目 → ≥2 条不同 collisionType @ac AC-5.1', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/collisions?a=1&b=2&seed=0' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.prompts.length).toBeGreaterThanOrEqual(2);
    const types = new Set(body.prompts.map((p: { collisionType: string }) => p.collisionType));
    expect(types.size).toBeGreaterThanOrEqual(2);
    for (const p of body.prompts) {
      expect(p.ruleId).toBeTruthy();
      expect(p.collisionType).toBeTruthy();
      expect(p.question).toBeTruthy();
      expect(Array.isArray(p.evidence)).toBe(true);
    }
  });

  it('a=b → 400 @ac AC-5.1', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/collisions?a=1&b=1&seed=0' });
    expect(res.statusCode).toBe(400);
  });

  it('非法 id → 400；draft/archived → 404 @ac AC-5.1', async () => {
    const badId = await app.inject({ method: 'GET', url: '/api/collisions?a=abc&b=2&seed=0' });
    expect(badId.statusCode).toBe(400);

    const draft = await app.inject({ method: 'GET', url: '/api/collisions?a=1&b=5&seed=0' });
    expect(draft.statusCode).toBe(404);

    const archived = await app.inject({ method: 'GET', url: '/api/collisions?a=1&b=6&seed=0' });
    expect(archived.statusCode).toBe(404);
  });
});
