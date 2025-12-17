import asyncio
import json
from datetime import datetime
from typing import Any, Dict, List
from quart import Blueprint, request, jsonify, make_response
from database import db
from engines.llm_engine import llm_engine
from engines.worldline_engine import worldline_engine
from config.feature_flags import resolve_feature_flags

chat_bp = Blueprint('chat', __name__, url_prefix='/api/chat')
USER_QUEUES: Dict[str, asyncio.Queue] = {}
USER_LOCKS: Dict[str, asyncio.Lock] = {}
# 标记用户是否有未处理的故事事件，未完成前禁止继续对话
STORY_PENDING: Dict[str, bool] = {}

async def broadcast_to_user(uid: str, data: dict):
    if uid in USER_QUEUES:
        await USER_QUEUES[uid].put(data)

@chat_bp.route('/events', methods=['GET'])
async def sse_events() -> Any:
    uid = request.args.get('uid')
    if not uid:
        return jsonify({'error': 'Missing uid'}), 400
    if uid not in USER_QUEUES:
        USER_QUEUES[uid] = asyncio.Queue()

    async def event_generator():
        try:
            while True:
                data = await USER_QUEUES[uid].get()
                yield f"data: {json.dumps(data)}\n\n"
        except asyncio.CancelledError:
            raise

    response = await make_response(event_generator(), {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no'
    })
    response.timeout = None
    return response

@chat_bp.route('/history', methods=['GET'])
async def get_history() -> Any:
    uid = request.args.get('uid')
    if not uid:
        return jsonify({'error': 'Missing uid'}), 400
    messages = await db.message.find_many(where={'userId': uid}, order={'createdAt': 'asc'})
    formatted = []
    for m in messages:
        msg_type = getattr(m, 'type', 'text')
        item = {'id': m.id, 'sender': m.sender, 'content': m.content, 'type': msg_type}
        if msg_type == 'story':
            try:
                item['event'] = json.loads(m.content)
                item['content'] = ""
            except Exception:
                item['type'] = 'text'
        formatted.append(item)
    return jsonify({'messages': formatted})

@chat_bp.route('/send', methods=['POST'])
async def send_message() -> Any:
    data = await request.get_json()
    uid, content = data.get('uid'), data.get('content')
    if not uid:
        return jsonify({'error': 'Missing uid'}), 400
    if STORY_PENDING.get(uid):
        return jsonify({'error': '请先完成当前世界线事件后再继续对话'}), 409
    if uid not in USER_LOCKS:
        USER_LOCKS[uid] = asyncio.Lock()

    try:
        async with USER_LOCKS[uid]:
            await db.message.create(data={
                'user': {'connect': {'id': uid}},
                'sender': 'USER',
                'content': content,
                'type': 'text'
            })
            role = await db.role.find_unique(where={'userId': uid})
            flags = await resolve_feature_flags(uid, getattr(role, "id", "") if role else "")

            recent_msgs = await db.message.find_many(where={'userId': uid}, order={'createdAt': 'desc'}, take=10)
            history = [{"role": ("user" if m.sender == "USER" else "assistant"), "content": m.content} for m in reversed(recent_msgs)]

            # recent_msgs 已包含当前用户消息，避免重复追加
            chat_messages = [*history]

            reply_text = await llm_engine.chat_with_memory(uid, chat_messages)
            ai_msg = await db.message.create(data={
                'user': {'connect': {'id': uid}},
                'sender': 'AI',
                'content': reply_text
            })

            async def side_effects():
                try:
                    new_facts = await llm_engine.extract_facts(content)
                    for f in new_facts:
                        await db.userfact.create(data={
                            'user': {'connect': {'id': uid}},
                            'category': f.get('category', 'general'),
                            'content': f.get('content', ''),
                            'confidence': f.get('confidence', 1)
                        })
                        trigger_raw = f.get('trigger_at')
                        if trigger_raw:
                            try:
                                trigger_dt = datetime.fromisoformat(trigger_raw)
                                await db.scheduledevent.create(data={
                                    'user': {'connect': {'id': uid}},
                                    'type': 'PRECISION_CARE',
                                    'triggerAt': trigger_dt,
                                    'context': f.get('content', ''),
                                    'status': 'PENDING'
                                })
                            except Exception as parse_err:
                                print(f"⚠️ Trigger parse failed: {parse_err}")

                    # 情緒分析並寫入 VaultMemory
                    emotion = await llm_engine.analyze_emotion(content)
                    if emotion and isinstance(emotion, dict):
                        tags = emotion.get('tags') or []
                        summary = emotion.get('summary') or ""
                        if tags:
                            await db.vaultmemory.create(data={
                                'user': {'connect': {'id': uid}},
                                'summary': summary,
                                'emotions': tags
                            })

                    if flags.enable_worldline:
                        wl_result = await worldline_engine.process_interaction(uid)
                        if wl_result.get('event'):
                            STORY_PENDING[uid] = True
                            await db.message.create(data={
                                'user': {'connect': {'id': uid}},
                                'sender': 'SYSTEM',
                                'content': json.dumps(wl_result['event']),
                                'type': 'story'
                            })
                            await broadcast_to_user(uid, {'type': 'story_event', 'data': wl_result['event']})
                        await broadcast_to_user(uid, {'type': 'drift_update', 'data': {'current': wl_result.get('current_drift', 0), 'max': wl_result.get('max_drift', 30)}})
                except Exception as e:
                    print(f"⚠️ Async Side Task Error: {e}")

            asyncio.create_task(side_effects())

            return jsonify({'reply': reply_text, 'id': ai_msg.id, 'status': 'captured'})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@chat_bp.route('/choice', methods=['POST'])
async def handle_choice() -> Any:
    data = await request.get_json()
    uid, choice_text, effect = data.get('uid'), data.get('text'), data.get('effect')
    try:
        role = await db.role.find_unique(where={'userId': uid})
        if role:
            increment = 10 if "bonding" in effect else 5
            await db.role.update(where={'id': role.id}, data={'bondScore': role.bondScore + increment})

        await db.message.create(data={
            'user': {'connect': {'id': uid}},
            'sender': 'USER',
            'content': f"【做出選擇】{choice_text}",
            'type': 'text'
        })
        reaction = await llm_engine.simple_chat(f"你是 {role.name if role else 'TA'}。用戶剛才選擇了：{choice_text}。請簡短反饋。")
        if reaction:
            msg = await db.message.create(data={
                'user': {'connect': {'id': uid}},
                'sender': 'AI',
                'content': reaction
            })
            await broadcast_to_user(uid, {'type': 'new_message', 'message': {'id': msg.id, 'sender': 'AI', 'content': reaction, 'type': 'text'}})
        # 世界線選擇完成，解除對話鎖
        STORY_PENDING[uid] = False
        return jsonify({'status': 'ok'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500
