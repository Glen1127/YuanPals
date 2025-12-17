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
from routes.admin import admin_bp
from routes.admin_capabilities import admin_caps_bp
from engines.scheduler_engine import scheduler_engine

app = Quart(__name__, static_folder='static')

# ✅ CORS 配置修復：允許緩存控制頭部
app = cors(
    app, 
    allow_origin="*", 
    allow_headers=["Content-Type", "Authorization", "Accept", "Cache-Control", "Pragma", "X-Requested-With"],
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"]
)

# 註冊業務藍圖
app.register_blueprint(auth_bp)
app.register_blueprint(stage0_bp)
app.register_blueprint(stage1_bp)
app.register_blueprint(chat_bp)
app.register_blueprint(user_bp)
app.register_blueprint(gacha_bp)
app.register_blueprint(admin_bp)
app.register_blueprint(admin_caps_bp)

@app.route('/static/<path:filename>')
async def serve_static(filename):
    return await send_from_directory(app.static_folder, filename)

@app.before_serving
async def startup() -> None:
    try:
        print("🔮 [DB] Connecting...")
        await db.connect()
        print("✅ [DB] Connected.")
        scheduler_engine.start()
    except Exception as e:
        print(f"❌ [Startup Error]: {e}")

@app.after_serving
async def shutdown() -> None:
    print("🔻 [System] Finalizing cleanup...")
    try:
        scheduler_engine.stop()
        if db.is_connected():
            await db.disconnect()
    except:
        pass

@app.route('/')
async def index():
    return {"status": "YuanPals Backend Online", "version": "v1.1-Soul"}

if __name__ == "__main__":
    os.makedirs('static', exist_ok=True)
    
    config = Config()
    config.bind = ["127.0.0.1:5000"]
    config.use_reloader = False 

    print("\n" + "🚀" * 5 + " YuanPals Running on 5000 " + "🚀" * 5)
    
    # 直接啟動，不再嘗試 Python 層面的信號捕獲，信號將由下方的 Shell 腳本接管
    asyncio.run(serve(app, config))
