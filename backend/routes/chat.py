from typing import Any, Dict, List
from quart import Blueprint, request, jsonify

from database import db
from engines.llm_engine import llm_engine
from engines.worldline_engine import worldline_engine
from engines.fate_engine import fate_engine

chat_bp = Blueprint('chat', __name__, url_prefix='/api/chat')

@chat_bp.route('/history', methods=['GET'])
async def get_history() -> Any:
    uid = request.args.get('uid')
    if not uid: return jsonify({'error': 'Missing uid'}), 400
    
    messages = await db.message.find_many(
        where={'userId': uid},
        order={'createdAt': 'asc'},
        take=50
    )
    formatted = [{'id': m.id, 'sender': m.sender, 'content': m.content} for m in messages]
    return jsonify({'messages': formatted})

@chat_bp.route('/send', methods=['POST'])
async def send_message() -> Any:
    data = await request.get_json()
    if not isinstance(data, dict): return jsonify({'error': 'Invalid JSON'}), 400

    uid = data.get('uid')
    content = data.get('content')

    if not uid or not content: return jsonify({'error': 'Missing fields'}), 400

    try:
        # 1. 存入用户消息
        await db.message.create(data={'user': {'connect': {'id': uid}}, 'sender': 'USER', 'content': content})

        # 2. 构建 Context
        role = await db.role.find_unique(where={'userId': uid})
        user = await db.user.find_unique(where={'id': uid})
        
        if not role or not user: return jsonify({'error': 'Role/User not found'}), 404

        # 获取记忆
        recent_memories = await db.vaultmemory.find_many(
            where={'userId': uid},
            order={'createdAt': 'desc'},
            take=3
        )
        emotion_pool = []
        last_summary = "无"
        if recent_memories:
            for mem in recent_memories:
                if mem.emotions: emotion_pool.extend(mem.emotions)
            last_summary = recent_memories[0].summary

        unique_emotions = list(set(emotion_pool))[:5]
        daily_fate = fate_engine.calculate_daily_fate()

        context = {
            'role': {
                'name': role.name,
                'sourceWork': role.sourceWork,
                'element': role.element,
                'personality': role.personality,
                'bondLevel': role.bondLevel
            },
            'user': {
                'nickname': user.nickname, # ✅ 传入昵称
                'element': user.element,
                'birthDate': user.birthDate # ✅ 传入生日
            },
            'recent_emotions': unique_emotions,
            'last_summary': last_summary,
            'daily_fate': f"{daily_fate['element']}旺"
        }
        
        # 获取历史记录
        recent_msgs = await db.message.find_many(
            where={'userId': uid},
            order={'createdAt': 'desc'},
            take=10
        )
        recent_msgs.reverse()
        history_context = []
        for msg in recent_msgs:
            if msg.content != content: 
                role_tag = "user" if msg.sender == "USER" else "assistant"
                history_context.append({"role": role_tag, "content": msg.content})

        # 3. 生成回复
        reply_text = await llm_engine.generate_reply(content, context, history_context)

        await db.message.create(data={'user': {'connect': {'id': uid}}, 'sender': 'AI', 'content': reply_text})

        # 4. 情绪分析
        analysis = await llm_engine.analyze_emotion(content)
        if analysis.get('tags'):
            await db.vaultmemory.create(data={
                'user': {'connect': {'id': uid}},
                'summary': analysis.get('summary', ''),
                'emotions': analysis.get('tags', [])
            })

        # 5. Worldline Drift
        worldline_data = await worldline_engine.process_interaction(uid)

        return jsonify({
            'reply': reply_text,
            'sender': 'AI',
            'debug_analysis': analysis,
            'worldline': worldline_data 
        })

    except Exception as e:
        print(f"❌ Chat Error: {e}")
        return jsonify({'error': str(e)}), 500