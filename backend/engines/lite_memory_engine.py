# backend/engines/lite_memory_engine.py
import re
from collections import Counter
from typing import Any, Dict, List, Optional

from database import db
from prisma import fields


class LiteMemoryEngine:
    """
    轻量记忆：仅本地规则，不调用外部服务。
    """

    POSITIVE_WORDS = ["开心", "高兴", "喜欢", "满意", "愉快", "爱", "幸福", "舒服", "放松", "兴奋"]
    NEGATIVE_WORDS = ["难过", "伤心", "生气", "烦", "疲惫", "累", "崩溃", "郁闷", "焦虑", "担心", "害怕", "紧张", "失望", "讨厌"]
    INTENSIFIERS = ["很", "特别", "非常", "超级", "爆炸", "极其", "太", "so", "sooo"]

    TAG_MAP = {
        "焦虑": "anxious",
        "担心": "anxious",
        "害怕": "afraid",
        "紧张": "anxious",
        "疲惫": "tired",
        "累": "tired",
        "崩溃": "stressed",
        "生气": "angry",
        "烦": "annoyed",
        "愉快": "happy",
        "开心": "happy",
        "高兴": "happy",
        "失望": "sad",
        "难过": "sad",
        "伤心": "sad",
        "兴奋": "excited",
    }

    def _score_emotion(self, text: str) -> Dict[str, Any]:
        valence = 0
        arousal = 1
        tags: List[str] = []

        for w in self.POSITIVE_WORDS:
            if w in text:
                valence += 1
                tags.append(self.TAG_MAP.get(w, "happy"))
        for w in self.NEGATIVE_WORDS:
            if w in text:
                valence -= 1
                tags.append(self.TAG_MAP.get(w, "sad"))

        if any(w in text for w in self.INTENSIFIERS):
            arousal += 1
        arousal = min(max(arousal, 0), 3)
        valence = max(min(valence, 2), -2)

        # 去重并保留顺序
        seen = set()
        uniq_tags = []
        for t in tags:
            if t not in seen:
                uniq_tags.append(t)
                seen.add(t)
        return {"valence": valence, "arousal": arousal, "tags": uniq_tags[:3]}

    async def log_emotion(self, user_id: str, role_id: Optional[str], text: str, source_msg_id: Optional[str] = None) -> None:
        if not user_id:
            return
        score = self._score_emotion(text)
        tags = score.get("tags", [])
        if not isinstance(tags, list):
            tags = []
        try:
            await db.emotionlog.create(
                data={
                    "userId": user_id,
                    "roleId": role_id,
                    "sourceMsgId": source_msg_id,
                    "valence": score["valence"],
                    "arousal": score["arousal"],
                    # 直接写数组，满足 Json 类型
                    "tags": fields.Json(list(tags)),
                }
            )
        except Exception as e:
            print(f"⚠️ LiteMemory log_emotion failed: {e}")

    def _regex_extract(self, text: str) -> List[Dict[str, Any]]:
        candidates: List[Dict[str, Any]] = []
        lowered = text.lower()

        like_match = re.findall(r"(喜欢|爱吃|爱喝|爱看|爱玩)([^，。！？.!?]+)", text)
        for _, obj in like_match:
            candidates.append({"key": "preference.like", "value": obj.strip(), "confidence": 0.7, "negated": False})
        dislike_match = re.findall(r"(不喜欢|讨厌|不爱)([^，。！？.!?]+)", text)
        for _, obj in dislike_match:
            candidates.append({"key": "preference.dislike", "value": obj.strip(), "confidence": 0.7, "negated": True})

        plan_match = re.findall(r"(明天|周末|后天|下周|今晚|今天晚上)[^，。！？.!?]*?(要|准备|打算|会|想要)([^，。！？.!?]+)", text)
        for when, _, action in plan_match:
            candidates.append({"key": "plan.next", "value": f"{when} {action}".strip(), "confidence": 0.65, "negated": False})

        status_match = re.findall(r"(最近|这几天|我现在)[^，。！？.!?]*?(在|很|特别|非常)([^，。！？.!?]+)", text)
        for _, _, state in status_match:
            candidates.append({"key": "status.current", "value": state.strip(), "confidence": 0.6, "negated": False})

        identity_match = re.findall(r"(我是|我在)([^，。！？.!?]+?)(工作|上班|任职|学习|读书)?", text)
        for prefix, obj, suffix in identity_match:
            val = f"{prefix}{obj}{suffix or ''}".strip()
            candidates.append({"key": "profile.identity", "value": val, "confidence": 0.65, "negated": False})

        relation_match = re.findall(r"我和([^，。！？.!?]+)", text)
        for obj in relation_match:
            candidates.append({"key": "relationship", "value": obj.strip(), "confidence": 0.55, "negated": False})

        goal_match = re.findall(r"(我想要|我希望|我想)([^，。！？.!?]+)", text)
        for _, obj in goal_match:
            candidates.append({"key": "goal", "value": obj.strip(), "confidence": 0.6, "negated": False})

        return candidates

    async def extract_facts(self, user_id: str, role_id: Optional[str], text: str, source_msg_id: Optional[str] = None) -> None:
        try:
            facts = self._regex_extract(text)
            for fact in facts:
                await db.factcandidate.create(
                    data={
                        "userId": user_id,
                        "roleId": role_id,
                        "key": fact["key"],
                        "value": fact["value"],
                        "confidence": fact.get("confidence", 0.6),
                        "negated": fact.get("negated", False),
                        "sourceMsgId": source_msg_id,
                    }
                )
        except Exception as e:
            print(f"⚠️ LiteMemory extract_facts failed: {e}")

    async def get_memory_summary(self, user_id: str, role_id: Optional[str], window: int = 20) -> str:
        try:
            em_logs = await db.emotionlog.find_many(
                where={"userId": user_id, "roleId": role_id},
                order={"createdAt": "desc"},
                take=window,
            )
            fact_logs = await db.factcandidate.find_many(
                where={"userId": user_id, "roleId": role_id},
                order={"createdAt": "desc"},
                take=window,
            )
        except Exception as e:
            print(f"⚠️ LiteMemory summary fetch failed: {e}")
            return ""

        if not em_logs and not fact_logs:
            return ""

        # 情绪汇总
        valences = [getattr(e, "valence", 0) for e in em_logs if hasattr(e, "valence")]
        arousals = [getattr(e, "arousal", 0) for e in em_logs if hasattr(e, "arousal")]
        tags_counter = Counter()
        for e in em_logs:
            tags = getattr(e, "tags", []) or []
            if isinstance(tags, list):
                tags_counter.update([str(t) for t in tags])

        avg_val = sum(valences) / len(valences) if valences else 0
        max_arousal = max(arousals) if arousals else 0
        top_tags = [tag for tag, _ in tags_counter.most_common(3)]

        mood_trend = "中性"
        if avg_val > 0.5:
            mood_trend = "偏积极"
        elif avg_val < -0.5:
            mood_trend = "偏消极"

        emotion_summary = f"近期情绪趋势：{mood_trend}；峰值强度：{max_arousal}；常见标签：{', '.join(top_tags) or '暂无'}。"

        # 事实摘要
        fact_lines: List[str] = []
        for fact in fact_logs:
            key = getattr(fact, "key", "")
            val = getattr(fact, "value", "")
            if not val:
                continue
            prefix = "不" if getattr(fact, "negated", False) else ""
            fact_lines.append(f"- {key}: {prefix}{val}")
            if len(fact_lines) >= 5:
                break

        fact_summary = "近期关键事实：\n" + ("\n".join(fact_lines) if fact_lines else "暂无显式事实。")

        summary = emotion_summary + "\n" + fact_summary
        return summary[:800]

    async def recent_emotion_overview(self, user_id: str, role_id: Optional[str], window: int = 20) -> Dict[str, Any]:
        try:
            em_logs = await db.emotionlog.find_many(
                where={"userId": user_id, "roleId": role_id},
                order={"createdAt": "desc"},
                take=window,
            )
        except Exception as e:
            print(f"⚠️ LiteMemory recent_emotion_overview failed: {e}")
            return {}

        if not em_logs:
            return {}

        valences = [getattr(e, "valence", 0) for e in em_logs if hasattr(e, "valence")]
        arousals = [getattr(e, "arousal", 0) for e in em_logs if hasattr(e, "arousal")]
        tags_counter = Counter()
        for e in em_logs:
            tags = getattr(e, "tags", []) or []
            if isinstance(tags, list):
                tags_counter.update([str(t) for t in tags])

        avg_val = sum(valences) / len(valences) if valences else 0
        max_arousal = max(arousals) if arousals else 0
        top_tags = [tag for tag, _ in tags_counter.most_common(3)]

        return {"avg_valence": avg_val, "max_arousal": max_arousal, "top_tags": top_tags}


lite_memory_engine = LiteMemoryEngine()
