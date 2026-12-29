# 验收记录 · 第 5 轮（R3）

> 放 `docs/iter-05/acceptance-record.md`。这是作品质量 20% 的评分唯一依据。
> AC 与测试的对应关系已在闸门 A1 写好，这里只记"这条判了什么、证据在哪、谁负责"。

## 第 5 轮（2026-12-29）

| 验收标准 | 判定条件（抄闸门 A1 一句话） | 负责人 | 证据（测试文件 / 命令输出 / 提交） | 判定 | 验收员 |
|---|---|---|---|---|---|
| AC-3.2 | 编辑/发布/归档成功则 `version` 每次 +1、字段或 `status` 更新；发布后学生可见、归档后学生不可见；非法状态转换（draft→archived、重复发布/归档、archived 再发布、archived 再编辑）→ 409 库无变化；缺 title/summary/evidenceStatus 或 sources>10 → 400 整单拒绝、不部分更新 | 毛崇涵 | `tests/projects-admin-edit.test.ts`（12 条断言，全绿）；`pnpm verify` 通过 | ☑ 通过 | |
| AC-3.3 | 两个管理员同 `version=1` 并发编辑同一项目：恰好一个成功（200、`version`→2）、一个被拒（409 `VERSION_CONFLICT`）；最终库中 `version=2` 且只 +1；被拒请求不改变任何字段（无半更新） | 邱鹏龙 | `tests/projects-concurrency.test.ts`（2 条断言，全绿）；变异 1（去掉 `WHERE version`）该测试变红后复原 | ☑ 通过 | |

> 判定只填 通过 / 未通过。

## 未通过 / 阻断项

（无）

## 本轮覆盖自检

- [x] 闸门 A 区每条 AC 都出现在本表（AC-3.2、AC-3.3，一条不漏）
- [x] 每条的证据指向真实测试文件（`tests/projects-admin-edit.test.ts`、`tests/projects-concurrency.test.ts`）
- [x] `node tools/ac-coverage.mjs --iter 5` 全绿（输出：2 条 AC 都有测试、红绿证据齐、本轮有变异记录）
- [x] 负责人列两人都有（毛崇涵 / 邱鹏龙，各一条 AC）

---

> 验收员（另一组）判通过后签字：________
