# Scheduler Memory Source

Scheduler 的事件与推送内容来自 MemOS 记忆子系统。

## 来源

1. 情绪记忆
   - 通过 `/product/search` 获取近期情绪类记忆（metadata.type=emotion）。
   - 用于“情绪天气”和每日问候的文案构造。

2. 事实与事件记忆
   - 通过 `/product/search` 获取事实 / 事件类记忆（metadata.type=fact 或 tags 包含 event）。
   - 用于世界线推进和未来事件提醒（可转化为 `ScheduledEvent`）。

3. 调用策略
   - Scheduler 每次 Job 触发时，调用 MemOS 获取该用户最近的记忆摘要。
   - 由 LLM 结合命运天气 / 世界线状态生成最终推送文本。
   - Scheduler 自身不做抽取类 LLM 调用，仅执行调度与发送。

4. 成本控制
   - 每个用户每个 Job 触发至多一次 `/product/search` 调用。
   - Job 中 LLM 调用设置 `max_tokens` 限制，避免过长推送。
