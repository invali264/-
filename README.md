# project-singularity

软件开发项目实训课程仓库 · 第 2 组。

- 项目/工作名：项目奇点 —— 先例项目档案库 + 无 AI 灵感碰撞引擎 + 研究记录工作台
- 技术栈：TypeScript + Fastify + TypeORM + better-sqlite3 + Zod + Vitest（pnpm）
- 当前状态：5 轮开发迭代（R1–R5）全部完成，15 条 AC 对应 64 条测试全绿；交接与换 AI 说明见 `HANDOFF.md`

## 快速验证

```bash
pnpm verify                      # 类型检查 + lint + 全部测试（普通终端）
node tools/gate-check.mjs        # 门禁核验
node tools/plan-check.mjs        # PRD ↔ 迭代计划一致性
```

> 沙箱/受限环境里 `vitest` 的 forks worker 可能 `spawn EPERM`，改用 `pnpm exec vitest run --pool=threads`。

## 换 AI 继续

`HANDOFF.md` 是交接总览：现状、文件地图、没有 Pi 之后的命令对照、给新 AI 的开场提示词。
`AGENTS.md` 对所有 agent 生效（Claude Code 读 `CLAUDE.md`，Trae 读 `.trae/rules/`，Cursor 读 `.cursorrules`）。
