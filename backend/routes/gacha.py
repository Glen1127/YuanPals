from typing import Any
from quart import Blueprint, request, jsonify
from engines.gacha_engine import gacha_engine

gacha_bp = Blueprint('gacha', __name__, url_prefix='/api/gacha')

@gacha_bp.route('/draw', methods=['POST'])
async def draw() -> Any:
    data = await request.get_json()
    uid = data.get('uid')
    
    if not uid:
        return jsonify({'error': 'Missing uid'}), 400

    try:
        result = await gacha_engine.draw_card(uid)
        if "error" in result:
            return jsonify(result), 400
            
        return jsonify(result)

    except Exception as e:
        print(f"❌ Gacha Error: {e}")
        return jsonify({'error': str(e)}), 500