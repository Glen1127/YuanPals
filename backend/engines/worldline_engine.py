import json
from collections import Counter
from typing import Dict, Any, Optional, List
from prisma.types import CardCreateInput

from database import db
from engines.llm_engine import llm_engine
# from engines.voice_engine import voice_engine 

class WorldlineEngine:
    """
    YuanPals 剧情推进核心
    """
    
    # 调试期阈值设低一点，方便触发
    DRIFT_THRESHOLD = 20 
    DRIFT_INCREMENT = 10 

    async def process_interaction(self, uid: str) -> Dict[str, Any]:
        progress = await db.worldlineprogress.find_unique(where={'userId': uid})
        
        if not progress:
            progress = await db.worldlineprogress.create(data={
                'user': {'connect': {'id': uid}},
                'driftValue': 0,
                'currentChapter': "1"
            })

        # 1. 先计算新值
        new_drift = progress.driftValue + self.DRIFT_INCREMENT
        triggered_event = None
        
        # 2. 🔥 核心修复：如果触发，立即重置数据库中的 Drift，防止并发重复触发
        if new_drift >= self.DRIFT_THRESHOLD:
            print(f"🌊 Worldline Triggered for User {uid}! Locking drift...")
            
            # 先把 drift 清零存库 (锁死状态)
            await db.worldlineprogress.update(
                where={'id': progress.id},
                data={'driftValue': 0} 
            )
            
            # 然后再慢慢生成剧情 (耗时操作)
            try:
                route = await self._determine_route(uid)
                event_data = await self._generate_interactive_event(uid, route)
                
                # audio_url = await voice_engine.generate_voice(event_data['narrative'], "female")
                audio_url = None

                title_map = {"情绪线": "静谧回响", "人际线": "羁绊之结", "成长线": "破晓时刻"}
                title = f"{title_map.get(route, '命运共鸣')}"
                
                role = await db.role.find_unique(where={'userId': uid})
                element = role.element if role else "无"

                card_data: CardCreateInput = {
                    'user': {'connect': {'id': uid}},
                    'type': 'STORY',
                    'title': title,
                    'content': event_data['narrative'],
                    'rarity': "SR",
                    'element': element,
                    'audioUrl': audio_url
                }
                
                saved_card = await db.card.create(data=card_data)

                triggered_event = {
                    "id": saved_card.id,
                    "route": route,
                    "title": title,
                    "narrative": event_data['narrative'],
                    "choices": event_data['choices'],
                    "audioUrl": audio_url
                }
                
                # 此时不需要再更新 drift 了，因为前面已经清零了
                # 但我们需要把 new_drift 设为 0 返回给前端
                new_drift = 0

            except Exception as e:
                print(f"❌ Worldline Gen Failed: {e}")
                # 如果生成失败，把 drift 加回去？或者就这样算了，避免死循环
        
        else:
            # 没触发剧情，正常累加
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
        memories = await db.vaultmemory.find_many(where={'userId': uid}, order={'createdAt': 'desc'}, take=10)
        tags: List[str] = []
        for mem in memories:
            if mem.emotions: tags.extend(mem.emotions)
        if not tags: return "成长线"

        emotion_keywords = {'焦虑', '难过', '迷茫', '累', '痛苦', '孤独'}
        relation_keywords = {'吵架', '喜欢', '朋友', '父母', '同事', '爱'}
        counts = Counter(tags)
        score_emotion = sum(counts[k] for k in counts if k in emotion_keywords)
        score_relation = sum(counts[k] for k in counts if k in relation_keywords)
        
        if score_emotion > score_relation: return "情绪线"
        elif score_relation > score_emotion: return "人际线"
        else: return "成长线"

    async def _generate_interactive_event(self, uid: str, route: str) -> Dict[str, Any]:
        role = await db.role.find_unique(where={'userId': uid})
        role_name = role.name if role else "TA"
        prompt = f"""
        # Task: Interactive Visual Novel Generation
        身份：{role_name}。
        路线：【{route}】。
        请生成一段简短的"视觉小说"剧情片段。
        # Output JSON Format:
        {{
            "narrative": "剧情旁白(80字内)",
            "choices": [
                {{"text": "选项A(动作/语言)", "effect": "bonding_up"}},
                {{"text": "选项B(动作/语言)", "effect": "growth_up"}}
            ]
        }}
        """
        try:
            response = await llm_engine.client.chat.completions.create(
                model=llm_engine.model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.8,
                response_format={"type": "json_object"}
            )
            return json.loads(response.choices[0].message.content)
        except Exception as e:
            print(f"❌ Story Gen Error: {e}")
            return {"narrative": "命运的迷雾...", "choices": [{"text": "继续", "effect": "growth"}]}

worldline_engine = WorldlineEngine()