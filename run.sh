#!/bin/bash
# 桌面伙伴完整安装和启动脚本

echo "🤖 桌面伙伴 - 安装和启动"
echo "================================"

# 获取脚本目录
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# 检查 Node.js
if ! command -v node &> /dev/null; then
  echo "❌ 未安装 Node.js，请先安装：https://nodejs.org/"
  exit 1
fi

echo "✅ Node.js 版本: $(node -v)"

# 安装依赖
if [ ! -d "node_modules" ]; then
  echo ""
  echo "📦 首次运行，正在安装依赖..."
  echo "   (这可能需要几分钟)"
  
  npm install
  
  if [ $? -ne 0 ]; then
    echo "❌ 依赖安装失败"
    exit 1
  fi
  echo "✅ 依赖安装完成"
else
  echo "✅ 依赖已存在"
fi

# 启动
echo ""
echo "🚀 正在启动桌面伙伴..."
echo ""
echo "💡 使用提示："
echo "   • 点击 ⚙️ 按钮打开设置，填入 API Key"
echo "   • 推荐使用智谱 GLM (glm-4-flash) 或 Claude"
echo "   • 右键托盘可隐藏/显示"
echo ""

# 检查 electron 是否可用
if [ -f "node_modules/.bin/electron" ]; then
  ./node_modules/.bin/electron . --dev
elif [ -f "node_modules/.bin/electron.cmd" ]; then
  ./node_modules/.bin/electron.cmd . --dev
else
  # 尝试 npx
  npx electron@latest . --dev
fi

echo ""
echo "程序已退出"
