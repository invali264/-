# 迭代 07（R5）· 红绿证据

## 红证据（先写测试，看到红）

- 时间：2026-12-29 17:53
- 命令：`pnpm vitest run tests/admin-list.test.ts tests/errors.test.ts`
- 结果：红——5 个测试失败（`GET /api/admin/projects` 未实现 → 404/401；畸形 JSON → 500 而非 400；非法枚举 → 201 而非 400）

### 失败输出摘要（原文）

```text
 FAIL  tests/admin-list.test.ts > AC-6.2 > 管理员见全部 12 条
AssertionError: expected 404 to be 200
 FAIL  tests/admin-list.test.ts > AC-6.2 > 学生访问管理员列表 403、未登录 401
AssertionError: expected 404 to be 401
 FAIL  tests/errors.test.ts > AC-6.1 > 畸形 JSON → 400 统一错误体
AssertionError: expected 500 to be 400
 FAIL  tests/errors.test.ts > AC-6.1 > 非法枚举 evidenceStatus → 400 统一错误体
AssertionError: expected 201 to be 400

 Test Files  2 failed (2)
      Tests  5 failed | 4 passed (9)
```

> 红的原因符合预期：`GET /api/admin/projects` 端点未实现；畸形 JSON 被兜底 500 而非 400；`evidenceStatus` 未做枚举校验。

## 绿证据（实现后通过）

- 时间：2026-12-29 17:54
- 命令：`pnpm verify`（check + lint + test）
- 结果：绿——`Test Files 14 passed (14)`、`Tests 64 passed (64)`；类型检查与 lint 均通过

## 变异（反向验证）

**变异 1**：把 `evidenceStatus` 枚举校验改成 `if (false)`（不校验）
- 结果：**AC-6.1「非法枚举 evidenceStatus → 400」变红**（`1 failed`，非法值返回 201 而非 400），证明枚举校验真实有效
- 复原后：恢复全绿

**变异 2**：去掉 `GET /api/admin/projects` 的 `requireAdmin` 角色守卫
- 结果：**AC-6.2「管理员见全部 12 条」「学生 403 / 未登录 401」「未知参数忽略」变红**（`3 failed`，守卫去掉后 authUserId 为空、返回空列表），证明角色守卫真实有效
- 复原后：恢复全绿（`Tests 64 passed (64)`）

## 端到端走查（非 AC）

- 结论：主流程可从头走到尾——管理员建档 → 发布 → 学生浏览已发布 → 两两碰撞 → 写研究记录 → 管理员归档 → 管理员全量列表（12 条）。API 测试已覆盖各环节，无断裂。

<!-- ev AC-6.2 red 17:53 -->
<!-- ev AC-6.2 green 17:54 -->
<!-- ev AC-6.2 mutation 17:54 -->
<!-- ev AC-6.1 red 17:53 -->
<!-- ev AC-6.1 green 17:54 -->
<!-- ev AC-6.1 mutation 17:54 -->
