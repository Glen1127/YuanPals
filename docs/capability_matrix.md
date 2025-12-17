# Capability Matrix

## 能力域与 Key

| 域 | Key | 描述 | 技术落点 |
| --- | --- | --- | --- |
| Chat | `chat.pure` | 纯净角色聊天（默认） | LLM core reply |
| Memory | `memory.lite` | 本地情绪/事实记忆 | LiteMemoryProvider |
| Memory | `memory.memos` | MemOS 长期记忆 | MemOSProvider |
| Fate | `fate.tint` | 命理语气上色 | FateEngine pre-hook |
| Worldline | `worldline.soft` | 软推进世界线 | WorldlineEngine |
| Worldline | `worldline.hard` | 强剧情推进（预留） | WorldlineEngine |
| Meta | `card.unlock` | 卡片解锁 | Worldline/Visual |
| Meta | `voice.unlock` | 语音/TTS（预留） | Voice Engine |

## Capability → FeatureFlags 映射

- `memory.memos` → enable_memos/search/add=true，dual_write_lite/fallback=true，timeout=1500ms
- `memory.lite` → enable_lite_memory=true
- `fate.tint` → enable_fate_dlc=true (fate enabled)
- `worldline.soft` → enable_worldline_dlc=true, worldline_mode=soft
- `worldline.hard` → enable_worldline_dlc=true, worldline_mode=hard
- 其他未包含的 flags 默认 false

## 套餐示例

- Free：{chat.pure, memory.lite}
- Pro：{chat.pure, memory.memos, fate.tint}
- Story DLC：{chat.pure, memory.memos, fate.tint, worldline.soft, card.unlock}

FeatureResolver 将套餐/角色/活动叠加后生成 capability set，再映射为 FeatureFlags。默认包含 chat.pure + memory.lite。***
