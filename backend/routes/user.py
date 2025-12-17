from typing import Any
from quart import Blueprint, request, jsonify
from database import db
# ✅ 引入命理引擎
from engines.fate_engine import fate_engine
from collections import Counter
from datetime import datetime, timedelta, timezone
from capabilities.capability_resolver import resolve_capabilities

user_bp = Blueprint('user', __name__, url_prefix='/api/user')

@user_bp.route('/status', methods=['GET'])
async def get_user_status() -> Any:
    """获取用户状态 + 今日命理天气"""
    uid = request.args.get('uid')
    if not uid: return jsonify({'error': 'Missing uid'}), 400

    try:
        user = await db.user.find_unique(where={'id': uid}, include={'role': True})
        if not user: return jsonify({'error': 'User not found'}), 404
        
        current_stage = 0
        role_name = ""
        role_id = ""
        
        if user.role:
            current_stage = 1
            role_name = user.role.name
            role_id = user.role.id
            if user.birthDate:
                current_stage = 2

        # 若命理/世界线未启用，直接跳过 stage1
        try:
            caps = await resolve_capabilities(uid, role_id)
            if "fate.tint" not in caps and "worldline.soft" not in caps and "worldline.hard" not in caps:
                if current_stage >= 1:
                    current_stage = 2
        except Exception as e:
            print(f"⚠️ status capability resolve failed: {e}")

        # ✅ 新增：计算今日天气
        daily_fate = fate_engine.calculate_daily_fate()

        return jsonify({
            'uid': user.id,
            'nickname': user.nickname,
            'stage': current_stage,
            'roleName': role_name,
            'element': user.element,
            # 返回天气数据
            'dailyFate': daily_fate 
        })
    except Exception as e:
        print(f"❌ Status Error: {e}")
        return jsonify({'error': str(e)}), 500

@user_bp.route('/cards', methods=['GET'])
async def get_user_cards() -> Any:
    uid = request.args.get('uid')
    if not uid: return jsonify({'error': 'Missing uid'}), 400

    try:
        cards = await db.card.find_many(
            where={'userId': uid},
            order={'createdAt': 'desc'}
        )
        
        formatted = [{
            'id': c.id,
            'type': c.type,
            'title': c.title,
            'content': c.content,
            'rarity': c.rarity,
            'element': c.element,
            'createdAt': c.createdAt.isoformat()
        } for c in cards]

        return jsonify({'cards': formatted})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@user_bp.route('/emotions', methods=['GET'])
async def get_user_emotions() -> Any:
    """聚合用戶的情緒分佈"""
    uid = request.args.get('uid')
    if not uid: return jsonify({'error': 'Missing uid'}), 400
    try:
        memories = await db.vaultmemory.find_many(
            where={'userId': uid},
            order={'createdAt': 'desc'},
            take=200
        )
        counter = Counter()
        for mem in memories:
            tags = getattr(mem, 'emotions', []) or []
            for t in tags:
                counter[t] += 1

        total = sum(counter.values()) or 1
        distribution = {k: v for k, v in counter.items()}
        percentages = {k: round(v * 100 / total, 2) for k, v in counter.items()}

        recent_summary = [getattr(mem, 'summary', '') for mem in memories[:10] if getattr(mem, 'summary', '')]

        return jsonify({
            'counts': distribution,
            'percentages': percentages,
            'recentSummaries': recent_summary
        })
    except Exception as e:
        print(f"❌ Emotions Error: {e}")
        return jsonify({'error': str(e)}), 500
