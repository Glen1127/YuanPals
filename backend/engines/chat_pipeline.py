# backend/engines/chat_pipeline.py
from typing import Any, Dict, List, Optional

class ChatContext:
    def __init__(self, user_id: str, role: Any, messages: List[Dict[str, str]]):
        self.user_id = user_id
        self.role = role
        self.messages = messages
        self.system_prompt_blocks: List[str] = []
        self.reply_text: str = ""
        # 可选：记录 worldline 意图等
        self.worldline_intent: Optional[Dict[str, Any]] = None
        self.extras: Dict[str, Any] = {}


class ChatPipeline:
    def __init__(self, flags: Any, fate_engine: Any = None, worldline_engine: Any = None):
        self.flags = flags
        self.fate_engine = fate_engine
        self.worldline_engine = worldline_engine

    async def pre_hook(self, context: ChatContext) -> None:
        # Fate DLC：只提供语气/氛围提示，不输出完整文本
        if getattr(self.flags, "enable_fate_dlc", False) and self.fate_engine:
            try:
                tone_hint = getattr(self.fate_engine, "get_tone_hint", None)
                if callable(tone_hint):
                    block = tone_hint(context.user_id, context.role)
                    if block:
                        context.system_prompt_blocks.append(block)
            except Exception as e:
                print(f"⚠️ Fate pre_hook error: {e}")

        # Worldline DLC：预判是否推进
        if getattr(self.flags, "enable_worldline_dlc", False) and self.worldline_engine:
            try:
                decide = getattr(self.worldline_engine, "pre_decide", None)
                if callable(decide):
                    intent = await decide(context.user_id, context.messages, mode=getattr(self.flags, "worldline_mode", "soft"))
                    context.worldline_intent = intent
            except Exception as e:
                print(f"⚠️ Worldline pre_hook error: {e}")

    async def core_reply(self, context: ChatContext, reply_fn) -> None:
        """
        reply_fn: async callable that accepts system_prompt_blocks and returns reply text.
        """
        context.reply_text = await reply_fn(context.system_prompt_blocks)

    async def post_hook(self, context: ChatContext) -> None:
        if getattr(self.flags, "enable_worldline_dlc", False) and self.worldline_engine:
            try:
                commit = getattr(self.worldline_engine, "post_commit", None)
                if callable(commit) and context.worldline_intent:
                    await commit(context.user_id, context.worldline_intent)
            except Exception as e:
                print(f"⚠️ Worldline post_hook error: {e}")

        # Fate DLC 当前无 post 逻辑
