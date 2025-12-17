import asyncio
from prisma import Prisma

async def main():
    print("🔍 1. 初始化 Prisma 客户端...")
    db = Prisma()
    
    print("⏳ 2. 尝试连接数据库 (超时设定为 5秒)...")
    try:
        # 强制设置 5秒 超时，防止无限死等
        await asyncio.wait_for(db.connect(), timeout=5.0)
        print("✅ 3. 连接成功！数据库是通的。")
        await db.disconnect()
    except asyncio.TimeoutError:
        print("❌ 3. 连接超时！数据库没有响应 (Hanging)。")
        print("   -> 可能性 A: Docker 端口映射卡死")
        print("   -> 可能性 B: 防火墙/VPN 拦截了本地回环流量")
    except Exception as e:
        print(f"❌ 3. 连接报错: {e}")
        print("   -> 可能性: 密码错误 / 数据库不存在 / 端口不对")

if __name__ == "__main__":
    asyncio.run(main())