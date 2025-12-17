# MemOS Integration (YuanPals Memory Subsystem)

YuanPals 使用 MemOS 作为事实、情绪、偏好、未来事件的抽取与结构化存储引擎。

## 行为定义

1. 对话写入
   - 每轮用户与 YuanPals 的对话（包含世界线相关对话）通过 `/product/add` 写入 MemOS。
   - MemOS 负责抽取：
     - 事实（fact）
     - 情绪（emotion）
     - 偏好（preference）
     - 未来事件（带时间的 fact）
   - 写入时携带角色与用户元数据，便于 MemOS 以角色维度提取/归档：
     - 角色：id/name/source/element
     - 用户：id/nickname
     - doc_path：role/<role_id|name>，用于角色隔离

2. 记忆查询
   - 在生成世界线内容 / 每日问候 / 命运推送时，通过 `/product/search` 从 MemOS 读取记忆。
   - YuanPals 根据 `metadata.type` 和 `metadata.tags` 区分：
     - 情绪记忆：emotion / mood
     - 事实记忆：fact / event
     - 偏好记忆：preference 等

3. LLM 成本控制
   - 每轮对话最多触发一次 `/product/add` + 一次 `/product/search`。
   - 记忆进入 LLM 时以摘要（summary）形式添加到 system prompt，不携带原文。
   - `chat_with_memory` 对 LLM 调用设置 `max_tokens` 上限。

4. 职责划分
   - MemOS：负责抽取与生命周期（置信度 / 过期 / 冲突）管理。
   - YuanPals：负责世界线逻辑、命理融合、Scheduler 与 UI；本地存储仅作为缓存或投递出口。
