from datetime import datetime
from typing import Any, Dict
from quart import Blueprint, request, jsonify
from prisma.types import UserUpdateInput, CardCreateInput

from database import db
from engines.fate_engine import fate_engine

stage1_bp = Blueprint('stage1', __name__, url_prefix='/api/stage1')

@stage1_bp.route('/bind', methods=['POST'])
async def bind_fate() -> Any:
    data = await request.get_json()
    if not isinstance(data, dict): return jsonify({'error': 'Invalid JSON'}), 400

    uid = data.get('uid')
    birth_date_str = data.get('birthDate') 
    birth_time_str = data.get('birthTime') 

    if not all([uid, birth_date_str]):
        return jsonify({'error': 'Missing fields'}), 400
        
    if not isinstance(uid, str) or not isinstance(birth_date_str, str):
         return jsonify({'error': 'Invalid types'}), 400
         
    if not birth_time_str or not isinstance(birth_time_str, str):
        birth_time_str = "12:00"

    try:
        user_dt = datetime.strptime(f"{birth_date_str} {birth_time_str}:00", "%Y-%m-%d %H:%M:%S")
        user_fate = fate_engine.calculate_bazi(user_dt)
        user_element = str(user_fate['me_element'])

        # 1. 更新 User
        await db.user.update(where={'id': uid}, data={
            'birthDate': user_dt,
            'birthTime': birth_time_str,
            'element': user_element
        })

        role = await db.role.find_unique(where={'userId': uid})
        if not role or not role.birthDate:
            return jsonify({'error': 'Role not found'}), 400

        # 2. 计算合盘
        bond_result = fate_engine.calculate_bond(user_dt, role.birthDate)
        card_data = bond_result['card']

        # 3. ✅ 存 Card (星缘卡)
        existing_card = await db.card.find_first(where={'userId': uid, 'type': 'BOND'})
        if not existing_card:
            await db.card.create(data={
                'user': {'connect': {'id': uid}},
                'type': 'BOND',
                'title': card_data['bondName'], # 使用合盘标题
                'content': card_data['summary'],
                'rarity': card_data['rarity'],
                'element': user_element # 存用户的五行
            })

        return jsonify({
            'message': 'Binding successful',
            'data': bond_result
        })

    except Exception as e:
        print(f"❌ Error: {e}")
        return jsonify({'error': str(e)}), 500