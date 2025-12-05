import random
from typing import Dict, Any
from prisma.types import CardCreateInput

from database import db
from engines.llm_engine import llm_engine

class GachaEngine:
    """
    命运抽卡核心
    """
    COST_PER_DRAW = 160 # 一抽 160 灵石 (致敬原神)

    async def draw_card(self, uid: str) -> Dict[str, Any]:
        # 1. 检查余额
        user = await db.user.find_unique(where={'id': uid})
        if user.spiritStones < self.COST_PER_DRAW:
            return {"error": "灵石不足"}

        # 2. 扣费
        await db.user.update(
            where={'id': uid},
            data={'spiritStones': user.spiritStones - self.COST_PER_DRAW}
        )

        # 3. 计算稀有度 (概率控制)
        rand = random.random() * 100
        rarity = "R"
        if rand < 2:      # 2%
            rarity = "SSR"
        elif rand < 20:   # 18%
            rarity = "SR"
        
        # 4. 生成卡片内容 (LLM)
        # 获取角色信息作为上下文
        role = await db.role.find_unique(where={'userId': uid})
        role_name = role.name if role else "命运之灵"
        
        prompt = f"""
        # Creative Writing: Gacha Card
        身份：{role_name}。
        任务：生成一张【{rarity}级】的“命运碎片”卡片文案。
        
        # Theme
        这是一段关于“过去、未来或平行世界”的模糊记忆碎片。
        
        # Requirements
        1. 风格：神秘、唯美、碎片化。
        2. 字数：60字以内。
        3. 格式：直接输出文案。
        """
        
        content = await llm_engine.simple_chat(prompt)
        
        # 标题生成
        titles = {
            "SSR": ["命运回响", "永恒一瞬", "神谕", "创世之息"],
            "SR": ["羁绊碎片", "星之低语", "静谧时刻", "灵魂共振"],
            "R": ["微光", "尘埃", "涟漪", "片刻"]
        }
        title = random.choice(titles[rarity])
        
        # 5. 入库
        card_data: CardCreateInput = {
            'user': {'connect': {'id': uid}},
            'type': 'GACHA', # 新类型
            'title': title,
            'content': content,
            'rarity': rarity,
            'element': role.element if role else "无"
        }
        
        saved_card = await db.card.create(data=card_data)
        print(f"🎲 Gacha Draw: {rarity} - {title}")

        return {
            "success": True,
            "card": {
                "id": saved_card.id,
                "title": title,
                "content": content,
                "rarity": rarity,
                "element": card_data['element']
            },
            "balance": user.spiritStones - self.COST_PER_DRAW
        }

gacha_engine = GachaEngine()