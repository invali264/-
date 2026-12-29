import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app';

// 种子顺序固定（见 src/seed.ts）：published id=1–4，draft id=5，archived id=6。
let app: Awaited<ReturnType<typeof createApp>>;

beforeEach(async () => {
  app = await createApp(':memory:');
});
afterEach(async () => {
  await app.close();
});

describe('AC-1.1 已发布档案列表筛选 @ac AC-1.1', () => {
  it('列表只含 published，draft/archived 不出现 @ac AC-1.1', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    expect(body.every((p: { status: string }) => p.status === 'published')).toBe(true);
  });

  it('q 命中 title 或 summary @ac AC-1.1', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects?q=失物' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.length).toBeGreaterThan(0);
    expect(
      body.every(
        (p: { title: string; summary: string }) =>
          p.title.includes('失物') || p.summary.includes('失物'),
      ),
    ).toBe(true);
  });

  it('无结果返回空数组 @ac AC-1.1', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects?q=不存在的关键词xyz' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([]);
  });
});

describe('AC-1.2 详情与证据缺口 @ac AC-1.2', () => {
  it('published 详情返回字段与 gaps 数组 @ac AC-1.2', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects/1' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.title).toBeTruthy();
    expect(body.summary).toBeTruthy();
    expect(Array.isArray(body.sources)).toBe(true);
    expect(body.evidenceStatus).toBeTruthy();
    expect(body).toHaveProperty('nextStep');
    expect(Array.isArray(body.gaps)).toBe(true);
  });

  it('sources 为空 → gap「缺少可复核来源」 @ac AC-1.2', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects/2' });
    expect(res.statusCode).toBe(200);
    expect(res.json().gaps).toContain('缺少可复核来源');
  });

  it('evidenceStatus=assumption → gap「仍是假设」 @ac AC-1.2', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects/3' });
    expect(res.statusCode).toBe(200);
    expect(res.json().gaps).toContain('仍是假设');
  });

  it('nextStep 为空 → gap「缺少下一步验证动作」 @ac AC-1.2', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects/4' });
    expect(res.statusCode).toBe(200);
    expect(res.json().gaps).toContain('缺少下一步验证动作');
  });

  it('draft 详情 404 @ac AC-1.2', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects/5' });
    expect(res.statusCode).toBe(404);
  });

  it('archived 详情 404 @ac AC-1.2', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects/6' });
    expect(res.statusCode).toBe(404);
  });
});
