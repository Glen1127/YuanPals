# Change: 引入能力矩阵与可配置后台（Admin Capabilities）

## Why
- 现有能力开关分散在代码里，无法按用户/角色/套餐动态配置，运营与商业化落地困难。
- 需要用最小侵入的方式把 Pure/Lite/MemOS/命理/世界线的能力矩阵固化为可配置资产，并提供后台管理页。

## What Changes
- 新增 Capability Matrix 概念与 CapabilityResolver：统一合并 Global → Plan → User → Role 四层覆盖，输出 FeatureFlags 驱动 Pipeline/Provider。
- 新增 Prisma 模型（Plan、UserPlan、CapabilityOverride、EmotionLog、FactCandidate）及迁移，配套 Lite Memory。
- 后端新增 Admin Capabilities API（带 token 验证）：能力定义、覆盖查询/写入、套餐管理、用户/角色列表、能力解析。
- 前端新增 `/admin/capabilities` 管理页：可选择 scope、浏览用户/角色/套餐、编辑能力开关、查看解析结果。
- 登录/注册要求唯一昵称；后台用户列表支持选择实际用户。

## Impact
- Specs: 新增能力矩阵/后台配置相关要求。
- Code: capability_resolver.py, feature_flags.py, admin_capabilities routes, capability_defs, memory provider/LiteMemory, Prisma schema & migrations, frontend admin page & login.
