# backend/engines/memos_client.py
import os
import asyncio
from typing import Any, Dict, List, Optional, Tuple

import httpx

# 默认使用 127.0.0.1 避免 localhost 在某些环境解析为 IPv6 导致连接失败
MEMOS_BASE_URL = os.getenv("MEMOS_BASE_URL", "http://127.0.0.1:8000")


def _shorten(text: Any, limit: int = 500) -> str:
    """Return a readable snippet for logging."""
    raw = "" if text is None else str(text)
    if len(raw) <= limit:
        return raw
    return raw[: limit - 3] + "..."


class MemOSClient:
    def __init__(self, base_url: Optional[str] = None) -> None:
        self.base_url = base_url or MEMOS_BASE_URL
        # 禁用环境代理，避免将 127.0.0.1 重定向到本地代理端口
        self._client = httpx.AsyncClient(base_url=self.base_url, timeout=15.0, trust_env=False)

    async def _post_with_retry(
        self,
        path: str,
        payload: Dict[str, Any],
        timeout: float = 10.0,
        retries: int = 2,
        backoff_base: float = 0.2,
    ) -> httpx.Response:
        """
        简单重试：4xx 不重试，5xx/网络错误最多 retries 次，指数退避。
        """
        attempt = 0
        last_exc: Optional[Exception] = None
        while attempt <= retries:
            try:
                resp = await self._client.post(path, json=payload, timeout=timeout)
                resp.raise_for_status()
                return resp
            except httpx.HTTPStatusError as e:
                status = e.response.status_code
                if status < 500 or attempt == retries:
                    raise
                last_exc = e
            except httpx.RequestError as e:
                if attempt == retries:
                    raise
                last_exc = e

            await asyncio.sleep(backoff_base * (2 ** attempt))
            attempt += 1

        # 理论上不会走到这里
        if last_exc:
            raise last_exc
        raise RuntimeError("Unexpected MemOS request failure without exception")

    async def close(self) -> None:
        await self._client.aclose()

    async def register_user(
        self,
        external_user_id: Optional[str] = None,
    ) -> Tuple[str, str]:
        payload: Dict[str, Any] = {}
        if external_user_id:
            payload["external_user_id"] = external_user_id

        resp = await self._client.post("/product/users/register", json=payload)
        resp.raise_for_status()
        data = resp.json()
        if "data" in data:
            data = data["data"]

        user_id = str(data.get("user_id") or data.get("userId"))
        mem_cube_id = str(data.get("mem_cube_id") or data.get("memCubeId"))
        if not user_id or not mem_cube_id:
            raise RuntimeError(f"Unexpected register_user response: {data}")
        return user_id, mem_cube_id

    async def add_dialog_memory(
        self,
        memos_user_id: str,
        mem_cube_id: str,
        messages: List[Dict[str, str]],
        source: str = "yuanpals.chat",
        user_profile: bool = False,
        doc_path: str = "",
        scene_metadata: Optional[Dict[str, Any]] = None,
        timeout_ms: Optional[int] = None,
    ) -> None:
        """
        按官方示例，把一轮对话丢给 MemOS，内部会做事实/偏好/情绪抽取。
        """
        # MemOS 的 mem_reader 需要 scene_data，不然会报 scene_data is empty。
        scene_messages = [
            {"role": m.get("role", ""), "content": m.get("content", "")}
            for m in messages
            if m.get("content")
        ]
        # 额外提供 memory_content 作为兜底，防止空 scene_data 导致 404。
        memory_content = "\n".join([f"{m.get('role')}: {m.get('content')}" for m in scene_messages])
        # MemOS 期望 scene_data 是一个字典，这里嵌套 messages 列表。
        scene_data = {"messages": scene_messages}

        payload = {
            "user_id": memos_user_id,
            "mem_cube_id": mem_cube_id,
            "messages": messages,
            "memory_content": memory_content,
            "source": source,
            "user_profile": user_profile,
            "scene_data": scene_data,
        }
        if doc_path:
            payload["doc_path"] = doc_path
        if scene_metadata:
            payload["metadata"] = scene_metadata
        try:
            add_timeout = (timeout_ms / 1000.0) if timeout_ms else 25.0
            await self._post_with_retry("/product/add", payload=payload, timeout=add_timeout, retries=1)
        except httpx.ReadTimeout as e:
            # MemOS 抽取有时较慢，add 为异步写入，超时不阻塞主流程
            print(f"[MemOS add] timeout after 25s ({type(e).__name__})")
        except Exception as e:
            status = getattr(getattr(e, "response", None), "status_code", None)
            text = getattr(getattr(e, "response", None), "text", "")
            snippet = _shorten(text)
            print(f"[MemOS add] error type={type(e).__name__}, status={status}, body={snippet}")
            raise

    async def search_memories(
        self,
        memos_user_id: str,
        mem_cube_id: str,
        query: str,
        top_k: int = 10,
        timeout_ms: Optional[int] = None,
    ) -> Dict[str, Any]:
        payload = {
            "user_id": memos_user_id,
            "mem_cube_id": mem_cube_id,
            "query": query,
            "top_k": top_k,
        }
        try:
            search_timeout = (timeout_ms / 1000.0) if timeout_ms else 6.0
            resp = await self._post_with_retry("/product/search", payload=payload, timeout=search_timeout, retries=1)
        except Exception as e:
            status = getattr(getattr(e, "response", None), "status_code", None)
            text = getattr(getattr(e, "response", None), "text", "")
            snippet = _shorten(text)
            print(f"[MemOS search] error type={type(e).__name__}, status={status}, body={snippet}")
            raise
        data = resp.json()
        if "data" in data:
            data = data["data"]
        return data


memos_client = MemOSClient()
