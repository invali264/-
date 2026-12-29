# 迭代 03（R2）· 红绿证据

## 红证据（先写测试，看到红）

- 时间：2026-12-28 21:09
- 命令：`pnpm test`
- 结果：红——R2 的 3 个新测试文件 failed，10 个测试失败；R1 的 12 个测试保持绿（`3 failed | 2 passed`，`10 failed | 12 passed`）

### 失败输出原文

```text
$ pnpm test
⎯⎯⎯⎯⎯⎯ Failed Tests 10 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/auth.test.ts > AC-2.1 登录/登出 > 正确凭据登录获会话、me 返回角色
AssertionError: expected 501 to be 200 // Object.is equality

 FAIL  tests/auth.test.ts > AC-2.1 登录/登出 > 错误凭据 401
AssertionError: expected 501 to be 401 // Object.is equality

 FAIL  tests/auth.test.ts > AC-2.1 登录/登出 > 登出后 me 401
AssertionError: expected 501 to be 200 // Object.is equality

 FAIL  tests/permission.test.ts > AC-2.2 越权被拒 + 鉴权先于存在性 > 未登录访问管理接口 401
AssertionError: expected 501 to be 401 // Object.is equality

 FAIL  tests/permission.test.ts > AC-2.2 越权被拒 + 鉴权先于存在性 > 学生访问管理接口 403
AssertionError: expected 501 to be 403 // Object.is equality

 FAIL  tests/permission.test.ts > AC-2.2 越权被拒 + 鉴权先于存在性 > 鉴权先于存在性：未登录 + 畸形 body 仍 401
AssertionError: expected 500 to be 401 // Object.is equality

 FAIL  tests/projects-admin.test.ts > AC-3.1 管理员建档 > 建档成功 status=draft version=1 createdBy
AssertionError: expected 501 to be 201 // Object.is equality

 FAIL  tests/projects-admin.test.ts > AC-3.1 管理员建档 > 缺 title/summary/evidenceStatus → 400
AssertionError: expected 501 to be 400 // Object.is equality

 FAIL  tests/projects-admin.test.ts > AC-3.1 管理员建档 > sources 超过 10 条 → 400
AssertionError: expected 501 to be 400 // Object.is equality

 FAIL  tests/projects-admin.test.ts > AC-3.1 管理员建档 > sources 0 条合法（201）
AssertionError: expected 501 to be 201 // Object.is equality

 Test Files  3 failed | 2 passed (5)
      Tests  10 failed | 12 passed (22)
```

> 红的原因符合预期：R2 的登录/登出/me、角色守卫、管理员建档都是占位路由（返回 501），业务规则未实现；R1 已实现的部分保持绿。

## 绿证据（实现后通过）

- 时间：2026-12-28 21:13
- 命令：`pnpm test`
- 结果：绿——`Test Files 5 passed (5)`、`Tests 22 passed (22)`；`pnpm verify`（check + lint + test）整体通过

## 变异（反向验证）

- 变异：把管理员建档的角色守卫去掉（`user.role !== 'admin'` → `!user`），student 也能建档
- 结果：**AC-2.2「学生访问管理接口 403」变红**（`1 failed | 21 passed`），证明角色守卫测试真实有效、不是空断言
- 复原后：`Tests 22 passed (22)` 恢复全绿

<!-- ev AC-2.1 red 21:09 -->
<!-- ev AC-2.1 green 21:13 -->
<!-- ev AC-2.2 red 21:09 -->
<!-- ev AC-2.2 green 21:13 -->
<!-- ev AC-2.2 mutation 21:14 -->
<!-- ev AC-3.1 red 21:09 -->
<!-- ev AC-3.1 green 21:13 -->
