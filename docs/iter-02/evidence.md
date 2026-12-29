# 迭代 02（R1）· 红绿证据

## 红证据（先写测试，看到红）

- 时间：2026-12-28 20:44
- 命令：`pnpm test`
- 结果：红——2 个测试文件 failed，12 个测试全失败（业务规则未实现，表已由实体自动建好）

### 失败输出原文

```text
$ pnpm test
⎯⎯⎯⎯⎯⎯ Failed Tests 12 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/errors.test.ts > AC-6.1 统一错误体 @ac AC-6.1 > 未知路由返回 404 且是统一 JSON 错误体 @ac AC-6.1
AssertionError: expected 'Not Found' to have property "code"

 FAIL  tests/errors.test.ts > AC-6.1 统一错误体 @ac AC-6.1 > 不存在的 id 返回 404 统一错误体 @ac AC-6.1
AssertionError: expected 200 to be 404 // Object.is equality

 FAIL  tests/errors.test.ts > AC-6.1 统一错误体 @ac AC-6.1 > 格式非法的 id 返回 400 统一错误体 @ac AC-6.1
AssertionError: expected 500 to be 400 // Object.is equality

 FAIL  tests/projects.test.ts > AC-1.1 已发布档案列表筛选 @ac AC-1.1 > 列表只含 published，draft/archived 不出现 @ac AC-1.1
AssertionError: expected false to be true // Object.is equality

 FAIL  tests/projects.test.ts > AC-1.1 已发布档案列表筛选 @ac AC-1.1 > q 命中 title 或 summary @ac AC-1.1
AssertionError: expected false to be true // Object.is equality

 FAIL  tests/projects.test.ts > AC-1.1 已发布档案列表筛选 @ac AC-1.1 > 无结果返回空数组 @ac AC-1.1
AssertionError: expected [ { id: 1, …(7) }, …(5) ] to deeply equal []

 FAIL  tests/projects.test.ts > AC-1.2 详情与证据缺口 @ac AC-1.2 > published 详情返回字段与 gaps 数组 @ac AC-1.2
AssertionError: expected false to be true // Object.is equality

 FAIL  tests/projects.test.ts > AC-1.2 详情与证据缺口 @ac AC-1.2 > sources 为空 → gap「缺少可复核来源」 @ac AC-1.2
AssertionError: the given combination of arguments (undefined and string) is invalid for this assertion.

 FAIL  tests/projects.test.ts > AC-1.2 详情与证据缺口 @ac AC-1.2 > evidenceStatus=assumption → gap「仍是假设」 @ac AC-1.2
AssertionError: the given combination of arguments (undefined and string) is invalid for this assertion.

 FAIL  tests/projects.test.ts > AC-1.2 详情与证据缺口 @ac AC-1.2 > nextStep 为空 → gap「缺少下一步验证动作」 @ac AC-1.2
AssertionError: the given combination of arguments (undefined and string) is invalid for this assertion.

 FAIL  tests/projects.test.ts > AC-1.2 详情与证据缺口 @ac AC-1.2 > draft 详情 404 @ac AC-1.2
AssertionError: expected 200 to be 404 // Object.is equality

 FAIL  tests/projects.test.ts > AC-1.2 详情与证据缺口 @ac AC-1.2 > archived 详情 404 @ac AC-1.2
AssertionError: expected 200 to be 404 // Object.is equality

 Test Files  2 failed (2)
      Tests  12 failed (12)
```

> 红的原因符合预期：占位路由只返回原始数据——列表没过滤 published（draft/archived 泄漏）、详情没算 gaps、draft/archived 没 404、统一错误体没实现。**红来自业务规则不成立，不是"表不存在"。**

## 绿证据（实现后通过）

- 时间：2026-12-28 20:46
- 命令：`pnpm test`
- 结果：绿——`Test Files 2 passed (2)`、`Tests 12 passed (12)`
- `pnpm verify`（check + lint + test）整体通过。

## 变异（反向验证）

- 变异：把列表查询的 published 过滤去掉（`repo.find({ where: { status: 'published' } })` → `repo.find()`）
- 结果：**AC-1.1「列表只含 published，draft/archived 不出现」变红**（`1 failed | 11 passed`），证明该断言确实守住了 published 过滤规则，不是空断言
- 复原后：`Tests 12 passed (12)` 恢复全绿

<!-- ev AC-1.1 red 20:44 -->
<!-- ev AC-1.1 green 20:46 -->
<!-- ev AC-1.1 mutation 20:47 -->
<!-- ev AC-1.2 red 20:44 -->
<!-- ev AC-1.2 green 20:46 -->
<!-- ev AC-6.1 red 20:44 -->
<!-- ev AC-6.1 green 20:46 -->
