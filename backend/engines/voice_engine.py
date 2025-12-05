# backend/engines/voice_engine.py

import os
import uuid
import edge_tts
from typing import Optional

class VoiceEngine:
    """
    YuanPals 声音核心
    使用 Edge-TTS 生成角色语音，无需 API Key，完全免费。
    """
    
    # 预设声音映射 (你可以根据角色性格动态选择)
    # 常用中文声音:
    # zh-CN-XiaoxiaoNeural (女，温暖，适合大多数女性角色)
    # zh-CN-YunxiNeural (男，清亮，适合少年/青年)
    # zh-CN-YunjianNeural (男，稳重)
    # zh-CN-XiaoyiNeural (女，清脆)
    DEFAULT_VOICE = "zh-CN-XiaoxiaoNeural"

    def __init__(self) -> None:
        # 确保存放音频的目录存在
        self.static_dir = os.path.join(os.getcwd(), "static")
        os.makedirs(self.static_dir, exist_ok=True)

    async def generate_voice(self, text: str, role_gender: str = "female") -> Optional[str]:
        """
        生成语音文件，返回相对 URL (例如: /static/xxx.mp3)
        """
        try:
            # 1. 选择声线
            voice = self.DEFAULT_VOICE
            if role_gender == "male":
                voice = "zh-CN-YunxiNeural"
            
            # 2. 生成唯一文件名
            filename = f"voice_{uuid.uuid4().hex}.mp3"
            output_path = os.path.join(self.static_dir, filename)
            
            # 3. 调用 Edge-TTS 生成
            communicate = edge_tts.Communicate(text, voice)
            await communicate.save(output_path)
            
            print(f"🎙️ Voice Generated: {filename}")
            
            # 4. 返回前端可访问的 URL
            return f"/static/{filename}"
            
        except Exception as e:
            print(f"❌ Voice Generation Error: {e}")
            return None

voice_engine = VoiceEngine()