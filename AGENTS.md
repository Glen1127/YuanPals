<!-- OPENSPEC:START -->
# OpenSpec Instructions

These instructions are for AI assistants working in this project.

Always open `@/openspec/AGENTS.md` when the request:
- Mentions planning or proposals (words like proposal, spec, change, plan)
- Introduces new capabilities, breaking changes, architecture shifts, or big performance/security work
- Sounds ambiguous and you need the authoritative spec before coding

Use `@/openspec/AGENTS.md` to learn:
- How to create and apply change proposals
- Spec format and conventions
- Project structure and guidelines

Keep this managed block so 'openspec update' can refresh the instructions.

<!-- OPENSPEC:END -->

## Memory Engine

- 实现：MemOS（本地 Docker 部署，外部服务）
- 调用方式：`backend/engines/memos_client.py` 通过 REST `/product/*`
- 使用场景：世界线对话记忆、情绪天气、Scheduler 推送
- 后端不再自行实现事实/情绪抽取与长期记忆管理，仅负责调用与消费。
