# 验收记录 · 第 6 轮（R4）

> 放 `docs/iter-06/acceptance-record.md`。这是作品质量 20% 的评分唯一依据。
> AC 与测试的对应关系已在闸门 A1 写好，这里只记"这条判了什么、证据在哪、谁负责"。

## 第 6 轮（2026-12-29）

| 验收标准 | 判定条件（抄闸门 A1 一句话） | 负责人 | 证据（测试文件 / 命令输出 / 提交） | 判定 | 验收员 |
|---|---|---|---|---|---|
| AC-4.1 | 创建研究记录 201、`userId`=本人、带 `collisionRuleId` 时服务端生成快照；缺 `question`/`hypothesis` → 400；`relatedProjectIds` 空或 >2 → 400；引用项目非 published/不存在 → 404 | 毛崇涵 | `tests/records-create.test.ts`（6 条，全绿） | ☑ 通过 | |
| AC-4.2 | 他人/管理员访问或修改 → 403；本人只能看/改自己的记录，且只能改四字段；改写关联项目/快照 → 400 | 毛崇涵 | `tests/records-permission.test.ts`（4 条，全绿） | ☑ 通过 | |
| AC-4.3 | 重复提交第二次 409 不建第二条、并发只一条；达 200 上限 409；归档项目已有记录 `PATCH` → 409 冻结、仍可读 | 毛崇涵 | `tests/records-dedup-limit.test.ts`（4 条，全绿）；变异 1（去无序比较）变红复原 | ☑ 通过 | |
| AC-5.1 | 两个 published → `prompts` ≥2 条、`collisionType` 互异，每条含 `ruleId`/`collisionType`/`question`/`evidence`；a=b、非法 id → 400，draft/archived → 404 | 邱鹏龙 | `tests/collisions.test.ts`（3 条，全绿） | ☑ 通过 | |
| AC-5.2 | 每条提示 `evidence` ≥1 项，每项含 `projectId`/`field`/`label`/`value` 可定位 | 邱鹏龙 | `tests/collisions-evidence.test.ts`（2 条，全绿） | ☑ 通过 | |
| AC-5.3 | 同 seed 两次结果一致；换 seed + exclude 不重复、首条不同；用尽返回 `prompts:[]` + `exhausted:true` | 邱鹏龙 | `tests/collisions-seed.test.ts`（3 条，全绿）；变异 2（忽略 seed/exclude）变红复原 | ☑ 通过 | |

> 判定只填 通过 / 未通过。

## 未通过 / 阻断项

（无）

## 本轮覆盖自检

- [x] 闸门 A 区每条 AC 都出现在本表（AC-4.1～AC-5.3，一条不漏）
- [x] 每条的证据指向真实测试文件（6 个测试文件）
- [x] `node tools/ac-coverage.mjs --iter 6` 全绿（输出：6 条 AC 都有测试、红绿证据齐、本轮有变异记录）
- [x] 负责人列两人都有（毛崇涵：AC-4.x 三条；邱鹏龙：AC-5.x 三条）

---

> 验收员（另一组）判通过后签字：________
