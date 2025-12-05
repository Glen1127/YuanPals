import json
from collections import Counter
from typing import Dict, Any, Optional, List
from prisma.types import CardCreateInput

from database import db
from engines.llm_engine import llm_engine
# ✅ 引入声音引擎
from engines.voice_engine import voice_engine

class WorldlineEngine:
    """
    YuanPals 剧情推进核心
    """
    
    # 为了测试方便，你可以把这个值调小 (例如 30)
    DRIFT_THRESHOLD = 50 
    DRIFT_INCREMENT = 10 

    async def process_interaction(self, uid: str) -> Dict[str, Any]:
        progress = await db.worldlineprogress.find_unique(where={'userId': uid})
        
        if not progress:
            progress = await db.worldlineprogress.create(data={
                'user': {'connect': {'id': uid}},
                'driftValue': 0,
                'currentChapter': "1"
            })

        new_drift = progress.driftValue + self.DRIFT_INCREMENT
        triggered_event = None
        
        if new_drift >= self.DRIFT_THRESHOLD:
            print(f"🌊 Worldline Triggered for User {uid}!")
            route = await self._determine_route(uid)
            event_content = await self._generate_event_content(uid, route)
            new_drift = 0 
            
            title_map = {
                "情绪线": "静谧回响",
                "人际线": "羁绊之结",
                "成长线": "破晓时刻"
            }
            title = f"{title_map.get(route, '命运共鸣')}"
            rarity = "SR"
            
            role = await db.role.find_unique(where={'userId': uid})
            element = role.element if role else "无"

            # ✅ 新增：生成语音
            print("🎙️ Generating Voice...")
            # 简单判断性别，这里默认用女声，你可以根据 role.name 或 personality 扩展逻辑
            audio_url = await voice_engine.generate_voice(event_content, "female")

            card_data: CardCreateInput = {
                'user': {'connect': {'id': uid}},
                'type': 'EVENT',
                'title': title,
                'content': event_content,
                'rarity': rarity,
                'element': element,
                'audioUrl': audio_url # 存入数据库
            }
            
            saved_card = await db.card.create(data=card_data)
            print(f"💾 Card Saved with Audio: {saved_card.id}")

            triggered_event = {
                "id": saved_card.id,
                "route": route,
                "content": event_content,
                "title": title,
                "rarity": rarity,
                "audioUrl": audio_url # 返回给前端
            }

        await db.worldlineprogress.update(
            where={'id': progress.id},
            data={'driftValue': new_drift}
        )

        return {
            "current_drift": new_drift,
            "max_drift": self.DRIFT_THRESHOLD,
            "event": triggered_event 
        }

    async def _determine_route(self, uid: str) -> str:
        memories = await db.vaultmemory.find_many(
            where={'userId': uid},
            order={'createdAt': 'desc'},
            take=10
        )
        
        tags: List[str] = []
        for mem in memories:
            if mem.emotions:
                tags.extend(mem.emotions)
            
        if not tags: return "成长线"

        emotion_keywords = {'焦虑', '难过', '迷茫', '累', '痛苦', '孤独', '内耗'}
        relation_keywords = {'吵架', '喜欢', '朋友', '父母', '同事', '爱', '在意'}
        
        counts = Counter(tags)
        score_emotion = sum(counts[k] for k in counts if k in emotion_keywords)
        score_relation = sum(counts[k] for k in counts if k in relation_keywords)
        
        if score_emotion > score_relation: return "情绪线"
        elif score_relation > score_emotion: return "人际线"
        else: return "成长线"

    async def _generate_event_content(self, uid: str, route: str) -> str:
        role = await db.role.find_unique(where={'userId': uid})
        role_name = role.name if role else "TA"
        
        route_guide = ""
        if route == "情绪线":
            route_guide = "描述在低谷时的治愈瞬间。"
        elif route == "人际线":
            route_guide = "描述关系拉近的瞬间。"
        else:
            route_guide = "描述用户成长的闪光点。"

        prompt = f"""
        Creative Writing Task: Capturing a Fated Moment
        身份：{role_name}。
        任务：写一段【{route}】的剧情卡片文案。
        {route_guide}
        要求：
        1. 极具文学感，深情。
        2. 感官描写丰富。
        3. 字数：80字以内（方便生成语音）。
        4. 直接输出文案，不要标题。
        """
        
        content = await llm_engine.simple_chat(prompt)
        return content or "命运的齿轮开始转动..."

worldline_engine = WorldlineEngine()