import asyncio
import os
from quart import Quart, send_from_directory
from quart_cors import cors 
from hypercorn.config import Config
from hypercorn.asyncio import serve

from database import db
from routes.auth import auth_bp
from routes.stage0 import stage0_bp
from routes.stage1 import stage1_bp
from routes.chat import chat_bp
from routes.user import user_bp
from routes.gacha import gacha_bp
# 初始化应用，指定 static 文件夹
app = Quart(__name__, static_folder='static')
app = cors(app, allow_origin="*") 
app.json.ensure_ascii = False # type: ignore

# 注册蓝图
app.register_blueprint(auth_bp)
app.register_blueprint(stage0_bp)
app.register_blueprint(stage1_bp)
app.register_blueprint(chat_bp)
app.register_blueprint(user_bp)
app.register_blueprint(gacha_bp)
# --- ✅ 新增：静态文件路由 ---
@app.route('/static/<path:filename>')
async def serve_static(filename):
    return await send_from_directory(app.static_folder, filename)

# --- 生命周期 ---
@app.before_serving
async def startup() -> None:
    try:
        print("🔮 Connecting to Database...")
        await db.connect()
        print("✅ Database Connected.")
    except Exception as e:
        print(f"❌ Database Connection Failed: {e}")

@app.after_serving
async def shutdown() -> None:
    print("💤 Disconnecting from Database...")
    if db.is_connected():
        await db.disconnect()
    print("✅ Database Disconnected.")

@app.route('/')
async def index():
    return {"status": "YuanPals Backend Online", "version": "Phase-14-Voice"}

if __name__ == "__main__":
    # 确保 static 目录存在
    os.makedirs('static', exist_ok=True)
    
    config = Config()
    config.bind = ["127.0.0.1:5000"]
    config.use_reloader = True 
    print("🚀 YuanPals Backend Starting on http://127.0.0.1:5000")
    asyncio.run(serve(app, config))