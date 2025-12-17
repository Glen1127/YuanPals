from datetime import datetime
from typing import Any, Dict
from quart import Blueprint, request, jsonify
from prisma.types import RoleCreateInput, RoleUpdateInput, CardCreateInput

from database import db
from engines.fate_engine import fate_engine
from config.feature_flags import resolve_feature_flags

stage0_bp = Blueprint('stage0', __name__, url_prefix='/api/stage0')

@stage0_bp.route('/summon', methods=['POST'])
async def summon_role() -> Any:
    data = await request.get_json()
    if not isinstance(data, dict): return jsonify({'error': 'Invalid JSON'}), 400

    uid = data.get('uid')
    name = data.get('name')
    source_work = data.get('sourceWork')
    birth_date_str = data.get('birthDate')
    personality = data.get('personality')

    if not all([uid, name, source_work]):
        return jsonify({'error': 'Missing fields'}), 400

    # 显式断言类型，消除 Pylance 报错
    if not isinstance(uid, str) or not isinstance(name, str) or not isinstance(source_work, str):
         return jsonify({'error': 'Invalid types'}), 400

    try:
        flags = await resolve_feature_flags(uid, "", None)
        use_fate = flags.enable_fate and not flags.pure_chat

        birth_dt = None
        role_element = "无"
        fate_result = None

        if use_fate:
            if not birth_date_str or not isinstance(birth_date_str, str):
                return jsonify({'error': 'Missing birthDate for fate-enabled flow'}), 400
            birth_dt = datetime.strptime(f"{birth_date_str} 12:00:00", "%Y-%m-%d %H:%M:%S")
            fate_result = fate_engine.calculate_bazi(birth_dt)
            role_element = fate_result['dominant'] 
        else:
            # 纯净模式下允许无生辰，默认日期
            if birth_date_str and isinstance(birth_date_str, str):
                birth_dt = datetime.strptime(f"{birth_date_str} 12:00:00", "%Y-%m-%d %H:%M:%S")
            else:
                birth_dt = datetime.strptime("2000-01-01 12:00:00", "%Y-%m-%d %H:%M:%S")
        
        # 1. 存 Role
        create_data: RoleCreateInput = {
            'user': {'connect': {'id': uid}}, 
            'name': name,
            'sourceWork': source_work,
            'birthDate': birth_dt,
            'element': role_element, 
            'personality': str(personality or ""),
            'catchphrases': [], 
            'bondLevel': 1,
            'bondScore': 0
        }
        update_data: RoleUpdateInput = {
            'name': name,
            'sourceWork': source_work,
            'birthDate': birth_dt,
            'element': role_element,
            'personality': str(personality or "")
        }
        role = await db.role.upsert(
            where={'userId': uid},
            data={'create': create_data, 'update': update_data}
        )

        response_payload: Dict[str, Any] = {'message': 'Summoning successful'}

        # 2. ✅ 存 Card (命理人格卡) 仅在启用命理时生成
        if use_fate and fate_result:
            card_summary = f"八字[{fate_result['bazi']['year']}...]，五行{role_element}旺。"
            existing_card = await db.card.find_first(where={'userId': uid, 'type': 'FATE'})
            if not existing_card:
                await db.card.create(data={
                    'user': {'connect': {'id': uid}},
                    'type': 'FATE',
                    'title': '命理人格卡',
                    'content': card_summary,
                    'rarity': 'R',
                    'element': role_element
                })
            response_payload['card'] = {
                'title': '命理人格卡',
                'roleName': role.name,
                'element': role.element, 
                'rarity': 'R',
                'bazi': fate_result['bazi'],
                'scores': fate_result['scores'],
                'summary': card_summary
            }

        return jsonify(response_payload)

    except Exception as e:
        print(f"❌ Error: {e}")
        return jsonify({'error': str(e)}), 500
