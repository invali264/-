# agent-notes · 第 2 组

## 第 5 轮 · 姓名：邱鹏龙

1. **我让 agent 做了什么**：查 AC-3.3 乐观锁的红绿证据，并写并发测试。
2. **它错在哪**：测"乐观锁"时跟我想的不同——它不是真开两个并行请求，而是两次顺序 `inject` 都带 `version=1`，靠第二个返回 409 来证明乐观锁生效。（证据：`tests/projects-concurrency.test.ts:40`）
3. **我怎么发现的**：跑变异时看到输出 `expected [200,409] to deeply equal [200,200]`，才明白它是用"第二个 409"验证，不是真并发。

## 第 5 轮 · 姓名：毛崇涵

1. **我让 agent 做了什么**：优化 AC-3.2 判据，别把研究记录 / 碰撞引擎卷进本轮范围。
2. **它错在哪**：给 B1 示例时把 `draft→archived` 说成"允许"，实际 A 区 AC-3.2 规定它是非法转换（409）。（证据：`docs/iter-05/gate.md:28`）
3. **我怎么发现的**：再看 `docs/iter-05/gate.md` 的 A1 时，发现示例那句和 A 区对不上。

**签字代跑说明**：第 5 轮我让 agent 代跑 `node tools/approve.mjs 5 --by 毛崇涵` 修正签字人名（原签字是"学生"）；B 区（B1/B2 逐条批注）是我自己审的。

## 第 6 轮 · 姓名：邱鹏龙

1. **我让 agent 做了什么**：按 AC-5.x 写碰撞引擎——4 条规则 + seed 轮换 + exclude 去重 + GET /api/collisions。
2. **它错在哪**：把"换一批"实现成"一次返回全部剩余（minus exclude）"，我原以为每次只返回一个批次、靠分页翻页。
3. **我怎么发现的**：看 `src/domain/collision.ts:141` 的 `collide`，发现没有分页参数，是"priority 排序 → seed 循环轮换 → exclude 过滤"，跟我预期的"每页 N 条"不一样。

## 第 6 轮 · 姓名：毛崇涵

1. **我让 agent 做了什么**：按 AC-4.x 写研究记录（创建/归属/去重/上限/冻结）+ ResearchRecord 实体。
2. **它错在哪**：一开始 A 区 AC-4.3 没写"同项目集无序比较"，我追问 [1,2] 和 [2,1] 算不算重复后，它才补进 Then。
3. **我怎么发现的**：审 `docs/iter-06/gate.md` 的 AC-4.3 时发现没写"无序"，确认后它才在 Then 补上"无序比较"，`src/app.ts` 的 `dedupKey` 里才排序再哈希。

## 第 7 轮 · 姓名：邱鹏龙

1. **我让 agent 做了什么**：按 AC-6.1 补错误契约回归——畸形 JSON 和非法 `evidenceStatus` 枚举都返回统一错误体 400、不露堆栈，并做变异验证。
2. **它错在哪**：一开始把所有异常都兜底成 500，连 Fastify 自己抛的畸形 JSON 400 也被吞成了 500；补枚举校验时又差点顺手把 `status` 也做成枚举，其实 `status` 该由状态机管。
3. **我怎么发现的**：跑 `tests/errors.test.ts` 看到 `expected 500 to be 400`，回去翻 `src/app.ts` 的 `setErrorHandler`；变异 1 把枚举校验改成 `if (false)` 后 AC-6.1 变红，才确认校验真的在起作用。（证据：`docs/iter-07/evidence.md`）

## 第 7 轮 · 姓名：毛崇涵

1. **我让 agent 做了什么**：按 AC-6.2 新增 `GET /api/admin/projects`（requireAdmin 守卫、返回全部状态、按 id 升序、不分页、忽略未知查询参数），写 `tests/admin-list.test.ts`。
2. **它错在哪**：我原以为管理员列表直接复用 `GET /api/projects` 加个身份判断就行，它却新开了一个 `/api/admin/projects` 端点——PRD 只写"管理员见全部"，没规定端点路径，是它自己定的设计决定。
3. **我怎么发现的**：审 `docs/iter-07/gate.md` 的 A1 时看到端点路径是它自己定的设计决定；做变异 2 去掉 `requireAdmin` 守卫后，AC-6.2 有 3 条变红（学生/未登录也能拿到列表），才确认守卫是必须的。（证据：`docs/iter-07/evidence.md` 变异 2）
