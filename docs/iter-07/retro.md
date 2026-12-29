# retro.md · 第 7 轮复盘

## 第 7 轮（2026-12-29）

- **卡在哪 / 怎么解**：错误契约兜底统一返回 500，把 Fastify 的 4xx 解析错误（畸形 JSON 等）也映射成了 500。解法：`setErrorHandler` 按 `err.statusCode` 保留 400–499 状态码，统一错误体、不露堆栈；枚举只看 `evidenceStatus` 三值，`status` 交由状态机。证据：`src/app.ts` 的 `setErrorHandler` 与 `EVIDENCE_STATUSES` 校验；变异 1（去枚举校验）AC-6.1 变红前红后绿。

- **代价**：R5 是整合轮，不开新用户故事；分页、管理员编辑学生记录、碰撞反馈统计、记录删除、E2E 自动化框架都砍掉——系统仍为一次性全量列表、无浏览器端到端测试，验收只靠 API 测试 + 人工主流程走查。

- **下轮候选**：5 轮已完结，无下一轮；若继续：① 端到端自动化（Playwright/Cypress）覆盖"建档→发布→碰撞→记录→归档"主流程；② 把"非 Pi agent 的 trace 补记流程"固化进交接文档（HANDOFF.md 已写）。
