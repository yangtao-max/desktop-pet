#!/bin/bash
# 桌面伙伴启动脚本

cd "$(dirname "$0")"

# 检查 node_modules
if [ ! -d "node_modules" ]; then
  echo "📦 首次运行，正在安装依赖..."
  npm install
fi

echo "🚀 启动桌面伙伴..."
npm start
