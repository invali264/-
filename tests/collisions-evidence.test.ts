import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

let app: Awaited<ReturnType<typeof createApp>>;

beforeEach(async () => {
  app = await createApp(':memory:');
});
afterEach(async () => {
  await app.close();
});

describe('AC-5.2 碰撞依据可追溯 @ac AC-5.2', () => {
  it('每条提示 evidence ≥1 项、每项可定位 @ac AC-5.2', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/collisions?a=1&b=2&seed=0' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.prompts.length).toBeGreaterThan(0);
    for (const p of body.prompts) {
      expect(p.evidence.length).toBeGreaterThanOrEqual(1);
      for (const e of p.evidence) {
        expect(typeof e.projectId).toBe('number');
        expect(typeof e.field).toBe('string');
        expect(typeof e.label).toBe('string');
        expect(typeof e.value).toBe('string');
      }
    }
  });

  it('question 由模板 + 字段值确定性拼出、含 ruleId @ac AC-5.2', async () => {
    const r1 = await app.inject({ method: 'GET', url: '/api/collisions?a=1&b=2&seed=0' });
    const r2 = await app.inject({ method: 'GET', url: '/api/collisions?a=1&b=2&seed=0' });
    const p1 = r1.json().prompts;
    const p2 = r2.json().prompts;
    expect(p1).toEqual(p2);
    for (const p of p1) {
      expect(typeof p.ruleId).toBe('string');
      expect(p.question.length).toBeGreaterThan(0);
    }
  });
});
