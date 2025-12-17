# backend/engines/memory_provider.py
import time
from typing import Any, Dict, List, Optional, Protocol

from config.feature_flags import FeatureFlags
from engines.lite_memory_engine import lite_memory_engine
from engines.memos_client import memos_client


class MemoryProvider(Protocol):
    async def add_turn(self, user_id: str, role_id: Optional[str], messages: List[Dict[str, str]]) -> None: ...
    async def search(self, user_id: str, role_id: Optional[str], query: str, top_k: int = 8) -> Dict[str, Any]: ...
    async def get_summary_for_prompt(self, user_id: str, role_id: Optional[str], messages: List[Dict[str, str]], last_user_msg: str, top_k: int = 8) -> str: ...


class LiteMemoryProvider:
    def __init__(self, enable: bool = True) -> None:
        self.enable = enable

    async def add_turn(self, user_id: str, role_id: Optional[str], messages: List[Dict[str, str]]) -> None:
        if not self.enable:
            return
        last_user_msg = next((m.get("content") for m in reversed(messages) if m.get("role") == "user"), "")
        if not last_user_msg:
            return
        await lite_memory_engine.log_emotion(user_id, role_id, last_user_msg, None)
        await lite_memory_engine.extract_facts(user_id, role_id, last_user_msg, None)

    async def search(self, user_id: str, role_id: Optional[str], query: str, top_k: int = 8) -> Dict[str, Any]:
        # Lite provider不做复杂 search，直接返回空，摘要由 get_summary_for_prompt 负责。
        return {}

    async def get_summary_for_prompt(self, user_id: str, role_id: Optional[str], messages: List[Dict[str, str]], last_user_msg: str, top_k: int = 8) -> str:
        if not self.enable:
            return ""
        summary = await lite_memory_engine.get_memory_summary(user_id, role_id, window=20)
        return summary[:800] if summary else ""


class MemOSProvider:
    def __init__(self, flags: FeatureFlags, get_memos_link) -> None:
        self.flags = flags
        self.get_memos_link = get_memos_link
        self.lite = LiteMemoryProvider(enable=flags.memos_dual_write_lite)

    async def _with_fallback(self, coro, user_id: str, role_id: Optional[str], desc: str):
        try:
            return await coro
        except Exception as e:
            if self.flags.memos_fallback_to_lite:
                print(f"⚠️ MEMOS_FALLBACK_TO_LITE desc={desc}, user={user_id}, role={role_id}, err={e}")
            else:
                print(f"⚠️ MEMOS error desc={desc}, err={e}")
            return None

    async def add_turn(self, user_id: str, role_id: Optional[str], messages: List[Dict[str, str]]) -> None:
        if not self.flags.memos_add_enabled:
            return
        last_user_msg = next((m.get("content") for m in reversed(messages) if m.get("role") == "user"), "")
        if not last_user_msg:
            return
        # dual write
        if self.flags.memos_dual_write_lite:
            await lite_memory_engine.log_emotion(user_id, role_id, last_user_msg, None)
            await lite_memory_engine.extract_facts(user_id, role_id, last_user_msg, None)

        try:
            memos_user_id, mem_cube_id = await self.get_memos_link(user_id)
            start = time.time()
            await memos_client.add_dialog_memory(
                memos_user_id=memos_user_id,
                mem_cube_id=mem_cube_id,
                messages=messages,
                source="yuanpals.chat",
                user_profile=False,
                doc_path=f"role/{role_id}" if role_id else "",
                scene_metadata=None,
                timeout_ms=self.flags.memos_timeout_ms,
            )
            cost = (time.time() - start) * 1000
            print(f"ℹ️ MemOS add ok user={user_id} role={role_id} cost={cost:.1f}ms")
        except Exception as e:
            await self._with_fallback(None, user_id, role_id, "add_turn")
            if self.flags.memos_fallback_to_lite and not self.flags.memos_dual_write_lite:
                await lite_memory_engine.log_emotion(user_id, role_id, last_user_msg, None)
                await lite_memory_engine.extract_facts(user_id, role_id, last_user_msg, None)

    async def search(self, user_id: str, role_id: Optional[str], query: str, top_k: int = 8) -> Dict[str, Any]:
        if not self.flags.memos_search_enabled:
            return {}
        try:
            memos_user_id, mem_cube_id = await self.get_memos_link(user_id)
            start = time.time()
            data = await memos_client.search_memories(
                memos_user_id=memos_user_id,
                mem_cube_id=mem_cube_id,
                query=query,
                top_k=top_k,
                timeout_ms=self.flags.memos_timeout_ms,
            )
            cost = (time.time() - start) * 1000
            print(f"ℹ️ MemOS search ok user={user_id} role={role_id} cost={cost:.1f}ms")
            return data
        except Exception as e:
            await self._with_fallback(None, user_id, role_id, "search")
            if self.flags.memos_fallback_to_lite:
                return {}
            raise

    async def get_summary_for_prompt(self, user_id: str, role_id: Optional[str], messages: List[Dict[str, str]], last_user_msg: str, top_k: int = 8) -> str:
        data = await self.search(user_id, role_id, f"与当前对话相关的记忆：{last_user_msg}", top_k=top_k)
        text_mems = data.get("text_mem") or []
        lines: List[str] = []
        for cube in text_mems:
            for mem in cube.get("memories", []):
                meta = mem.get("metadata") or {}
                summary = meta.get("background") or meta.get("memory") or ""
                if summary:
                    lines.append(f"- {summary}")
                if len(lines) >= top_k:
                    break
            if len(lines) >= top_k:
                break
        summary = "\n".join(lines)
        if not summary and self.flags.memos_fallback_to_lite:
            summary = await lite_memory_engine.get_memory_summary(user_id, role_id, window=20)
        return summary[:800] if summary else ""


def resolve_memory_provider(flags: FeatureFlags, get_memos_link_callable) -> MemoryProvider:
    if flags.enable_memos:
        return MemOSProvider(flags, get_memos_link_callable)
    return LiteMemoryProvider(enable=flags.enable_lite_memory)
