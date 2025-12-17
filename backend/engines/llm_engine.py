import os
import json
import httpx
from datetime import datetime
from typing import Dict, Any, List, Optional, Tuple
from openai import AsyncOpenAI
from dotenv import load_dotenv

from database import db
from config.feature_flags import resolve_feature_flags, feature_flags_from_capabilities
from capabilities.capability_resolver import resolve_capabilities
from engines.lite_memory_engine import lite_memory_engine
from engines.memory_provider import resolve_memory_provider
from engines.chat_pipeline import ChatPipeline, ChatContext

load_dotenv()

class LLMEngine:
    client: AsyncOpenAI
    model: str

    def __init__(self) -> None:
        self.memos_enabled_default = os.getenv("MEMOS_ENABLED", "true").lower() == "true"
        self._memos_enabled_cache: Optional[bool] = None
        self._feature_flag_table_ready = False
        api_key = os.getenv("OPENAI_API_KEY")
        base_url = os.getenv("OPENAI_BASE_URL")
        if not api_key:
            print("⚠️ Warning: OPENAI_API_KEY missing.")
        self.client = AsyncOpenAI(api_key=api_key, base_url=base_url)
        self.model = os.getenv("LLM_MODEL_NAME", "deepseek-chat")

    def _calculate_age_info(self, birth_date: Any) -> Dict[str, Any]:
        if not birth_date:
            return {"age": "未知", "is_birthday": False, "birth_str": "未知"}
        try:
            if isinstance(birth_date, str):
                if birth_date.endswith("Z"):
                    birth_date = birth_date[:-1]
                if "." in birth_date:
                    birth_date = birth_date.split(".")[0]
                birth = datetime.fromisoformat(birth_date)
            else:
                birth = birth_date

            now = datetime.now(birth.tzinfo)
            age = now.year - birth.year - ((now.month, now.day) < (birth.month, birth.day))
            is_birthday = (now.month == birth.month) and (now.day == birth.day)

            return {
                "age": str(age),
                "is_birthday": is_birthday,
                "birth_str": birth.strftime("%m月%d日"),
            }
        except Exception as e:
            print(f"❌ Age Error: {e}")
            return {"age": "未知", "is_birthday": False, "birth_str": "未知"}

    def build_system_prompt(self, context: Dict[str, Any]) -> str:
        role = context.get("role", {})
        user_facts = context.get("user_facts", [])
        facts_str = "\n".join([f"- {f}" for f in user_facts]) if user_facts else "尚無特定記憶。"
        return f"你是 {role.get('name')}。長期記憶：{facts_str}"

    def _build_persona_block(self, role: Any, user: Any) -> str:
        """
        提供角色档案，减少 OOC：包含原著、性格、口癖、用户昵称/命理等硬性约束。
        """
        role_name = getattr(role, "name", "") if role else ""
        source = getattr(role, "sourceWork", "未知来源") if role else "未知来源"
        personality = getattr(role, "personality", "未知性格") if role else "未知性格"
        element = getattr(role, "element", "无") if role else "无"
        speech_style = getattr(role, "speechStyle", "") if role else ""
        catchphrases = getattr(role, "catchphrases", []) if role else []
        catch_str = "、".join(catchphrases) if catchphrases else "（暂无口癖）"

        user_nickname = getattr(user, "nickname", "旅行者") if user else "旅行者"
        user_element = getattr(user, "element", "无") if user else "无"
        age_info = self._calculate_age_info(getattr(user, "birthDate", None) if user else None)
        birthday_hint = "🎉 今天是用户生日，请自然送上祝福。" if age_info.get("is_birthday") else ""

        return (
            f"# 角色：{role_name or '命运伴侣'}（来自《{source}》）\n"
            f"- 性格：{personality}\n"
            f"- 命理属性：{element}\n"
            f"- 口癖/用语：{speech_style or '保持原著口吻'}；常用语：{catch_str}\n"
            f"- 用户：{user_nickname}，年龄：{age_info.get('age')}，命理：{user_element}。{birthday_hint}\n"
            "规则：严禁 OOC，保持原著语气；可以加入情绪标签，但避免舞台指示式的括号动作。"
        )

    async def _pure_role_chat(self, role: Any, user: Any, messages: List[Dict[str, str]], memory_summary: str = "") -> str:
        """
        纯净聊天：只用人设 + 本地最近消息，不调用 MemOS/世界线/命理。
        """
        persona_block = self._build_persona_block(role, user)
        summary_block = f"\n\n[Lite 记忆摘要]\n{memory_summary}" if memory_summary else ""
        system_content = f"{persona_block}\n\n你是 YuanPals 的命运伴侣，保持角色口吻对话。{summary_block}"
        enhanced_messages: List[Dict[str, str]] = [{"role": "system", "content": system_content}, *messages]
        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=enhanced_messages,
                temperature=0.8,
                max_tokens=800,
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            print(f"❌ Pure chat error: {e}")
            return ""

    async def generate_reply(self, user_msg: str, context: Dict[str, Any], history: List[Dict[str, str]] = []) -> str:
        try:
            messages = [{"role": "system", "content": self.build_system_prompt(context)}]
            if history:
                messages.extend(history)
            messages.append({"role": "user", "content": user_msg})
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0.8
            )
            return response.choices[0].message.content or "..."
        except Exception as e:
            print(f"❌ LLM Reply Error: {e}")
            return "..."

    async def extract_facts(self, user_msg: str) -> List[Dict[str, Any]]:
        """
        提取長期事實，並嘗試解析未來時間點作為 trigger_at (ISO 8601)。
        """
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        prompt = (
            "請輸出 JSON 物件，鍵為 facts。"
            f"當前時間：{now_str}。如果用戶提到未來日程，提取到 trigger_at。"
            "JSON 格式示例：{\"facts\": [{\"content\": \"\", \"category\": \"\", \"confidence\": 1, \"trigger_at\": \"YYYY-MM-DDTHH:MM:SS\"}]}"
        )
        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": prompt},
                    {"role": "user", "content": user_msg}
                ],
                temperature=0.1,
                response_format={"type": "json_object"}
            )
            return json.loads(response.choices[0].message.content).get('facts', [])
        except Exception as e:
            print(f"❌ Fact Extract Error: {e}")
            return []

    async def analyze_emotion(self, user_msg: str) -> Dict[str, Any]:
        """
        分析情緒，輸出標準化的 JSON（包含 tags 和 summary）。
        """
        prompt = (
            "請輸出 JSON 物件，鍵為 tags 與 summary，用於情緒分析。"
            "示例：{\"tags\": [\"憂鬱\", \"焦慮\"], \"summary\": \"感到難過\"}"
        )
        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": prompt},
                    {"role": "user", "content": user_msg}
                ],
                temperature=0.1,
                response_format={"type": "json_object"}
            )
            return json.loads(response.choices[0].message.content or "{}")
        except Exception as e:
            print(f"❌ Emotion Analysis Error: {e}")
            return {}

    async def simple_chat(self, prompt: str) -> str:
        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.9
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            print(f"❌ Simple Chat Error: {e}")
            return ""

    async def _get_or_create_memos_link(self, yuanpals_user_id: str) -> Tuple[str, str]:
        """
        使用 Prisma Client 维护 User <-> MemOS 映射。
        """
        link = await db.usermemoslink.find_unique(where={"userId": yuanpals_user_id})
        if link is not None:
            return link.memosUserId, link.memCubeId

        from engines.memos_client import memos_client  # 延迟导入避免循环依赖

        memos_user_id, mem_cube_id = await memos_client.register_user(
            external_user_id=yuanpals_user_id
        )

        await db.usermemoslink.create(
            data={
                "userId": yuanpals_user_id,
                "memosUserId": memos_user_id,
                "memCubeId": mem_cube_id,
            }
        )

        return memos_user_id, mem_cube_id

    async def _load_local_memories(self, yuanpals_user_id: str, limit: int) -> Tuple[List[str], List[str]]:
        """
        当 MemOS 不可用时，用本地缓存的事实/情绪作为兜底，提升健壮性。
        """
        fact_records = await db.userfact.find_many(
            where={"userId": yuanpals_user_id},
            order={"createdAt": "desc"},
            take=limit,
        )
        emotion_records = await db.vaultmemory.find_many(
            where={"userId": yuanpals_user_id},
            order={"createdAt": "desc"},
            take=limit,
        )
        fact_lines = [f"- {getattr(f, 'content', '')}" for f in fact_records if getattr(f, "content", "")]
        emotion_lines = [f"- {getattr(e, 'summary', '')}" for e in emotion_records if getattr(e, "summary", "")]
        return fact_lines, emotion_lines

    async def _reset_memos_link(self, yuanpals_user_id: str) -> None:
        """MemOS 返回 404 等异常时清理映射，强制下次重新注册。"""
        try:
            await db.usermemoslink.delete(where={"userId": yuanpals_user_id})
            print(f"ℹ️ Reset MemOS link for user {yuanpals_user_id}")
        except Exception as e:
            # 不要抛异常阻塞主流程
            print(f"⚠️ Failed to reset MemOS link for {yuanpals_user_id}: {e}")

    async def _ensure_feature_flag_table(self) -> None:
        if self._feature_flag_table_ready:
            return
        try:
            await db.execute_raw(
                '''
                CREATE TABLE IF NOT EXISTS "FeatureFlag" (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL,
                    "updatedAt" TIMESTAMP DEFAULT NOW()
                );
                '''
            )
            self._feature_flag_table_ready = True
        except Exception as e:
            print(f"⚠️ FeatureFlag table init failed: {e}")

    async def _is_memos_enabled(self, force_refresh: bool = False) -> bool:
        if not force_refresh and self._memos_enabled_cache is not None:
            return self._memos_enabled_cache

        await self._ensure_feature_flag_table()
        try:
            rows = await db.query_raw('SELECT value FROM "FeatureFlag" WHERE key = \'MEMOS_ENABLED\' LIMIT 1;')
            if rows:
                raw_val = rows[0].get("value") if isinstance(rows[0], dict) else rows[0][0] if isinstance(rows[0], (list, tuple)) else None
                if isinstance(raw_val, str):
                    self._memos_enabled_cache = raw_val.lower() == "true"
                    return self._memos_enabled_cache
        except Exception as e:
            print(f"⚠️ FeatureFlag query failed: {e}")

        self._memos_enabled_cache = self.memos_enabled_default
        return self._memos_enabled_cache

    async def set_feature_flag(self, key: str, value: str) -> None:
        await self._ensure_feature_flag_table()
        try:
            safe_key = key.replace("'", "''")
            safe_val = value.replace("'", "''")
            await db.execute_raw(
                f'''
                INSERT INTO "FeatureFlag"(key, value, "updatedAt")
                VALUES ('{safe_key}', '{safe_val}', NOW())
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, "updatedAt" = NOW();
                '''
            )
            if key == "MEMOS_ENABLED":
                self._memos_enabled_cache = value.lower() == "true"
        except Exception as e:
            print(f"⚠️ FeatureFlag upsert failed: {e}")

    async def _async_add_dialog_memory(
        self,
        yuanpals_user_id: str,
        memos_user_id: str,
        mem_cube_id: str,
        messages: List[Dict[str, str]],
        persona_block: Optional[str] = None,
        doc_path: str = "",
        scene_metadata: Optional[Dict[str, Any]] = None,
    ) -> None:
        """
        背景写入 MemOS，失败不阻塞主回复。
        """
        if not messages:
            # 没有有效对话，不写入以避免 MemOS 返回 scene_data is empty
            print("ℹ️ Skip add_dialog_memory: messages empty")
            return

        # 只向 MemOS 写入最新一条消息（加上 persona），减少负载
        latest_msgs = messages[-1:]
        memos_messages: List[Dict[str, str]] = latest_msgs
        if persona_block:
            # 将角色设定也写入 MemOS，方便记忆抽取时了解当前人设。
            memos_messages = [{"role": "system", "content": persona_block}, *latest_msgs]

        try:
            from engines.memos_client import memos_client  # 延迟导入，避免循环

            await memos_client.add_dialog_memory(
                memos_user_id=memos_user_id,
                mem_cube_id=mem_cube_id,
                messages=memos_messages,
                source="yuanpals.chat",
                user_profile=False,
                doc_path=doc_path or "",
                scene_metadata=scene_metadata,
            )
        except Exception as e:
            status = getattr(getattr(e, "response", None), "status_code", None)
            body = getattr(getattr(e, "response", None), "text", "")
            snippet = (body or "")[:500]
            print(f"⚠️ MemOS add failed: type={type(e).__name__}, status={status}, body={snippet}")
            # 如果 404，说明映射可能失效，尝试重置
            if status == 404:
                await self._reset_memos_link(yuanpals_user_id)

    async def chat_with_memory(
        self,
        yuanpals_user_id: str,
        messages: List[Dict[str, str]],
        session_id: Optional[str] = None,
        max_memories: int = 8
    ) -> str:
        """
        使用 MemOS 记忆的聊天入口：一次 add + 一次 search，组合记忆摘要进入 system prompt。
        """
        # Feature flags 控制：默认纯净模式，跳过 MemOS/世界线/命理
        user_record = await db.user.find_unique(where={"id": yuanpals_user_id}, include={"role": True})
        role_record = getattr(user_record, "role", None) if user_record else None
        role_identifier = getattr(role_record, "id", None) or getattr(role_record, "name", "")
        try:
            caps = await resolve_capabilities(yuanpals_user_id, role_identifier or "")
            flags = feature_flags_from_capabilities(caps)
        except Exception as e:
            print(f"⚠️ Capability resolve failed: {e}, fallback to flags")
            flags = await resolve_feature_flags(yuanpals_user_id, role_identifier or "", self.memos_enabled_default)

        if flags.pure_chat:
            provider = resolve_memory_provider(flags, self._get_or_create_memos_link)
            last_user_msg = next((m.get("content") for m in reversed(messages) if m.get("role") == "user"), "")
            memory_summary = ""
            try:
                await provider.add_turn(yuanpals_user_id, role_identifier or None, messages)
                memory_summary = await provider.get_summary_for_prompt(
                    yuanpals_user_id,
                    role_identifier or None,
                    messages,
                    last_user_msg,
                    top_k=max_memories,
                )
            except Exception as e:
                print(f"⚠️ Memory provider failed: {e}")

            # Chat pipeline orchestration (pure mode)
            context = ChatContext(yuanpals_user_id, role_record, messages)
            from engines import fate_engine, worldline_engine  # 延迟导入避免循环
            pipeline = ChatPipeline(flags, fate_engine=fate_engine, worldline_engine=worldline_engine)
            # Add memory summary into system prompt blocks
            if memory_summary:
                context.system_prompt_blocks.append(f"[记忆摘要]\n{memory_summary}")
            await pipeline.pre_hook(context)

            async def _reply_fn(blocks: List[str]) -> str:
                return await self._pure_role_chat(role_record, user_record, messages, "\n".join(blocks))

            await pipeline.core_reply(context, _reply_fn)
            await pipeline.post_hook(context)
            return context.reply_text

        memos_user_id, mem_cube_id = None, None
        memos_available = False
        memos_enabled = flags.enable_memos and await self._is_memos_enabled()
        reset_link_on_404 = False

        if memos_enabled:
            try:
                memos_user_id, mem_cube_id = await self._get_or_create_memos_link(yuanpals_user_id)
                memos_available = bool(memos_user_id and mem_cube_id)
            except Exception as e:
                print(f"❌ MemOS link error: {e}")
                memos_user_id, mem_cube_id = None, None

        # 拉取用户与角色信息用于人设约束，避免 OOC
        role_name = getattr(role_record, "name", "") if role_record else ""
        role_source = getattr(role_record, "sourceWork", "") if role_record else ""
        role_doc_path = f"role/{role_identifier}" if role_identifier else ""
        persona_block = self._build_persona_block(role_record, user_record)
        worldline_id = "default"
        scene_metadata = {
            # MemOS 侧要求的扁平字段
            "role_id": role_identifier or "",
            "role_name": role_name or "",
            "role_source": role_source or "",
            "worldline_id": worldline_id,
            # 兼容内部结构使用
            "role": {
                "id": role_identifier,
                "name": role_name,
                "source": role_source,
                "element": getattr(role_record, "element", "") if role_record else "",
            },
            "user": {
                "id": yuanpals_user_id,
                "nickname": getattr(user_record, "nickname", "") if user_record else "",
            },
        }

        if memos_available and memos_user_id and mem_cube_id:
            # 写入异步，不阻塞主回复
            import asyncio

            asyncio.create_task(
                self._async_add_dialog_memory(
                    yuanpals_user_id=yuanpals_user_id,
                    memos_user_id=memos_user_id,
                    mem_cube_id=mem_cube_id,
                    messages=messages,
                    persona_block=persona_block,
                    doc_path=role_doc_path,
                    scene_metadata=scene_metadata,
                )
            )

        last_user_msg = next((m["content"] for m in reversed(messages) if m.get("role") == "user"), "")

        mem_data: Dict[str, Any] = {}
        if memos_available and memos_user_id and mem_cube_id:
            try:
                from engines.memos_client import memos_client  # 延迟导入，避免循环
                mem_data = await memos_client.search_memories(
                    memos_user_id=memos_user_id,
                    mem_cube_id=mem_cube_id,
                    query=(
                        f"角色：{role_name}（来源：{role_source}）；与当前对话相关的记忆：{last_user_msg}"
                        if role_name
                        else f"与当前对话相关的记忆：{last_user_msg}"
                    ),
                    top_k=max_memories,
                )
            except Exception as e:
                status = getattr(getattr(e, "response", None), "status_code", None)
                if status == 404:
                    reset_link_on_404 = True
                body = getattr(getattr(e, "response", None), "text", "")
                snippet = (body or "")[:500]
                print(f"⚠️ MemOS search failed: type={type(e).__name__}, status={status}, body={snippet}")
                mem_data = {}
                memos_available = False

        if reset_link_on_404:
            await self._reset_memos_link(yuanpals_user_id)

        text_mems = mem_data.get("text_mem") or []
        if role_doc_path:
            filtered_text_mems: List[Dict[str, Any]] = []
            for cube in text_mems:
                if not isinstance(cube, dict):
                    continue
                doc_path_val = cube.get("doc_path") or cube.get("docPath") or ""
                # 如果 MemOS 返回 doc_path，按角色过滤，避免串角色记忆
                if doc_path_val and doc_path_val != role_doc_path:
                    continue
                filtered_text_mems.append(cube)
            if filtered_text_mems:
                text_mems = filtered_text_mems

        fact_lines: List[str] = []
        emotion_lines: List[str] = []

        for cube in text_mems:
            for mem in cube.get("memories", []):
                meta = mem.get("metadata") or {}
                mtype = (meta.get("type") or "").lower()
                tags = [t.lower() for t in (meta.get("tags") or [])]
                summary = meta.get("background") or meta.get("memory") or ""
                if not summary:
                    continue
                if "emotion" in tags or "mood" in tags or mtype == "emotion":
                    emotion_lines.append(f"- {summary}")
                else:
                    fact_lines.append(f"- {summary}")

        if not text_mems and (not memos_available or (not fact_lines and not emotion_lines)):
            # MemOS 无响应或无记忆时，回退到本地缓存的事实/情绪
            local_fact_lines, local_emotion_lines = await self._load_local_memories(
                yuanpals_user_id, max_memories
            )
            if not fact_lines:
                fact_lines.extend(local_fact_lines)
            if not emotion_lines:
                emotion_lines.extend(local_emotion_lines)

        fact_block = "\n".join(fact_lines[: max_memories // 2]) or "（暂无显式事实记忆）"
        emotion_block = "\n".join(emotion_lines[: max_memories // 2]) or "（暂无显式情绪记忆）"

        system_content = (
            f"{persona_block}\n\n"
            "你是 YuanPals 的命运伴侣，需要结合用户的长期事实和情绪记忆来回答，"
            "禁止逐字复读历史聊天，只能用『总结后的印象』回应。\n"
            "情绪标签规范：可在句首/句中插入标签，[HAPPY],[ANGRY],[SHOCK],[SAD],[THINK],[FIGHT],[LOVE],"
            "[TIRED],[CONFUSED],[SERIOUS],[PLAYFUL],[ENERGETIC],[EXCITED]，但不要写舞台指示式括号动作。\n\n"
            f"[事实记忆]\n{fact_block}\n\n"
            f"[情绪记忆]\n{emotion_block}\n"
        )

        enhanced_messages: List[Dict[str, str]] = [
            {"role": "system", "content": system_content},
            *messages,
        ]

        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=enhanced_messages,
                temperature=0.8,
                max_tokens=800,
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            print(f"❌ Chat with memory error: {e}")
            return ""

llm_engine = LLMEngine()
