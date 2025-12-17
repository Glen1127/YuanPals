import asyncio
from datetime import datetime, timezone
from typing import Set, List, Any
from datetime import timedelta
from apscheduler.executors.asyncio import AsyncIOExecutor
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from database import db
from engines.fate_engine import fate_engine
from engines.llm_engine import llm_engine
from engines.memos_client import memos_client
from config.feature_flags import resolve_feature_flags


class SchedulerEngine:
    BATCH_LIMIT = 5
    LLM_TIMEOUT = 10  # seconds

    def __init__(self) -> None:
        # 使用 UTC 時區與預設的 async 執行器，並設定作業默認值
        self.scheduler = AsyncIOScheduler(
            timezone=timezone.utc,
            job_defaults={
                "coalesce": True,
                "misfire_grace_time": 300,
                "max_instances": 1,
            },
        )
        # 明確設置執行器，避免使用主循環默認阻塞
        self.scheduler.configure(executors={"default": AsyncIOExecutor()})

        # 簡單的內存鎖，避免同一用戶併發推送重複
        self.user_locks: Set[str] = set()

    def start(self) -> None:
        # 每天 08:00 的日常問候
        self.scheduler.add_job(self.daily_greeting_job, "cron", hour=8, minute=0)
        # 每分鐘掃描一次預約事件
        self.scheduler.add_job(self.active_event_check_job, "interval", minutes=2)
        # 每天 09:00 情緒 + 命運問候
        self.scheduler.add_job(self.run_daily_fate_weather, "cron", hour=9, minute=0, id="daily_fate_weather")
        self.scheduler.start()
        print("⏰ [Engine] Scheduler Matrix Active: Daily & Precision jobs initialized.")

    def stop(self) -> None:
        if self.scheduler.running:
            self.scheduler.shutdown(wait=False)

    async def _is_in_cooldown(self, uid: str, now: datetime) -> bool:
        """檢查最近一次 PROCESSED 的 PRECISION_CARE 是否在 4 小時內。"""
        last_processed = await db.scheduledevent.find_first(
            where={"userId": uid, "type": "PRECISION_CARE", "status": "PROCESSED"},
            order={"triggerAt": "desc"},
        )
        if not last_processed:
            return False
        last_time = getattr(last_processed, "triggerAt", None)
        if not last_time:
            return False
        # 確保時區一致
        if last_time.tzinfo is None:
            last_time = last_time.replace(tzinfo=timezone.utc)
        elapsed = (now - last_time).total_seconds()
        return elapsed < 4 * 3600

    async def active_event_check_job(self) -> None:
        """
        主動提醒任務：帶冷卻與競爭處理
        """
        from routes.chat import broadcast_to_user

        now = datetime.now(timezone.utc)
        start_ts = datetime.now(timezone.utc)
        try:
            # 按時間排序，避免亂序推送；只拿到期的 PENDING
            pending_events = await db.scheduledevent.find_many(
                where={"status": "PENDING", "triggerAt": {"lte": now}},
                include={"user": {"include": {"role": True}}},
                order={"triggerAt": "asc"},
                take=self.BATCH_LIMIT,
            )

            for event in pending_events:
                user = event.user
                if not user or not user.role:
                    continue
                flags = await resolve_feature_flags(user.id, getattr(user.role, "id", ""))
                if not flags.enable_scheduler:
                    continue

                # 併發鎖：同一用戶只允許一個推送任務進行
                if user.id in self.user_locks:
                    continue
                self.user_locks.add(user.id)
                try:
                    # 冷卻檢查：4 小時內已推送則推遲本次任務
                    if await self._is_in_cooldown(user.id, now):
                        new_trigger = now + timedelta(hours=4)
                        await db.scheduledevent.update(
                            where={"id": event.id},
                            data={"triggerAt": new_trigger, "status": "PENDING"},
                        )
                        print(
                            f"⏸️ [Scheduler] Cooldown hit for {user.nickname}, deferred {event.id} to {new_trigger.isoformat()}"
                        )
                        continue

                    prompt = f"""
                    身份：{user.role.name}
                    羈絆對象：{user.nickname}
                    任务：針對用戶日程進行主動關懷。
                    日程內容：{event.context}
                    规则：帶上動作標籤 [HAPPY] 或 [THINK]，語氣自然。
                    """
                    try:
                        content = await asyncio.wait_for(
                            llm_engine.simple_chat(prompt), timeout=self.LLM_TIMEOUT
                        )
                    except asyncio.TimeoutError:
                        print(f"⚠️ [Scheduler] LLM timeout for user {user.id}")
                        content = None

                    if content:
                        await db.message.create(
                            data={
                                "user": {"connect": {"id": user.id}},
                                "sender": "AI",
                                "content": content,
                                "type": "text",
                            }
                        )
                        await broadcast_to_user(
                            user.id,
                            {
                                "type": "new_message",
                                "message": {
                                    "id": f"event_{event.id}",
                                    "sender": "AI",
                                    "content": content,
                                    "type": "text",
                                },
                            },
                        )

                    await db.scheduledevent.update(
                        where={"id": event.id}, data={"status": "PROCESSED"}
                    )
                    print(f"🎯 [Scheduler] Triggered event: {event.id} for {user.nickname}")
                finally:
                    # 釋放鎖
                    self.user_locks.discard(user.id)

        except Exception as e:
            print(f"❌ [Scheduler precision Error]: {e}")
        finally:
            duration = (datetime.now(timezone.utc) - start_ts).total_seconds()
            print(f"⏱️ [Scheduler] active_event_check_job finished in {duration:.2f}s")

    async def daily_greeting_job(self) -> None:
        """
        基於命理天氣的每日問候任務
        """
        from routes.chat import broadcast_to_user

        try:
            users = await db.user.find_many(
                where={"role": {"isNot": None}}, include={"role": True}
            )
            daily_fate = fate_engine.calculate_daily_fate()

            for user in users:
                flags = resolve_feature_flags(user.id, getattr(user.role, "id", "") if user.role else "")
                if not flags.enable_scheduler:
                    continue
                last_msg = await db.message.find_first(
                    where={"userId": user.id}, order={"createdAt": "desc"}
                )
                if last_msg:
                    time_diff = (
                        datetime.now(timezone.utc) - last_msg.createdAt
                    ).total_seconds()
                    if time_diff < 86400:
                        continue  # 24h 內有交互則跳過

                prompt = (
                    f"你是 {user.role.name}。今日五行 {daily_fate['element']} 旺。發一段日常問候。"
                )
                greeting = await llm_engine.simple_chat(prompt)

                if greeting:
                    await db.message.create(
                        data={
                            "user": {"connect": {"id": user.id}},
                            "sender": "AI",
                            "content": greeting,
                        }
                    )
                    await broadcast_to_user(
                        user.id,
                        {
                            "type": "new_message",
                            "message": {
                                "id": f"daily_{int(datetime.now().timestamp())}",
                                "sender": "AI",
                                "content": greeting,
                            },
                        },
                    )
        except Exception as e:
            print(f"❌ [Scheduler daily Error]: {e}")

    async def _select_daily_users(self, limit: int) -> List[Any]:
        return await db.user.find_many(
            where={"role": {"isNot": None}},
            include={"role": True},
            take=limit,
            order={"createdAt": "asc"},
        )

    async def run_daily_fate_weather(self) -> None:
        """
        MemOS 驅動的每日命運 + 情緒問候
        """
        from routes.chat import broadcast_to_user

        try:
            users = await self._select_daily_users(self.BATCH_LIMIT)
            for user in users:
                flags = await resolve_feature_flags(user.id, getattr(user.role, "id", "") if user.role else "")
                if not flags.enable_scheduler:
                    continue
                try:
                    memos_enabled = flags.enable_memos and await llm_engine._is_memos_enabled()
                except Exception:
                    memos_enabled = False
                if not memos_enabled:
                    continue

                try:
                    memos_user_id, mem_cube_id = await llm_engine._get_or_create_memos_link(user.id)
                except Exception as link_err:
                    print(f"⚠️ [Scheduler] MemOS link error for {user.id}: {link_err}")
                    continue

                emotion_lines: List[str] = []
                fact_lines: List[str] = []
                try:
                    mem_data = await memos_client.search_memories(
                        memos_user_id=memos_user_id,
                        mem_cube_id=mem_cube_id,
                        query="最近一周的情緒波動與重要事件",
                        top_k=6,
                    )
                    text_mems = mem_data.get("text_mem") or []
                    for cube in text_mems:
                        for mem in cube.get("memories", []):
                            meta = mem.get("metadata") or {}
                            mtype = (meta.get("type") or "").lower()
                            tags = [t.lower() for t in (meta.get("tags") or [])]
                            summary = meta.get("background") or meta.get("memory") or ""
                            if not summary:
                                continue
                            if "emotion" in tags or mtype == "emotion":
                                emotion_lines.append(f"- {summary}")
                            else:
                                fact_lines.append(f"- {summary}")
                except Exception as e:
                    print(f"⚠️ [Scheduler] MemOS search failed for {user.id}: {e}")

                emotion_block = "\n".join(emotion_lines[:3]) or "（最近情緒平穩）"
                fact_block = "\n".join(fact_lines[:3]) or "（近期無特別事件）"

                daily_fate = fate_engine.calculate_daily_fate()

                prompt = (
                    "你是 YuanPals 的命運伴侶，需要基於今日命運天氣與近期情緒/事件生成一條不打擾的問候。"
                    f"\n[今日命運] 元素：{daily_fate.get('element')}，建議：{daily_fate.get('advice')}"
                    f"\n[近期情緒]\n{emotion_block}"
                    f"\n[近期事件]\n{fact_block}"
                    "\n請用 2-3 句話表達關懷與提醒，保持簡短。"
                )

                greeting = await llm_engine.simple_chat(prompt)
                if greeting:
                    msg = await db.message.create(
                        data={
                            "user": {"connect": {"id": user.id}},
                            "sender": "AI",
                            "content": greeting,
                            "type": "text",
                        }
                    )
                    await broadcast_to_user(
                        user.id,
                        {
                            "type": "new_message",
                            "message": {"id": msg.id, "sender": "AI", "content": greeting, "type": "text"},
                        },
                    )
        except Exception as e:
            print(f"❌ [Scheduler daily_fate_weather Error]: {e}")


scheduler_engine = SchedulerEngine()
