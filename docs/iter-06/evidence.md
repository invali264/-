# 迭代 06（R4）· 红绿证据

## 红证据（先写测试，看到红）

- 时间：2026-12-29 17:35
- 命令：`pnpm vitest run tests/records-*.test.ts tests/collisions*.test.ts`
- 结果：红——R4 的 6 个新测试文件 21 个测试失败（记录端点与碰撞端点均未实现 → 404），1 个通过（"引用项目不存在 → 404"恰好撞上路由未实现）

### 失败输出摘要（原文）

```text
 ❯ tests/records-create.test.ts (6 tests | 5 failed)
 ❯ tests/records-permission.test.ts (4 tests | 4 failed)
 ❯ tests/records-dedup-limit.test.ts (4 tests | 4 failed)
 ❯ tests/collisions.test.ts (3 tests | 3 failed)
 ❯ tests/collisions-evidence.test.ts (2 tests | 2 failed)
 ❯ tests/collisions-seed.test.ts (3 tests | 3 failed)

 FAIL  tests/records-create.test.ts > AC-4.1 > 学生创建记录成功
AssertionError: expected 404 to be 201
 FAIL  tests/collisions.test.ts > AC-5.1 > 两个 published 项目 → ≥2 条不同 collisionType
AssertionError: expected 404 to be 200
 FAIL  tests/records-dedup-limit.test.ts > AC-4.3 > 重复提交完全相同
AssertionError: expected 404 to be 201
 ...

 Test Files  6 failed (6)
      Tests  21 failed | 1 passed (22)
```

> 红的原因符合预期：`ResearchRecord` 实体、`GET /api/collisions`、`POST/GET/PATCH /api/records` 都未实现 → 404。

## 绿证据（实现后通过）

- 时间：2026-12-29 17:37
- 命令：`pnpm verify`（check + lint + test）
- 结果：绿——`Test Files 13 passed (13)`、`Tests 58 passed (58)`；类型检查与 lint 均通过

## 变异（反向验证）

**变异 1**：去掉去重键的"无序比较"（`relatedProjectIds` 不排序直接进哈希）
- 结果：**AC-4.3「同项目集无序比较：[1,2] 与 [2,1] 算重复」变红**（`1 failed`，第二次提交成功建出第二条），证明无序比较真实有效
- 复原后：恢复全绿

**变异 2**：碰撞忽略 `seed` 轮换与 `exclude` 去重（直接返回全量模板）
- 结果：**AC-5.3「换 seed + exclude 首个 ruleId 不重复」「规则用尽 exhausted」变红**（`2 failed`），证明确定性轮换真实有效
- 复原后：恢复全绿（`Tests 58 passed (58)`）

<!-- ev AC-4.1 red 17:35 -->
<!-- ev AC-4.1 green 17:37 -->
<!-- ev AC-4.2 red 17:35 -->
<!-- ev AC-4.2 green 17:37 -->
<!-- ev AC-4.3 red 17:35 -->
<!-- ev AC-4.3 green 17:37 -->
<!-- ev AC-4.3 mutation 17:38 -->
<!-- ev AC-5.1 red 17:35 -->
<!-- ev AC-5.1 green 17:37 -->
<!-- ev AC-5.2 red 17:35 -->
<!-- ev AC-5.2 green 17:37 -->
<!-- ev AC-5.3 red 17:35 -->
<!-- ev AC-5.3 green 17:37 -->
<!-- ev AC-5.3 mutation 17:38 -->
