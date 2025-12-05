#!/bin/bash

# --- 配置區 ---
SERVER_IP="8.162.7.60"
SERVER_USER="root"
SERVER_PATH="/root/yuanpals/YuanPals"

# 🛑 1. 本地構建 (Local Build)
echo "🏭 [1/4] 開始本地構建前端..."
echo "    - 目標環境: 生產環境 (Production)"
echo "    - API 地址: http://$SERVER_IP/api"

# 进入前端目录
cd frontend

# 注入生產環境變量並構建
# 這是解決 CPU 過載的關鍵：用你電腦的 CPU 跑編譯
export NEXT_PUBLIC_API_URL="http://$SERVER_IP/api"
npm install  # 確保依賴最新
npm run build

# 檢查構建是否成功
if [ ! -d "out" ]; then
  echo "❌ 構建失敗！未找到 out/ 文件夾。部署終止。"
  exit 1
fi

# 回到根目錄
cd ..
echo "✅ 本地構建完成！"

# 🛑 2. 增量同步 (Sync)
echo "📦 [2/4] 同步文件到服務器..."

rsync -avz --delete \
    --exclude 'node_modules' \
    --exclude 'venv' \
    --exclude '.git' \
    --exclude '.next' \
    --exclude '.vscode' \
    --exclude '__pycache__' \
    --exclude '.env' \
    --exclude 'docker-compose.yml' \
    --exclude 'docker-compose.prod.yml' \
    ./ $SERVER_USER@$SERVER_IP:$SERVER_PATH/

echo "✅ 文件同步完成"

# 🛑 3. 更新配置 (Config Update)
echo "⚙️  [3/4] 更新服務器配置..."
scp docker-compose.prod.yml $SERVER_USER@$SERVER_IP:$SERVER_PATH/docker-compose.yml
scp nginx.conf $SERVER_USER@$SERVER_IP:$SERVER_PATH/nginx.conf

# 🛑 4. 遠程重啟 (Remote Restart)
echo "🚀 [4/4] 重啟線上服務..."
# 注意：這裡我們會強制重建前端鏡像，但因為 Dockerfile 變簡單了，這步會飛快
ssh $SERVER_USER@$SERVER_IP "cd $SERVER_PATH && docker compose up -d --build"

echo "🎉 部署成功！系統已升級。"
