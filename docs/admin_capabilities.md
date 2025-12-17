# Admin 能力配置指南

## 模型
- Plan: 套餐定义（code/name）
- UserPlan: 用户绑定套餐
- CapabilityOverride: 覆盖表，作用域 scopeType/scopeId + capabilityKey + enabled + meta
- 作用域优先级：GLOBAL < PLAN < USER < ROLE

## 能力键（节选）
- chat.pure
- memory.lite
- memory.memos
- fate.tint
- worldline.soft
- worldline.hard

## API（需 X-Admin-Token）
- GET `/api/admin/capabilities/defs` 获取静态能力定义
- GET `/api/admin/capabilities/overrides?scopeType=USER&scopeId=<uid>` 获取覆盖
- POST `/api/admin/capabilities/overrides/upsert` 单条 upsert
- POST `/api/admin/capabilities/overrides/batch_upsert` 批量 upsert
- GET `/api/admin/capabilities/resolve?userId=...&roleId=...` 查看解析后的能力集
- GET `/api/admin/plans`，POST `/api/admin/plans` 创建套餐；POST `/api/admin/user-plan` 绑定用户套餐
- GET `/api/admin/capabilities/users?query=...&take=...` 搜索用户（含角色/套餐）

curl 示例：
```bash
curl -H "X-Admin-Token: $ADMIN_TOKEN" "http://127.0.0.1:5000/api/admin/capabilities/resolve?userId=UID&roleId=RID"
```

## 前端页面
- 访问 `/admin/capabilities`
- Scope 选择 GLOBAL/PLAN/USER/ROLE + scopeId，支持用户搜索快速选择
- 点击能力卡片切换开/关，保存即 upsert 覆盖，立即生效
- USER/ROLE 时可查看解析结果能力集；可创建 Plan 并绑定用户
- 在前端 .env 设置 `NEXT_PUBLIC_ADMIN_TOKEN` 以附加管理 token

## 解析规则
- 基础：{chat.pure, memory.lite}
- 覆盖按优先级叠加，enabled=true 加入，false 移除
- 依赖：memory.memos 自动包含 memory.lite；worldline.hard 包含 worldline.soft

## 操作顺序
1) 迁移 DB：`python3 -m prisma migrate dev --name add_capability_admin --schema prisma/schema.prisma` 然后 `python3 -m prisma generate --schema prisma/schema.prisma`
2) 配置 ADMIN_TOKEN，启动后端/前端
3) 在 /admin/capabilities 配置覆盖并验证解析结果
