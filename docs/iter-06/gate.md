# 迭代 06（R4）· 判据闸门

> **不是任务分解表。** 在 AI 动手写代码之前，把"这一轮做完了怎么判"写死，并经学生逐条审核同意。
> A 区由 **AI 按模板起草**；B 区由**学生逐条批注并签字**。AI 不得填 B 区、不得自行签署批准。

---

## A · AI 起草（学生只读，不许替它写）

### A0 本轮取自哪些用户故事

只引用 PRD 里已有的用户故事（`US-n`）及其场景编号（`AC-n.m`），不发明新条目。

- **US-4（学生研究记录）** → 本轮取 **AC-4.1（创建研究记录含快照）**、**AC-4.2（记录归属与越权）**、**AC-4.3（重复去重 + 上限 200 + 归档冻结）**
- **US-5（灵感碰撞引擎）** → 本轮取 **AC-5.1（两项目规则碰撞）**、**AC-5.2（碰撞依据可追溯）**、**AC-5.3（确定性与轮换）**

> 本轮新增**第二个核心业务实体 `ResearchRecord`**，并给 `Project` 补 `problem`/`solution`/`scenario`/`opportunity` 四字段（碰撞规则必需）、种子从 6 条扩到 12 条（9 published / 2 draft / 1 archived，**保留现有 id 1–6 不动**，新增 7–12）。
> 碰撞是**纯只读**：不建 `Collision` 实体、不建表、4 条规则是 TS 常量；`GET /api/collisions` 不写库。
> **本轮无管理员审阅**（AC-6.2 的一半后置 R5）：管理员访问任何记录接口 → 403。
> 归档冻结口径：归档项目**新建**记录 → 404（归 AC-4.1）；归档项目**已有**记录仍可读、`PATCH` → 409 `RECORD_FROZEN_BY_ARCHIVED_PROJECT`（按 PRD §6.7 折进 AC-4.3）。
> **测试路径约定**：A1 里的 `测试` 是**计划路径**（签字后按此建文件、写 `@ac` 标记；ac-coverage 只核"文件存在 + 有 `@ac` 标记"，不核行号）。

### A1 判据（一个场景一段）

#### AC-4.1　创建研究记录（含快照）

- **类型**：正常
- **Given**：学生已登录；库中存在至少 1 个已发布项目
- **When**：在 1–2 个已发布项目上创建记录（body 带 `question`/`hypothesis`/`basis`/`validationPlan`/`relatedProjectIds`，可带 `collisionRuleId`）
- **Then**：创建成功 201、`userId` = 当前学生；带 `collisionRuleId` 时服务端按该规则 + 两个项目当前字段生成 `collisionSnapshot`（提示文案、依据字段值、两项目当时 `version`）；缺 `question`/`hypothesis` → 400；`relatedProjectIds` 为空或 >2 → 400；其中任一项目非 `published`/不存在 → 404
- **级别**：L2
- **测试**：`tests/records-create.test.ts:6`

#### AC-4.2　记录归属与越权

- **类型**：分支
- **Given**：学生 A 有一条记录；学生 B、管理员各自登录
- **When**：B 或管理员查看/修改 A 的记录；A 查看/修改自己的记录
- **Then**：B、管理员 → 403；A 只能看/改自己的记录，且只能改 `question`/`hypothesis`/`basis`/`validationPlan` 四字段；试图改写 `relatedProjectIds`/`collisionRuleId`/`collisionSnapshot` → 400（快照只读）
- **级别**：L2
- **测试**：`tests/records-permission.test.ts:6`

#### AC-4.3　重复去重 + 上限 200 + 归档冻结

- **类型**：边界
- **Given**：学生已有某条记录；或该学生记录数已达 200；或某记录引用了已归档项目
- **When**：再次提交规范化后完全相同（同学生、同项目集、同 `question`/`hypothesis`）；或提交第 201 条；或 `PATCH` 一条引用已归档项目的记录
- **Then**：重复提交第二次被拒、不建第二条（同学生 + 同项目集按**无序**比较 + 同 `question`/`hypothesis` 算重复，`[5,6]` 与 `[6,5]` 视为同一项目集），并发双击只成功一条（`dedup_key` 唯一约束原子保证）；达 200 上限被拒、不创建；归档项目已有记录 `PATCH` → 409 `RECORD_FROZEN_BY_ARCHIVED_PROJECT`、内容不变、仍可读
- **级别**：L3
- **测试**：`tests/records-dedup-limit.test.ts:6`

#### AC-5.1　两项目规则碰撞

- **类型**：分支
- **Given**：两个不同且均为 `published` 的项目（a、b）
- **When**：请求 `GET /api/collisions?a=:idA&b=:idB&seed=0`
- **Then**：返回 200，必需字段齐全时 `prompts` ≥2 条、`collisionType` 互不相同，每条含 `ruleId`/`collisionType`/`question`/`evidence`；缺必需字段的规则不出现；a=b、非法 id、draft/archived → 400/404
- **级别**：L2
- **测试**：`tests/collisions.test.ts:6`

#### AC-5.2　碰撞依据可追溯

- **类型**：正常
- **Given**：一条碰撞提示
- **When**：查看其 `evidence`
- **Then**：每条提示 `evidence` ≥1 项，每项含 `projectId`/`field`/`label`/`value`，可定位到对应项目字段；`question` 由模板 + 字段值确定性拼出、`ruleId` 可追溯
- **级别**：L2
- **测试**：`tests/collisions-evidence.test.ts:6`

#### AC-5.3　确定性与轮换

- **类型**：分支
- **Given**：同一项目对 + 同 `seed`
- **When**：两次请求；或 `seed` 变化 + `exclude` 带已展示 `ruleId`；或规则用尽
- **Then**：同 `seed` 两次结果 JSON 完全一致；换 `seed` 后返回的 `ruleId` 不与 `exclude` 重复；规则用尽返回 `prompts: []` 且 `exhausted: true`
- **级别**：L2
- **测试**：`tests/collisions-seed.test.ts:6`

### A2 本轮不做什么

| 砍掉的 | 谁的什么需求这轮没被满足 |
|---|---|
| 管理员审阅学生记录（AC-6.2 的一半） | 管理员仍不能查看/编辑学生记录，记录接口对 admin 一律 403；R5 收尾 |
| 记录删除/软删除 | 学生写错记录不能删，只能改四个可改字段；PRD 已定"记录不可删" |
| 碰撞"不相关"反馈与统计 | 学生无法反馈某条提示没用，首版用记录里的 `collisionRuleId` 反推；需第三张表，后置 |
| 碰撞评分公式（S 公式）、三项目碰撞、管理员编辑规则模板 | 碰撞只有 4 条固定模板 + priority 排序，不做加权评分；规则不可后台改 |
| 记录版本历史/回滚 | 快照是"思考依据快照"不是版本历史；并发点仍只在 `Project.version`，不在记录上 |

### A2b 新增场景申请（默认留空）

| 想补的情况 | 为什么 PRD 当时没想到 | 建议编号 | 学生确认（是/否） |
|---|---|---|---|
| （无） | | | |

### A3 反向验证（变异）

- 把 `ResearchRecord.dedup_key` 的唯一约束去掉（或去掉"规范化后再比较"）→ **AC-4.3 应变红**（重复提交建出第二条 / 并发双击建出两条）。
- 把碰撞轮换里对 `seed`/`exclude` 的处理去掉（始终返回全量模板）→ **AC-5.3 应变红**（`exclude` 里的 `ruleId` 又出现、`exhausted` 永不为 true）。
- 把记录归属校验去掉（`userId` 不参与过滤）→ **AC-4.2 应变红**（学生 B 能改 A 的记录）。

---

## B · 学生审核（AI 不许填这一区）

### B1 逐条批注（改过的写段式，没改的写一行）

   - B-AC-4.1 已核对，无改动（2026-12-29）
   - B-AC-4.2 已核对，无改动（2026-12-29）
   - B-AC-4.3 已核对，无改动（2026-12-29）
   - B-AC-5.1 已核对，无改动（2026-12-29）
   - B-AC-5.2 已核对，无改动（2026-12-29）
   - B-AC-5.3 已核对，无改动（2026-12-29）

### B2 本轮我的判断

- AI 最可能脑补的一处是：把记录接口拆成 POST /api/records、GET /api/records、GET /api/records/:id、PATCH /api/records/:id 四个端点。我的
 PRD 只写了"创建/查看/编辑自己的研究记录"这个能力，没规定端点怎么拆。拆四个是设计决定，不是 AC 要求
- 逐条核对后确认 AI 是否脑补及理由：确认未脑补，拆四个端点我同意，这是实现细节不是 PRD 外新需求
- 范围决定：AC-5.3 全做 / 后置 R5：全做，因为碰撞"确定性 + 轮换"是这套引擎的卖点，砍了演示时说不清"为什么同 seed
    稳定"

### B3 批准

> 这一行只能由学生在 pi 里输 `/approve` 生成，AI 自己写出来无效。

<!-- gate-approval: 由 /approve 命令写入，学生勿手动编辑 -->

---

## 开工前自检（学生做，AI 只读）

- [ ] A1 每个场景都是独立一段、六行齐全
- [ ] A1 每条 Then 都是机器能判的，没有 L1 混进来
- [ ] A1 每条都指到了测试文件
- [ ] A2 每一行都写了"谁的什么需求没被满足"
- [ ] A3 写了变异方法和预期变红的场景编号
- [ ] B1 每个 `B-AC-n.m` 都有判断与理由，不是清一色"同意"
- [ ] B2 写清了 AI 可能脑补的一处 + 范围决定
- [ ] 批准标记存在，且与 A 区内容匹配（改过 A 区就要重新 `/approve`）

<!-- gate-approval v1 h:1e01a40e4cdf1b48 t:2026-12-29 17:40 by:毛崇涵 -->
