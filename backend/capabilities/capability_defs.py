# backend/capabilities/capability_defs.py
from enum import Enum
from dataclasses import dataclass
from typing import List


class CapabilityKey(str, Enum):
    CHAT_PURE = "chat.pure"
    MEMORY_LITE = "memory.lite"
    MEMORY_MEMOS = "memory.memos"
    FATE_TINT = "fate.tint"
    WORLDLINE_SOFT = "worldline.soft"
    WORLDLINE_HARD = "worldline.hard"
    CARD_UNLOCK = "card.unlock"
    VOICE_UNLOCK = "voice.unlock"


@dataclass(frozen=True)
class Capability:
    key: CapabilityKey
    name: str
    description: str
    tier: str  # e.g., free/pro/dlc


CAPABILITIES: List[Capability] = [
    Capability(CapabilityKey.CHAT_PURE, "纯净聊天", "基础角色聊天，不附带玩法", "free"),
    Capability(CapabilityKey.MEMORY_LITE, "Lite 记忆", "本地情绪/事实记忆", "free"),
    Capability(CapabilityKey.MEMORY_MEMOS, "MemOS 记忆", "MemOS 长期记忆与检索", "pro"),
    Capability(CapabilityKey.FATE_TINT, "命理上色", "命理语气上色，非强制剧情", "dlc"),
    Capability(CapabilityKey.WORLDLINE_SOFT, "世界线（软）", "按节奏推进世界线与剧情", "dlc"),
    Capability(CapabilityKey.WORLDLINE_HARD, "世界线（硬）", "强剧情推进（预留）", "dlc"),
    Capability(CapabilityKey.CARD_UNLOCK, "卡片解锁", "解锁角色/世界线卡片展示", "dlc"),
    Capability(CapabilityKey.VOICE_UNLOCK, "语音", "语音/TTS 相关能力（预留）", "pro"),
]
