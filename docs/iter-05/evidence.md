# 迭代 05（R3）· 红绿证据

## 红证据（先写测试，看到红）

- 时间：2026-12-29 16:39
- 命令：`pnpm vitest run tests/projects-admin-edit.test.ts tests/projects-concurrency.test.ts`
- 结果：红——R3 的 2 个新测试文件 14 个测试全失败（端点未实现，全部 404）

### 失败输出原文

```text
 RUN  v5.1.2 C:/Users/15716/Documents/deepseek-harness/default-workspace/project-singularity

 ❯ tests/projects-concurrency.test.ts (2 tests | 2 failed) 232ms
   ❯ AC-3.3 乐观锁并发编辑 @ac AC-3.3 (2)
     × 两个管理员同 version=1 编辑：恰好一个成功、一个 409、version 只 +1、无半更新 @ac AC-3.3 173ms
     × 两个管理员同 version=1 发布：恰好一个成功、一个 409 @ac AC-3.3 58ms
 ❯ tests/projects-admin-edit.test.ts (12 tests | 12 failed) 442ms
   ❯ AC-3.2 编辑/发布/归档 @ac AC-3.2 (12)
     × 编辑 draft 项目：字段更新、version+1、status 不变 @ac AC-3.2 147ms
     × 发布 draft 项目：status=published、version+1、学生列表可见 @ac AC-3.2 31ms
     × 归档 published 项目：status=archived、学生列表与详情不可见 @ac AC-3.2 31ms
     × 非法转换：draft 直接归档 → 409 @ac AC-3.2 30ms
     × 非法转换：重复发布 → 409 @ac AC-3.2 33ms
     × 非法转换：归档 archived 项目 → 409 @ac AC-3.2 29ms
     × 非法转换：发布 archived 项目 → 409 @ac AC-3.2 28ms
     × 编辑 archived 项目 → 409 只读 @ac AC-3.2 27ms
     × 编辑缺 title → 400 整单拒绝 @ac AC-3.2 27ms
     × 编辑 sources 超 10 条 → 400 整单拒绝 @ac AC-3.2 27ms
     × 编辑带错误 version → 409 VERSION_CONFLICT @ac AC-3.2 27ms
     × 未登录编辑 401、学生编辑 403 @ac AC-3.2 3ms

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ Failed Tests 14 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/projects-admin-edit.test.ts > AC-3.2 编辑/发布/归档 @ac AC-3.2 > 编辑 draft 项目：字段更新、version+1、status 不变 @ac AC-3.2
AssertionError: expected 404 to be 200 // Object.is equality

 FAIL  tests/projects-admin-edit.test.ts > AC-3.2 编辑/发布/归档 @ac AC-3.2 > 发布 draft 项目：status=published、version+1、学生列表可见 @ac AC-3.2
AssertionError: expected 404 to be 200 // Object.is equality

 FAIL  tests/projects-concurrency.test.ts > AC-3.3 乐观锁并发编辑 @ac AC-3.3 > 两个管理员同 version=1 编辑：恰好一个成功、一个 409、version 只 +1、无半更新 @ac AC-3.3
AssertionError: expected [ 404, 404 ] to deeply equal [ 200, 409 ]

 FAIL  tests/projects-concurrency.test.ts > AC-3.3 乐观锁并发编辑 @ac AC-3.3 > 两个管理员同 version=1 发布：恰好一个成功、一个 409 @ac AC-3.3
AssertionError: expected [ 404, 404 ] to deeply equal [ 200, 409 ]

 Test Files  2 failed (2)
      Tests  14 failed (14)
```

> 红的原因符合预期：PATCH /api/admin/projects/:id、POST .../publish、POST .../archive 三个端点都未实现，路由不存在 → 404。

## 绿证据（实现后通过）

- 时间：2026-12-29 16:41
- 命令：`pnpm verify`（check + lint + test）
- 结果：绿——`Test Files 7 passed (7)`、`Tests 36 passed (36)`；类型检查与 lint 均通过

## 变异（反向验证）

**变异 1**：把编辑端点乐观锁的 `WHERE version = :version` 去掉（改成无条件更新）
- 结果：**AC-3.3「两个管理员同 version=1 编辑」变红**（`expected [200,409] to deeply equal`，实际收到 `[200,200]`——两个请求都成功、后写覆盖先写），证明乐观锁测试真实有效
- 复原后：恢复全绿

**变异 2**：把发布端点的状态机守卫 `status = 'draft'` 去掉（允许 archived 再发布）
- 结果：**AC-3.2「发布 archived 项目 → 409」「重复发布 → 409」变红**（实际 `200` 而非 `409`——已归档项目被重新发布、学生又可见），证明状态机守卫测试真实有效
- 复原后：恢复全绿（`Tests 36 passed (36)`）

<!-- ev AC-3.2 red 16:39 -->
<!-- ev AC-3.2 green 16:41 -->
<!-- ev AC-3.2 mutation 16:42 -->
<!-- ev AC-3.3 red 16:39 -->
<!-- ev AC-3.3 green 16:41 -->
<!-- ev AC-3.3 mutation 16:42 -->
