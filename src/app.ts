import Fastify from 'fastify';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { randomBytes, createHash } from 'node:crypto';
import { createDataSource } from './infra/data-source';
import { seedProjects, seedUsers } from './seed';
import { Project } from './entities/Project';
import { User } from './entities/User';
import { ResearchRecord } from './entities/ResearchRecord';
import { computeGaps } from './domain/gaps';
import { collide, renderRule } from './domain/collision';
import { verifyPassword } from './infra/password';

type Req = { headers: { cookie?: string } };

/** evidenceStatus 三值枚举（AC-6.1 非法枚举 → 400）。 */
const EVIDENCE_STATUSES = ['sourced', 'described', 'assumption'];

/**
 * Web 形态入口：初始化 DataSource + 种子 + 注册路由。
 * R1（只读档案 + 错误契约）+ R2（登录/登出/me + 角色守卫 + 管理员建档）已实现。
 */
export async function createApp(database = ':memory:') {
  const ds = createDataSource(database);
  await ds.initialize();
  await seedProjects(ds);
  await seedUsers(ds);
  const repo = ds.getRepository(Project);
  const userRepo = ds.getRepository(User);
  const recordRepo = ds.getRepository(ResearchRecord);

  // sessionId -> userId（内存会话，重启失效；本地演示可接受）
  const sessions = new Map<string, number>();

  const app = Fastify();

  function getSessionId(req: Req): string | undefined {
    const header = req.headers.cookie;
    if (!header) return undefined;
    for (const pair of header.split(';')) {
      const [k, v] = pair.trim().split('=');
      if (k === 'session') return v;
    }
    return undefined;
  }
  function currentUserId(req: Req): number | undefined {
    const sid = getSessionId(req);
    return sid ? sessions.get(sid) : undefined;
  }

  // AC-1.1：列表只返回 published，q 命中 title/summary，domain 精确筛选，无结果 []
  app.get('/api/projects', async (req) => {
    const { q, domain } = req.query as { q?: string; domain?: string };
    let projects = await repo.find({ where: { status: 'published' } });
    if (q) projects = projects.filter((p) => p.title.includes(q) || p.summary.includes(q));
    if (domain) projects = projects.filter((p) => p.domain === domain);
    return projects;
  });

  // AC-1.2：published 详情返回字段 + gaps；draft/archived/不存在 404；格式非法 id 400
  app.get('/api/projects/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const numId = Number(id);
    if (!Number.isInteger(numId)) {
      return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'id 必须是整数' } });
    }
    const project = await repo.findOneBy({ id: numId });
    if (!project || project.status !== 'published') {
      return reply.code(404).send({ error: { code: 'NOT_FOUND', message: '项目不存在' } });
    }
    return { ...project, gaps: computeGaps(project.sources, project.evidenceStatus, project.nextStep) };
  });

  // AC-2.1：登录
  app.post('/api/auth/login', async (req, reply) => {
    const body = (req.body ?? {}) as { username?: string; password?: string };
    const { username, password } = body;
    if (!username || !password) {
      return reply.code(401).send({ error: { code: 'UNAUTHORIZED', message: '用户名或密码错误' } });
    }
    const user = await userRepo.findOneBy({ username });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return reply.code(401).send({ error: { code: 'UNAUTHORIZED', message: '用户名或密码错误' } });
    }
    const sessionId = randomBytes(16).toString('hex');
    sessions.set(sessionId, user.id);
    reply.header('set-cookie', `session=${sessionId}; HttpOnly; SameSite=Lax; Path=/`);
    return { id: user.id, username: user.username, role: user.role };
  });

  // AC-2.1：登出
  app.post('/api/auth/logout', async (req, reply) => {
    const sid = getSessionId(req);
    if (sid) sessions.delete(sid);
    reply.header('set-cookie', 'session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
    return { ok: true };
  });

  // AC-2.1：me
  app.get('/api/auth/me', async (req, reply) => {
    const userId = currentUserId(req);
    if (!userId) return reply.code(401).send({ error: { code: 'UNAUTHORIZED', message: '未登录' } });
    const user = await userRepo.findOneBy({ id: userId });
    if (!user) return reply.code(401).send({ error: { code: 'UNAUTHORIZED', message: '未登录' } });
    return { id: user.id, username: user.username, role: user.role };
  });

  // AC-3.1 + AC-2.2：管理员建档。onRequest 先鉴权（先于 body 解析），保证"鉴权先于存在性/校验"
  app.post(
    '/api/admin/projects',
    {
      onRequest: async (req, reply) => {
        const userId = currentUserId(req);
        if (!userId) {
          reply.code(401).send({ error: { code: 'UNAUTHORIZED', message: '未登录' } });
          return;
        }
        const user = await userRepo.findOneBy({ id: userId });
        if (!user || user.role !== 'admin') {
          reply.code(403).send({ error: { code: 'FORBIDDEN', message: '无权限' } });
          return;
        }
        (req as unknown as { authUserId?: number }).authUserId = user.id;
      },
    },
    async (req, reply) => {
      const authUserId = (req as unknown as { authUserId?: number }).authUserId;
      if (authUserId === undefined) return; // 已被 onRequest 回复 401/403

      const body = (req.body ?? {}) as Record<string, unknown>;
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
      const evidenceStatus = typeof body.evidenceStatus === 'string' ? body.evidenceStatus : '';
      const domain = typeof body.domain === 'string' ? body.domain : '';
      const sources = Array.isArray(body.sources) ? (body.sources as { label: string; url: string }[]) : [];
      const nextStep = typeof body.nextStep === 'string' && body.nextStep.trim() ? body.nextStep.trim() : null;

      if (!title || !summary || !evidenceStatus) {
        return reply
          .code(400)
          .send({ error: { code: 'BAD_REQUEST', message: 'title/summary/evidenceStatus 必填' } });
      }
      if (!EVIDENCE_STATUSES.includes(evidenceStatus)) {
        return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'evidenceStatus 非法枚举' } });
      }
      if (sources.length > 10) {
        return reply
          .code(400)
          .send({ error: { code: 'SOURCES_LIMIT_EXCEEDED', message: 'sources 最多 10 条' } });
      }

      const project = repo.create({
        title,
        summary,
        domain,
        sources,
        evidenceStatus,
        nextStep,
        status: 'draft',
        version: 1,
        createdBy: authUserId,
      });
      const saved = await repo.save(project);
      return reply.code(201).send(saved);
    },
  );

  // —— R3：管理员编辑 / 发布 / 归档（乐观锁 + 单向状态机 draft→published→archived）——

  /** 管理员守卫：未登录 401、非 admin 403；鉴权先于存在性/校验（AC-2.2） */
  const requireAdmin = async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = currentUserId(req);
    if (!userId) {
      reply.code(401).send({ error: { code: 'UNAUTHORIZED', message: '未登录' } });
      return;
    }
    const user = await userRepo.findOneBy({ id: userId });
    if (!user || user.role !== 'admin') {
      reply.code(403).send({ error: { code: 'FORBIDDEN', message: '无权限' } });
      return;
    }
    (req as unknown as { authUserId?: number }).authUserId = user.id;
  };

  /** 解析编辑 body：字段 + version（乐观锁）。非法 version 返回 null。 */
  function parseEditBody(body: Record<string, unknown>) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
    const evidenceStatus = typeof body.evidenceStatus === 'string' ? body.evidenceStatus : '';
    const domain = typeof body.domain === 'string' ? body.domain : '';
    const sources = Array.isArray(body.sources) ? (body.sources as { label: string; url: string }[]) : [];
    const nextStep = typeof body.nextStep === 'string' && body.nextStep.trim() ? body.nextStep.trim() : null;
    const version = typeof body.version === 'number' && Number.isInteger(body.version) ? body.version : null;
    return { title, summary, evidenceStatus, domain, sources, nextStep, version };
  }

  /** 条件更新 0 行受影响时，分类原因（404 / 非法转换 409 / 归档只读 409 / 版本冲突 409）。 */
  async function classifyFailedUpdate(id: number, kind: 'edit' | 'publish' | 'archive', reply: FastifyReply) {
    const project = await repo.findOneBy({ id });
    if (!project) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: '项目不存在' } });
    if (kind === 'edit' && project.status === 'archived') {
      return reply.code(409).send({ error: { code: 'ARCHIVED_PROJECT_READONLY', message: '归档项目只读' } });
    }
    if (kind === 'publish' && project.status !== 'draft') {
      return reply.code(409).send({ error: { code: 'ILLEGAL_STATE_TRANSITION', message: '只有 draft 能发布' } });
    }
    if (kind === 'archive' && project.status !== 'published') {
      return reply.code(409).send({ error: { code: 'ILLEGAL_STATE_TRANSITION', message: '只有 published 能归档' } });
    }
    return reply.code(409).send({ error: { code: 'VERSION_CONFLICT', message: '版本冲突，请刷新后重试' } });
  }

  /** 校验并返回 numId；非法则 400。 */
  function parseId(raw: string, reply: FastifyReply): number | undefined {
    const numId = Number(raw);
    if (!Number.isInteger(numId)) {
      reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'id 必须是整数' } });
      return undefined;
    }
    return numId;
  }

  // AC-3.2：编辑（PATCH）——status 不变，归档项目只读，乐观锁 version 条件更新
  app.patch(
    '/api/admin/projects/:id',
    { onRequest: requireAdmin },
    async (req, reply) => {
      const authUserId = (req as unknown as { authUserId?: number }).authUserId;
      if (authUserId === undefined) return; // 已被 onRequest 回复 401/403

      const { id } = req.params as { id: string };
      const numId = parseId(id, reply);
      if (numId === undefined) return;

      const body = (req.body ?? {}) as Record<string, unknown>;
      const { title, summary, evidenceStatus, domain, sources, nextStep, version } = parseEditBody(body);
      if (!title || !summary || !evidenceStatus) {
        return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'title/summary/evidenceStatus 必填' } });
      }
      if (!EVIDENCE_STATUSES.includes(evidenceStatus)) {
        return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'evidenceStatus 非法枚举' } });
      }
      if (version === null) {
        return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'version 必填（乐观锁）' } });
      }
      if (sources.length > 10) {
        return reply.code(400).send({ error: { code: 'SOURCES_LIMIT_EXCEEDED', message: 'sources 最多 10 条' } });
      }

      const result = await repo
        .createQueryBuilder()
        .update(Project)
        .set({ title, summary, domain, sources, evidenceStatus, nextStep, version: version + 1 })
        .where('id = :id AND version = :version AND status != :archived', { id: numId, version, archived: 'archived' })
        .execute();
      if (!result.affected) return classifyFailedUpdate(numId, 'edit', reply);
      return repo.findOneBy({ id: numId });
    },
  );

  // AC-3.2：发布——仅 draft→published，version 条件更新
  app.post(
    '/api/admin/projects/:id/publish',
    { onRequest: requireAdmin },
    async (req, reply) => {
      const authUserId = (req as unknown as { authUserId?: number }).authUserId;
      if (authUserId === undefined) return;

      const { id } = req.params as { id: string };
      const numId = parseId(id, reply);
      if (numId === undefined) return;

      const body = (req.body ?? {}) as Record<string, unknown>;
      const version = typeof body.version === 'number' && Number.isInteger(body.version) ? body.version : null;
      if (version === null) {
        return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'version 必填（乐观锁）' } });
      }

      const result = await repo
        .createQueryBuilder()
        .update(Project)
        .set({ status: 'published', version: version + 1 })
        .where('id = :id AND version = :version AND status = :draft', { id: numId, version, draft: 'draft' })
        .execute();
      if (!result.affected) return classifyFailedUpdate(numId, 'publish', reply);
      return repo.findOneBy({ id: numId });
    },
  );

  // AC-3.2：归档——仅 published→archived，version 条件更新
  app.post(
    '/api/admin/projects/:id/archive',
    { onRequest: requireAdmin },
    async (req, reply) => {
      const authUserId = (req as unknown as { authUserId?: number }).authUserId;
      if (authUserId === undefined) return;

      const { id } = req.params as { id: string };
      const numId = parseId(id, reply);
      if (numId === undefined) return;

      const body = (req.body ?? {}) as Record<string, unknown>;
      const version = typeof body.version === 'number' && Number.isInteger(body.version) ? body.version : null;
      if (version === null) {
        return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'version 必填（乐观锁）' } });
      }

      const result = await repo
        .createQueryBuilder()
        .update(Project)
        .set({ status: 'archived', version: version + 1 })
        .where('id = :id AND version = :version AND status = :published', { id: numId, version, published: 'published' })
        .execute();
      if (!result.affected) return classifyFailedUpdate(numId, 'archive', reply);
      return repo.findOneBy({ id: numId });
    },
  );

  // —— R4：学生研究记录（AC-4.x）+ 灵感碰撞（AC-5.x）——

  /** 学生守卫：未登录 401、非 student 403。 */
  const requireStudent = async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = currentUserId(req);
    if (!userId) {
      reply.code(401).send({ error: { code: 'UNAUTHORIZED', message: '未登录' } });
      return;
    }
    const user = await userRepo.findOneBy({ id: userId });
    if (!user || user.role !== 'student') {
      reply.code(403).send({ error: { code: 'FORBIDDEN', message: '无权限' } });
      return;
    }
    (req as unknown as { authUserId?: number }).authUserId = user.id;
  };

  /** 去重键：同学生 + 同项目集（无序）+ 同 question + 同 hypothesis。 */
  function dedupKey(userId: number, relatedProjectIds: number[], question: string, hypothesis: string): string {
    const sorted = [...relatedProjectIds].sort((x, y) => x - y);
    return createHash('sha256').update(JSON.stringify({ userId, ids: sorted, question, hypothesis })).digest('hex');
  }

  // AC-4.1：创建研究记录（含快照）
  app.post(
    '/api/records',
    { onRequest: requireStudent },
    async (req, reply) => {
      const authUserId = (req as unknown as { authUserId?: number }).authUserId;
      if (authUserId === undefined) return;

      const body = (req.body ?? {}) as Record<string, unknown>;
      const question = typeof body.question === 'string' ? body.question.trim() : '';
      const hypothesis = typeof body.hypothesis === 'string' ? body.hypothesis.trim() : '';
      const basis = typeof body.basis === 'string' && body.basis.trim() ? body.basis.trim() : null;
      const validationPlan = typeof body.validationPlan === 'string' && body.validationPlan.trim() ? body.validationPlan.trim() : null;
      const collisionRuleId = typeof body.collisionRuleId === 'string' && body.collisionRuleId.trim() ? body.collisionRuleId.trim() : null;
      const relatedProjectIds = Array.isArray(body.relatedProjectIds)
        ? (body.relatedProjectIds as unknown[]).filter((x): x is number => typeof x === 'number' && Number.isInteger(x))
        : [];

      if (!question || !hypothesis) {
        return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'question/hypothesis 必填' } });
      }
      if (relatedProjectIds.length === 0 || relatedProjectIds.length > 2) {
        return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'relatedProjectIds 必须为 1–2 个' } });
      }

      const projects: Project[] = [];
      for (const pid of relatedProjectIds) {
        const p = await repo.findOneBy({ id: pid });
        if (!p || p.status !== 'published') {
          return reply.code(404).send({ error: { code: 'NOT_FOUND', message: '引用的项目不存在或未发布' } });
        }
        projects.push(p);
      }

      const key = dedupKey(authUserId, relatedProjectIds, question, hypothesis);
      if (await recordRepo.findOneBy({ dedupKey: key })) {
        return reply.code(409).send({ error: { code: 'DUPLICATE_RECORD', message: '重复提交' } });
      }
      const count = await recordRepo.countBy({ userId: authUserId });
      if (count >= 200) {
        return reply.code(409).send({ error: { code: 'RECORD_LIMIT_EXCEEDED', message: '记录数已达上限 200' } });
      }

      let collisionSnapshot: unknown = null;
      if (collisionRuleId && relatedProjectIds.length === 2) {
        const prompt = renderRule(collisionRuleId, projects[0], projects[1]);
        if (prompt) {
          collisionSnapshot = {
            ...prompt,
            projectVersions: { [projects[0].id]: projects[0].version, [projects[1].id]: projects[1].version },
          };
        }
      }

      const record = recordRepo.create({
        userId: authUserId,
        relatedProjectIds,
        question,
        hypothesis,
        basis,
        validationPlan,
        collisionRuleId,
        collisionSnapshot,
        dedupKey: key,
      });
      try {
        const saved = await recordRepo.save(record);
        return reply.code(201).send(saved);
      } catch {
        return reply.code(409).send({ error: { code: 'DUPLICATE_RECORD', message: '重复提交' } });
      }
    },
  );

  // AC-4.2：列自己的记录
  app.get('/api/records', { onRequest: requireStudent }, async (req) => {
    const authUserId = (req as unknown as { authUserId?: number }).authUserId;
    if (authUserId === undefined) return [];
    return recordRepo.find({ where: { userId: authUserId }, order: { id: 'ASC' } });
  });

  // AC-4.2：看自己的记录；他人 403
  app.get('/api/records/:id', { onRequest: requireStudent }, async (req, reply) => {
    const authUserId = (req as unknown as { authUserId?: number }).authUserId;
    if (authUserId === undefined) return;
    const { id } = req.params as { id: string };
    const numId = Number(id);
    if (!Number.isInteger(numId)) return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'id 必须是整数' } });
    const record = await recordRepo.findOneBy({ id: numId });
    if (!record) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: '记录不存在' } });
    if (record.userId !== authUserId) return reply.code(403).send({ error: { code: 'FORBIDDEN', message: '无权限' } });
    return record;
  });

  // AC-4.2 + AC-4.3：改自己的记录（只改四字段；归档冻结）
  app.patch('/api/records/:id', { onRequest: requireStudent }, async (req, reply) => {
    const authUserId = (req as unknown as { authUserId?: number }).authUserId;
    if (authUserId === undefined) return;
    const { id } = req.params as { id: string };
    const numId = Number(id);
    if (!Number.isInteger(numId)) return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'id 必须是整数' } });
    const record = await recordRepo.findOneBy({ id: numId });
    if (!record) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: '记录不存在' } });
    if (record.userId !== authUserId) return reply.code(403).send({ error: { code: 'FORBIDDEN', message: '无权限' } });

    for (const pid of record.relatedProjectIds) {
      const p = await repo.findOneBy({ id: pid });
      if (p && p.status === 'archived') {
        return reply.code(409).send({ error: { code: 'RECORD_FROZEN_BY_ARCHIVED_PROJECT', message: '引用的项目已归档，记录冻结' } });
      }
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const disallowed = ['relatedProjectIds', 'collisionRuleId', 'collisionSnapshot', 'userId', 'id', 'dedupKey', 'createdAt', 'updatedAt'];
    for (const k of disallowed) {
      if (k in body) {
        return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: `不允许修改 ${k}` } });
      }
    }
    if (typeof body.question === 'string') record.question = body.question.trim();
    if (typeof body.hypothesis === 'string') record.hypothesis = body.hypothesis.trim();
    if ('basis' in body) record.basis = typeof body.basis === 'string' && body.basis.trim() ? body.basis.trim() : null;
    if ('validationPlan' in body) record.validationPlan = typeof body.validationPlan === 'string' && body.validationPlan.trim() ? body.validationPlan.trim() : null;

    return recordRepo.save(record);
  });

  // AC-5.x：灵感碰撞（只读，不写库）
  app.get('/api/collisions', async (req, reply) => {
    const { a, b, seed, exclude } = req.query as { a?: string; b?: string; seed?: string; exclude?: string };
    const idA = Number(a);
    const idB = Number(b);
    if (!Number.isInteger(idA) || !Number.isInteger(idB)) {
      return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'a/b 必须是整数' } });
    }
    if (idA === idB) {
      return reply.code(400).send({ error: { code: 'BAD_REQUEST', message: 'a 与 b 必须不同' } });
    }
    const projA = await repo.findOneBy({ id: idA });
    const projB = await repo.findOneBy({ id: idB });
    if (!projA || projA.status !== 'published' || !projB || projB.status !== 'published') {
      return reply.code(404).send({ error: { code: 'NOT_FOUND', message: '项目不存在或未发布' } });
    }
    const seedNum = seed !== undefined && seed !== '' && Number.isInteger(Number(seed)) ? Number(seed) : 0;
    const excludeList = exclude ? exclude.split(',').map((s) => s.trim()).filter(Boolean) : [];
    return collide(projA, projB, seedNum, excludeList);
  });

  // AC-6.2：管理员全量列表（见全部状态，不分页、忽略未知参数）
  app.get('/api/admin/projects', { onRequest: requireAdmin }, async (req) => {
    const authUserId = (req as unknown as { authUserId?: number }).authUserId;
    if (authUserId === undefined) return [];
    return repo.find({ order: { id: 'ASC' } });
  });

  // AC-6.1：未知路由 → 404 统一 JSON 错误体（不是 HTML）
  app.setNotFoundHandler((_req, reply) => {
    reply.code(404).send({ error: { code: 'NOT_FOUND', message: '路由不存在' } });
  });

  // AC-6.1：兜底错误 → 统一 JSON 错误体，不返回堆栈；4xx 解析错误（如畸形 JSON）按原状态码返回
  app.setErrorHandler((err, _req, reply) => {
    const sc = (err as { statusCode?: number }).statusCode;
    const status = typeof sc === 'number' && sc >= 400 && sc < 500 ? sc : 500;
    return reply.code(status).send({
      error: {
        code: status === 400 ? 'BAD_REQUEST' : 'INTERNAL',
        message: status === 400 ? '请求体格式错误' : '服务器内部错误',
      },
    });
  });

  app.addHook('onClose', async () => {
    await ds.destroy();
  });

  return app;
}
