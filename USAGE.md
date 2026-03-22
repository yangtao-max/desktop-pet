# 桌面伙伴使用指南

## 一键启动

```bash
cd /Users/yangtao/WorkBuddy/20260322101222/desktop-pet
./run.sh
```

脚本会自动：
- 检查 Node.js 环境
- 安装/更新依赖（首次运行）
- 启动桌面悬浮窗

## 首次使用

1. **启动程序**：运行 `./run.sh`
2. **打开设置**：点击角色右上角的 ⚙️ 按钮
3. **选择 AI 服务商**：
   - **智谱 GLM**：推荐，免费额度大，地址 https://open.bigmodel.cn/
   - **Claude**：高质量，地址 https://console.anthropic.com/
   - **文心一言**：百度提供，地址 https://console.bce.baidu.com/
4. **填入 API Key**：复制密钥粘贴到设置里
5. **保存**：点击保存按钮
6. **开始对话**：在底部输入框输入文字，或点击 🎤 语音输入

## 功能说明

### 窗口操作
- **拖拽**：按住顶部灰色区域移动位置
- **隐藏**：点击 `−` 按钮，或右键系统托盘选择隐藏
- **显示**：点击系统托盘图标

### 对话功能
- **文字输入**：底部输入框输入后回车发送
- **语音输入**：点击 🎤 按钮开始录音，再次点击停止
- **点击互动**：点击角色本身，触发随机回应

### TTS 嘴型驱动
- **浏览器 TTS**：默认，无需额外配置
- **KittenTTS**：本地语音合成（需要先运行 `kittentts` 服务）

## 配置说明

### 智谱 GLM（推荐新手）
```json
服务商: zhipu
API Key: sk-xxxxx（从 https://open.bigmodel.cn/ 获取）
模型: glm-4-flash
```

### Claude
```json
服务商: claude
API Key: sk-ant-xxxxx（从 https://console.anthropic.com/ 获取）
模型: claude-3-5-sonnet-20241022
```

### 文心一言
```json
服务商: wenxin
API Key: ak:sk（格式为 API Key:Secret Key，从 https://console.bce.baidu.com/ 获取）
模型: ERNIE-4.0-8K
```

## 常见问题

### Q: 启动报错 "electron not found"
A: 运行 `npm install` 重新安装依赖

### Q: API Key 填了还是提示错误
A: 检查是否复制完整，注意不要有多余空格

### Q: 嘴型不动
A: 确保系统音量已打开，浏览器有音频权限

### Q: 语音识别不能用
A: Chrome/Edge 支持，Safari 可能不支持

## 技术架构

- **Electron**: 跨平台桌面框架
- **Web Speech API**: TTS + 语音识别
- **Web Audio API**: 音量分析驱动嘴型
- **Canvas 2D**: 角色动画渲染
- **electron-store**: 配置持久化

## 开发调试

```bash
# 开发模式（带 DevTools）
npm run dev

# 重新安装依赖
rm -rf node_modules package-lock.json
npm install
```

## 打包发布

```bash
# macOS
npm run build

# 输出在 dist/ 目录
```

## 文件结构

```
desktop-pet/
├── src/
│   ├── main/
│   │   ├── index.js       # Electron 主进程
│   │   └── preload.js     # 预加载脚本
│   └── renderer/
│       └── index.html     # 渲染进程（完整单文件）
├── assets/                # 资源文件
│   └── live2d/           # Live2D 模型（可选）
├── package.json
├── run.sh               # 一键启动脚本
└── README.md
```

## 自定义角色

### 方法1：使用 Canvas 2D（简单）
直接修改 `src/renderer/index.html` 中的 `setupAnimatedCanvas()` 函数

### 方法2：接入 Live2D
1. 下载 Cubism Web SDK
2. 放入 `assets/live2d/framework/`
3. 放入 `.model3.json` 文件到 `assets/live2d/models/`
4. 修改代码加载模型

## 联系反馈

有问题请在项目目录查看 README.md
