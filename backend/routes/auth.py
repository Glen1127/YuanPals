# backend/routes/auth.py

from datetime import datetime, timedelta, timezone
from typing import Optional, Any

from quart import Blueprint, request, jsonify
from prisma.types import (
    UserCreateInput, 
    AuthCodeCreateInput, 
    AuthCodeUpdateInput
)

# 引入我们刚才抽取的 db
from database import db

# 创建蓝图，所有路由前缀均为 /api/auth
auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@auth_bp.route('/send-code', methods=['POST'])
async def send_code() -> Any:
    """发送验证码"""
    data = await request.get_json()
    if not data or not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400
    
    phone: Optional[str] = data.get('phone')
    email: Optional[str] = data.get('email')

    if not phone and not email:
        return jsonify({'error': 'Missing phone or email'}), 400

    code = "123456" 
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
    
    try:
        if phone:
            existing = await db.authcode.find_first(where={'phone': str(phone)})
        else:
            existing = await db.authcode.find_first(where={'email': str(email)})

        if existing:
            update_data: AuthCodeUpdateInput = {
                'code': code,
                'expiresAt': expires_at
            }
            await db.authcode.update(where={'id': existing.id}, data=update_data)
        else:
            create_data: AuthCodeCreateInput = {
                'code': code,
                'expiresAt': expires_at,
                'phone': str(phone) if phone else None,
                'email': str(email) if email else None
            }
            await db.authcode.create(data=create_data)
            
        print(f"📧 Sent code {code} to {phone or email}")
        return jsonify({'message': 'Code sent successfully'})
        
    except Exception as e:
        print(f"❌ Error in send-code: {e}")
        return jsonify({'error': str(e)}), 500


@auth_bp.route('/login', methods=['POST'])
async def login() -> Any:
    """登录/注册"""
    data = await request.get_json()
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    phone: Optional[str] = data.get('phone')
    email: Optional[str] = data.get('email')
    code: Optional[str] = data.get('code')
    nickname: Optional[str] = (data.get('nickname') or "").strip()

    if not code or (not phone and not email):
        return jsonify({'error': 'Missing credentials'}), 400

    try:
        # 验证验证码
        record = None
        if phone:
            record = await db.authcode.find_first(where={'phone': str(phone), 'code': str(code)})
        else:
            record = await db.authcode.find_first(where={'email': str(email), 'code': str(code)})

        if not record:
            return jsonify({'error': 'Invalid code'}), 401

        if record.expiresAt < datetime.now(timezone.utc):
             return jsonify({'error': 'Code expired'}), 401

        # 查找用户
        user = None
        if phone:
            user = await db.user.find_unique(where={'phone': str(phone)})
        else:
            user = await db.user.find_unique(where={'email': str(email)})

        is_new_user = False
        
        if not user:
            print("✨ Creating new user...")
            is_new_user = True
            if not nickname:
                return jsonify({'error': 'nickname required for new user'}), 400
            # 验证昵称唯一
            existing_nick = await db.user.find_first(where={'nickname': nickname})
            if existing_nick:
                return jsonify({'error': 'nickname already exists'}), 409
            user_data: UserCreateInput = {
                'phone': str(phone) if phone else None,
                'email': str(email) if email else None,
                'nickname': nickname,
                'language': 'ZH'  
            }
            user = await db.user.create(data=user_data)

        # 检查是否已有角色
        has_role = False
        role_record = await db.role.find_unique(where={'userId': user.id})
        if role_record:
            has_role = True

        return jsonify({
            'message': 'Login successful',
            'token': 'mock-jwt-token-xyz', 
            'uid': user.id,
            'nickname': user.nickname,
            'isNewUser': is_new_user, 
            'hasRole': has_role 
        })

    except Exception as e:
        print(f"❌ Error in login: {e}")
        return jsonify({'error': str(e)}), 500
