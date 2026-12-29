# HANDOFF · 换 AI 交接（2026-12-29）

> 本文件是**给下一个 AI / 人**的交接总览：项目现在到哪了、每个东西在哪、没有 Pi 之后怎么跑。
> 项目：**项目奇点**（先例项目档案库 + 无 AI 灵感碰撞引擎 + 研究记录工作台）· 第 2 组。
> 规则文件 `AGENTS.md` 对**所有 agent 生效**（Claude Code 读 `CLAUDE.md`，Trae 读 `.trae/rules/project_rules.md`，Cursor 读 `.cursorrules`）。**换 agent 不换规则。**

## 1. 现状（已完成 / 已验证）

- **5 轮开发迭代（R1–R5）全部完成**，PRD 6 个用户故事 / 15 条 AC 全部排进计划并落地，无一删减（`node tools/plan-check.mjs` ✅）。
- **14 个测试文件 / 64 条测试全绿**（`pnpm exec vitest run --pool=threads`）。
- **第 7 轮（R5）已完成**：
  - 新增 `GET /api/admin/projects`（requireAdmin，全部状态、按 id 升序、不分页、忽略未知查询参数）→ AC-6.2，`tests/admin-list.test.ts`（4 条）。
  - 错误契约回归补齐：畸形 JSON → 400、非法 `evidenceStatus` 枚举 → 400，统一错误体、不露堆栈 → AC-6.1，`tests/errors.test.ts`（5 条）。
  - 变异验证：去 `requireAdmin` 守卫 / 去枚举校验 均变红后复原（证据 `docs/iter-07/evidence.md`）。
  - 闸门签字：`docs/iter-07/gate.md`，签字人 **毛崇涵**，2026-12-29 19:07（`node tools/approve.mjs 7 --by 毛崇涵` 已执行，签字绑定 A 区摘要）。
  - `docs/iter-07/acceptance-record.md`、`docs/iter-07/retro.md` 已补写。
- **coding 轨迹**：`docs/trace/iter-07.jsonl` 已补记（学生原话 + 换 AI 指令 + verify 绿）；`docs/trace/学情分析.md`、`报告素材.md` 已用 `trace-report.mjs` 刷新。
- 门禁核验：`node tools/gate-check.mjs` ✅ 通过（iter2/3/5/6/7 已签）；`node tools/ac-coverage.mjs --iter 7` ✅。

## 2. 仍需**学生本人**做的事（AI 不能代写 / 代签）

1. `agent-notes.md` 追加 **第 7 轮**三行（邱鹏龙、毛崇涵各写自己那份：我让 agent 做了什么 / 它错在哪 / 我怎么发现的）。格式照第 5、6 轮。
2. `docs/iter-07/acceptance-record.md` 末尾 **验收员（另一组）签字**（留空待签）。
3. 本轮 acceptance 的负责人按岗位轮换默认填了（AC-6.2 毛崇涵 / AC-6.1 邱鹏龙），若与实际分工不符请直接改。
4. 可选：`README.md` 里的项目名以 PRD 最终定稿为准。

## 3. 文件地图

| 路径 | 内容 |
|---|---|
| `docs/需求文档.md` | PRD：6 个用户故事（US-1~6）+ 15 条 AC 场景清单（AC-1.1~6.2） |
| `docs/整体迭代计划.md` | 5 轮排期、§4 岗位轮换、§6 自检（已勾完） |
| `docs/iter-02`、`iter-03`、`iter-05`、`iter-06`、`iter-07` | 每轮 `gate.md`（判据闸门）/`evidence.md`（红绿+变异）/`acceptance-record.md`（验收）/`retro.md`（复盘，R3–R5 有） |
| `docs/grill/` | 需求盘问记录（topic + grill） |
| `docs/trace/iter-*.jsonl` | coding 轨迹（哈希链）；`学情分析.md`、`报告素材.md` 由 `trace-report.mjs` 生成 |
| `src/app.ts` | Fastify 入口，全部 15 个路由 + 错误处理 |
| `src/domain/collision.ts` | 4 规则碰撞纯函数（priority 降序 + ruleId 稳定排序 + seed 轮换 + exclude） |
| `src/entities/` | Project / ResearchRecord / User |
| `src/seed.ts` | 12 条种子（9 published / 2 draft / 1 archived；admin1、student1） |
| `tests/*.test.ts` | 14 个测试文件，64 条 |
| `tools/*.mjs` | gate-check、plan-check、ac-coverage、approve、trace-log、trace-report、trace-hook、grill-hook 等 |
| `.pi/prompts/*` | 无 Pi 也可当**纯文本流程提示词**读（topic-full.md、grill-full.md、tdd.md、gate.md） |
| `.claude/skills/sd-{topic,needs,tdd,gate}/SKILL.md` | Claude Code 技能版；其他 AI 可直接读 SKILL.md 正文当提示词 |
| `.claude/settings.json` / `.trae/hooks.json` | Claude Code / Trae 的自动轨迹钩子（已安装，需在各自设置里启用） |

### API 路由速查（`src/app.ts`）

- `GET /api/projects`（未登录/学生只见 published）、`GET /api/projects/:id`
- `POST /api/auth/login`、`POST /api/auth/logout`、`GET /api/auth/me`
- `POST /api/admin/projects`、`PATCH /api/admin/projects/:id`、`POST /api/admin/projects/:id/publish`、`POST /api/admin/projects/:id/archive`、`GET /api/admin/projects`（requireAdmin，全部状态）
- `POST /api/records`、`GET /api/records`、`GET /api/records/:id`、`PATCH /api/records/:id`
- `GET /api/collisions`

## 4. 没有 Pi 之后：命令对照

| 原来在 Pi 里 | 现在（任何终端，仓库根目录） |
|---|---|
| `/approve N` | `node tools/approve.mjs N --by 你的名字`（**只能学生执行**，AI 不许代跑） |
| `/topic` | 把 `.pi/prompts/topic-full.md`（或 `.claude/skills/sd-topic/SKILL.md`）当提示词交给 AI |
| `/needs` + `/grill` | `.pi/prompts/grill-full.md` / `sd-needs/SKILL.md` |
| `/tdd` | `.pi/prompts/tdd.md` / `sd-tdd/SKILL.md` |
| `/gate` | `.claude/skills/sd-gate/SKILL.md`（只起草 A 区，不填 B、不签字、不写 src） |
| 自动记录 coding 轨迹 | Claude Code / Trae：启用各自 hooks（`.claude/settings.json`、`.trae/hooks.json`）自动记；**其他 AI（Codex/DSH/Cursor/WorkBuddy 等）用 `trace-log.mjs` 手记**：<br>`node tools/trace-log.mjs --iter N --who human --kind correction --text "..."`<br>`node tools/trace-log.mjs --iter N --who system --kind verify --cmd "pnpm verify" --result red` |
| 提交前门禁 | `git commit` 时 `.git/hooks/pre-commit` 自动跑 `gate-check` + `plan-check`；`--no-verify` 绕不过 CI |
| 验证 | `pnpm verify`（普通终端）；受限环境用 `pnpm exec vitest run --pool=threads` |

> ⚠️ 仍受硬规矩约束：写 `src/` 之前必须有本轮批准签字；AI 不许自己签字、不许填 B 区、不许发明 AC；先写测试看到红，红证据原文贴 `docs/iter-N/evidence.md`。

## 5. 给新 AI 的开场提示词（复制即用）

```
你在 C:\Users\15716\Documents\deepseek-harness\default-workspace\project-singularity 工作（仓库根就是 project-singularity）。
先读 HANDOFF.md 和 AGENTS.md（CLAUDE.md 相同）。本项目是"项目奇点"，5 轮迭代已全部完成，64 条测试全绿。
规则：写 src/ 前必须先有 docs/iter-N/gate.md 的学生批准签字（用 node tools/approve.mjs N --by 名字，你不得代签）；
先写测试看到红，把失败输出原文贴 docs/iter-N/evidence.md；一 AC 对一测试；不许改 PRD 需求。
你是没有 Pi 的 AI：你的操作（人改需求/纠偏、每次红绿验证）要用 node tools/trace-log.mjs --iter N ... 补记到 docs/trace/。
验证命令：pnpm exec vitest run --pool=threads（或普通终端 pnpm verify）；门禁：node tools/gate-check.mjs、node tools/plan-check.mjs。
下一步没有新迭代；如有新需求，先读 docs/整体迭代计划.md §4 岗位轮换和 §5 风险，按流程开下一轮。
```

## 6. 已知环境坑

- DSH 沙箱里 `vitest` 默认 forks worker 会 `spawn EPERM`，用 `--pool=threads`。
- PowerShell 控制台显示 UTF-8 文件可能乱码，读文档用 UTF-8（`Get-Content -Encoding UTF8`）或以 read 工具为准。
- `node tools/*.mjs` 在 Windows PowerShell 可用；带中文参数时直接写，不要加引号转义（如 `--by 毛崇涵`）。
- `.grill.json` 的 `phase: "topic"` 已过时（盘问早已完成），不影响门禁与测试。
