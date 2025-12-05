from datetime import datetime
from typing import Any, Dict
from quart import Blueprint, request, jsonify
from prisma.types import RoleCreateInput, RoleUpdateInput, CardCreateInput

from database import db
from engines.fate_engine import fate_engine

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

    if not all([uid, name, source_work, birth_date_str]):
        return jsonify({'error': 'Missing fields'}), 400
    
    # 显式断言类型，消除 Pylance 报错
    if not isinstance(uid, str) or not isinstance(name, str) or not isinstance(source_work, str) or not isinstance(birth_date_str, str):
         return jsonify({'error': 'Invalid types'}), 400

    try:
        birth_dt = datetime.strptime(f"{birth_date_str} 12:00:00", "%Y-%m-%d %H:%M:%S")
        fate_result = fate_engine.calculate_bazi(birth_dt)
        role_element = fate_result['dominant'] 
        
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

        # 2. ✅ 存 Card (命理人格卡)
        card_summary = f"八字[{fate_result['bazi']['year']}...]，五行{role_element}旺。"
        
        # 检查是否已存在，避免重复刷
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

        return jsonify({
            'message': 'Summoning successful',
            'card': {
                'title': '命理人格卡',
                'roleName': role.name,
                'element': role.element, 
                'rarity': 'R',
                'bazi': fate_result['bazi'],
                'scores': fate_result['scores'],
                'summary': card_summary
            }
        })

    except Exception as e:
        print(f"❌ Error: {e}")
        return jsonify({'error': str(e)}), 500