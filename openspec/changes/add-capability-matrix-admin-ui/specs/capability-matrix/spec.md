## ADDED Requirements

### Requirement: 能力矩阵解析
系统 SHALL 维护一组能力键（例如 `chat.pure`, `memory.lite`, `memory.memos`, `fate.tint`, `worldline.soft`, `worldline.hard`），并通过 CapabilityResolver 生成会话可用的 FeatureFlags。

#### Scenario: 合并覆盖
- **GIVEN** Global/Plan/User/Role 四层 CapabilityOverride（scopeType, scopeId, capabilityKey, enabled）
- **WHEN** 解析用户/角色能力
- **THEN** 依优先级 Global < Plan < User < Role 依次应用，enabled=true 加入能力，enabled=false 移除能力
- **AND** 若包含 `memory.memos` 则自动包含 `memory.lite`
- **AND** 若包含 `worldline.hard` 则忽略 `worldline.soft`

### Requirement: 能力默认集
系统 SHALL 为未配置用户/角色提供默认能力集：至少包含 `chat.pure` 与 `memory.lite`。

#### Scenario: 默认路径
- **WHEN** CapabilityOverride 为空且无套餐绑定
- **THEN** 解析结果包含 `chat.pure` 与 `memory.lite`
- **AND** 不包含 memos/命理/世界线能力

### Requirement: 能力后台 API
系统 SHALL 暴露受保护的 Admin Capabilities API 以管理能力定义与覆盖。

#### Scenario: 读取能力定义
- **WHEN** 调用 `GET /api/admin/capabilities/defs` 携带正确的 `X-Admin-Token`
- **THEN** 返回全部能力键的 key/name/description/tier

#### Scenario: 查询/写入覆盖
- **WHEN** 调用 `GET /api/admin/capabilities/overrides` 携带 scopeType/scopeId
- **THEN** 返回该 scope 的覆盖列表
- **WHEN** 调用 `POST /api/admin/capabilities/overrides/batch_upsert` 携带 scopeType/scopeId/items(capabilityKey,enabled,meta?)
- **THEN** 按唯一约束 upsert 覆盖记录并返回结果

#### Scenario: 解析能力
- **WHEN** 调用 `GET /api/admin/capabilities/resolve?userId=..&roleId=..`
- **THEN** 返回解析后的 capability_set，遵循合并/依赖规则

### Requirement: 套餐与用户绑定
系统 SHALL 支持 Plan 定义与用户套餐绑定，用于能力解析。

#### Scenario: 套餐管理
- **WHEN** 调用 `POST /api/admin/capabilities/plans` 提交唯一 code/name
- **THEN** 创建套餐
- **WHEN** 调用 `POST /api/admin/capabilities/user-plan` 提交 userId/planId
- **THEN** 绑定或更新用户套餐，后续解析使用其 Plan 覆盖

### Requirement: 管理前端
系统 SHALL 提供 `/admin/capabilities` 管理页以可视化配置能力。

#### Scenario: 选择与编辑
- **WHEN** 在页面选择 scopeType (GLOBAL/PLAN/USER/ROLE) 并选择具体对象（含用户/角色列表、套餐列表）
- **THEN** 展示能力列表（开/关两态），可勾选后保存触发 batch_upsert
- **AND** 当 scopeType 为 USER/ROLE 时，展示解析后的最终能力集供校验

### Requirement: 用户唯一昵称
系统 SHALL 在新用户注册时要求提供唯一昵称，否则拒绝创建。

#### Scenario: 重复昵称
- **WHEN** 注册请求的 nickname 已存在
- **THEN** 返回 409/错误提示，不创建用户
- **AND** 登录页需包含昵称输入，提交到登录/注册接口

## MODIFIED Requirements

### Requirement: Lite 记忆写入
系统 SHALL 在 LiteMemory 写 EmotionLog/FactCandidate 时显式写入 userId/roleId 并保证 tags 为 JSON array。

#### Scenario: 规则写入成功
- **GIVEN** 最新用户消息文本
- **WHEN** LiteMemoryEngine 记录情绪与事实
- **THEN** emotionlog/factcandidate 记录包含 userId (必填)、roleId（可空）、tags 为数组，写入失败需打印告警而不阻塞主流程
