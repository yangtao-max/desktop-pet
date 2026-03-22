# 火山方舟 + 小米 TTS 配置说明

桌面伙伴已预配置火山方舟大模型和小米 TTS，无需手动输入 API Key。

## 📋 当前配置

### 大模型（火山方舟）
- **服务商**: 火山方舟 (Volces)
- **API Key**: `ba79ee28-348a-42a5-aada-50e25337e07d`
- **API Endpoint**: `https://ark.cn-beijing.volces.com/api/v3/chat/completions`
- **模型**: `ark-code-latest`

### TTS（小米 Mimo）
- **服务商**: 小米 Mimo
- **API Key**: `sk-e1tgd6dkdxwzv8alkwbg2bqnyn50kuq11abfld88h3qqby2w`
- **API Endpoint**: `https://api.xiaomimimo.com/v1/chat/completions`
- **模型**: `mimo-v2-tts`

## 🚀 启动方式

```bash
cd /Users/yangtao/WorkBuddy/20260322101222/desktop-pet
./run.sh
```

## ⚙️ 自定义配置

如果需要修改配置，点击右上角 ⚙️ 按钮打开设置面板。

### 切换到其他 AI 服务商

设置面板中可选：
- 火山方舟（当前默认）
- Claude (Anthropic)
- 文心一言（百度）
- 智谱 GLM
- OpenAI Compatible

### 切换 TTS 引擎

设置面板中可选：
- 小米 Mimo（当前默认）
- 浏览器内置 TTS
- KittenTTS（本地）

## 🔍 故障排除

### 火山方舟 API 错误
1. 检查网络连接
2. 确认 API Key 仍然有效
3. 查看浏览器控制台错误信息

### 小米 TTS 无声音
1. 检查系统音量
2. 确认浏览器有音频权限
3. 切换到浏览器 TTS 作为备选

### 应用无法启动
```bash
cd /Users/yangtao/WorkBuddy/20260322101222/desktop-pet
rm -rf node_modules package-lock.json
npm install
./run.sh
```

## 📝 技术说明

### 火山方舟 API 格式
```javascript
{
  model: "ark-code-latest",
  max_tokens: 200,
  messages: [
    { role: "system", content: "系统提示词" },
    { role: "user", content: "用户消息" }
  ]
}
```

### 小米 Mimo TTS 格式
```javascript
{
  model: "mimo-v2-tts",
  messages: [{ role: "user", content: "要转换的文本" }],
  stream: false
}
```

返回音频数据（base64 编码），解码后播放。
