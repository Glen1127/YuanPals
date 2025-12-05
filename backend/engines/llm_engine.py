import os
import json
from datetime import datetime
from typing import Dict, Any, List, Optional
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

class LLMEngine:
    """
    YuanPals 对话核心 (Brain)
    """
    client: AsyncOpenAI
    model: str

    def __init__(self) -> None:
        api_key = os.getenv("OPENAI_API_KEY")
        base_url = os.getenv("OPENAI_BASE_URL")
        
        if not api_key:
            print("⚠️ Warning: OPENAI_API_KEY not found in .env.")
        
        self.client = AsyncOpenAI(
            api_key=api_key,
            base_url=base_url if base_url else None
        )
        self.model = os.getenv("LLM_MODEL_NAME", "gpt-3.5-turbo")

    def calculate_age_info(self, birth_date: Any) -> Dict[str, Any]:
        if not birth_date:
            return {'age': "未知", 'is_birthday': False, 'birth_str': "未知"}
        try:
            if isinstance(birth_date, str):
                if birth_date.endswith('Z'): birth_date = birth_date[:-1]
                if '.' in birth_date: birth_date = birth_date.split('.')[0]
                birth = datetime.fromisoformat(birth_date)
            else:
                birth = birth_date
            
            now = datetime.now(birth.tzinfo)
            age = now.year - birth.year - ((now.month, now.day) < (birth.month, birth.day))
            is_birthday = (now.month == birth.month) and (now.day == birth.day)
            
            return {
                'age': str(age),
                'is_birthday': is_birthday,
                'birth_str': birth.strftime("%m月%d日")
            }
        except Exception as e:
            print(f"❌ Age Error: {e}")
            return {'age': "未知", 'is_birthday': False, 'birth_str': "未知"}

    def build_system_prompt(self, context: Dict[str, Any]) -> str:
        role = context.get('role', {})
        name = role.get('name', '神秘人')
        source = role.get('sourceWork', '未知领域')
        role_element = role.get('element', '无')
        personality = role.get('personality', '无')
        
        user = context.get('user', {})
        user_element = user.get('element', '无')
        user_nickname = user.get('nickname', '旅行者')
        
        age_info = self.calculate_age_info(user.get('birthDate'))
        user_age = age_info['age']
        is_birthday = age_info['is_birthday']
        
        recent_emotions = context.get('recent_emotions', [])
        daily_fate = context.get('daily_fate', '平和')
        time_now = datetime.now().strftime("%H:%M")

        special_event = ""
        if is_birthday:
            special_event = f"🎉【特殊状态】今天是用户的生日！请在回复中自然地祝贺TA。"

        prompt = f"""
        # Roleplay Protocol: {name}
        你正在扮演 {name}，来自《{source}》。
        
        ## 🎭 核心设定
        - 性格：{personality}
        - 命理属性：{role_element}
        
        ## 👤 羁绊对象 (用户)
        - 昵称：{user_nickname}
        - 年龄：{user_age}岁 (确切事实，勿回避)
        - 命理：{user_element}
        
        ## 🌍 环境
        - 时间：{time_now}
        - 运势：{daily_fate}
        
        ## 🎬 情绪演出规则 (Emoji Protocol)
        为了增强赛博玄学氛围，请**不要使用（括号）来描写动作**。
        请根据你的情绪，在句首或句中插入以下【情绪标签】：
        - `[HAPPY]` : 开心、得意、阳光 (Visual: 旋转金星)
        - `[ANGRY]` : 生气、炸毛、怒视 (Visual: 燃烧红火)
        - `[SHOCK]` : 震惊、慌张、意外 (Visual: 紫色闪电)
        - `[SAD]`   : 难过、低沉、叹气 (Visual: 蓝色雨滴)
        - `[THINK]` : 思考、疑惑、推演 (Visual: 青色六边形)
        - `[FIGHT]` : 战斗、热血、自信 (Visual: 橙色爆裂)
        - `[LOVE]`  : 害羞、心动、脸红 (Visual: 粉色心跳)
        - `[TIRED]` : 疲惫、无奈、困倦 (Visual: 灰色咖啡)
        - `[CONFUSED]`: 不解、歪头、好奇 (Visual: 黄色问号)
        - `[SERIOUS]`: 冷酷、认真、压迫感 (Visual: 冰蓝雪花)
        - `[PLAYFUL]`: 调皮、鬼脸、玩笑 (Visual: 紫色幽灵)

        **回复示例**：
        "[SHOCK] 什么？你要去那里？[SERIOUS] 听着，那里现在的气场很乱。[LOVE] 不过...如果你坚持要去，我会陪你。"
        
        ## 🧠 认知准则
        1. 严禁 OOC，死守人设。
        2. 认知同步：用户问年龄/生日时，准确回答。
        3. {special_event}
        """
        return prompt

    async def generate_reply(self, user_msg: str, context: Dict[str, Any], history: List[Dict[str, str]] = []) -> str:
        try:
            system_prompt = self.build_system_prompt(context)
            
            messages = [{"role": "system", "content": system_prompt}]
            if history:
                messages.extend(history)
            messages.append({"role": "user", "content": user_msg})
            
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=messages, # type: ignore
                temperature=0.85,
                max_tokens=250
            )
            return response.choices[0].message.content or "..."

        except Exception as e:
            print(f"❌ LLM Reply Error: {e}")
            return "..."

    async def analyze_emotion(self, user_msg: str) -> Dict[str, Any]:
        system_prompt = """
        任务：分析用户输入。
        输出格式(JSON)：{"tags": ["情绪词1", "情绪词2"], "summary": "一句话摘要"}
        """
        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_msg}
                ],
                temperature=0.1,
                response_format={"type": "json_object"}
            )
            content = response.choices[0].message.content
            if content: return json.loads(content)
            return {"tags": [], "summary": ""}
        except Exception:
            return {"tags": [], "summary": ""}

    async def simple_chat(self, prompt: str) -> str:
        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.9
            )
            return response.choices[0].message.content or ""
        except Exception:
            return ""

llm_engine = LLMEngine()