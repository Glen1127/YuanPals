#!/bin/bash
# backend/run_dev.sh

PYTHON="./venv/bin/python"
if [ ! -x "$PYTHON" ]; then
  echo "❌ venv python not found at ./venv/bin/python. Please create/activate the venv first."
  exit 1
fi

# 啟動後端程序，並將其放入後台（使用本地 venv）
$PYTHON app.py &
APP_PID=$!

# 定義清理函數：當收到 Ctrl+C (SIGINT) 時執行
trap "echo '🚨 Killing backend process group...'; kill -9 $APP_PID; exit" SIGINT

echo "📡 Observer Active. Press Ctrl+C to force-kill entire process group."

# 保持腳本運行，等待信號
wait $APP_PID
