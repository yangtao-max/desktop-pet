# 桌面伙伴

基于 **Electron** 的透明悬浮桌面宠物：支持 **Live2D Cubism 4** 角色、**Motion Sync** 口型与多种 **TTS**，并可与多家大模型对话。窗口可**整块拖拽**、默认**置顶**（macOS 使用 `floating` 层级），并驻留**系统托盘**。

---

## 产品功能

| 模块 | 说明 |
|------|------|
| **窗口** | 无边框、透明背景、不占任务栏；主区域与 Live2D 画布支持拖动；底部输入区可正常点击与输入 |
| **置顶** | 默认开启；托盘菜单可关闭「始终置顶」；macOS 下通过 `setAlwaysOnTop(true, 'floating')` 提高叠放层级 |
| **Live2D** | 内置 `kei_vowels_pro`（含 `.motionsync3.json`）；使用 PixiJS + `pixi-live2d-display`（Cubism 4）+ 全局 `live2dcubismcore.min.js` |
| **口型** | 小米 / KittenTTS 等返回音频时：`decodeAudioData` → `MotionSync.reset()` → `MotionSync.play(AudioBuffer)`（与 bukechat 等项目同类实现）；浏览器 TTS 无 PCM 时用 `ParamMouthOpen` 近似 |
| **TTS** | 小米 Mimo、浏览器 Web Speech、本地 KittenTTS（默认 `http://localhost:7788`） |
| **对话** | 设置中可选：火山方舟、Claude、文心、讯飞星火、智谱 GLM、OpenAI 兼容等；底部输入框与发送、麦克风（语音输入） |
| **托盘** | 显示/隐藏、始终置顶、打开设置、退出 |
| **持久化** | `electron-store` 保存窗口位置、置顶选项、设置表单写入的键值（见下方「配置与主进程」） |

---

## 实现与效果

### 架构

- **主进程**（`src/main/index.js`）：创建 `BrowserWindow`（`webSecurity: false` 便于 `file://` 加载本地模型）、托盘、IPC；窗口尺寸约为「宽度 `windowSize`、高度 `windowSize + 120`」。
- **预加载**（`src/main/preload.js`）：通过 `contextBridge` 暴露 `electronAPI`（读/写配置、隐藏窗口、调整大小、监听打开设置等）。
- **渲染进程**（`src/renderer/index.html` 内联脚本）：配置、聊天、语音识别、TTS、Live2D 初始化；通过 `window.Live2DApp` 与 bundle 交互。

### Live2D 与口型

1. 页面先加载 `assets/live2d/live2dcubismcore.min.js`，再加载 **`live2d-bundle.js`**（由 `src/renderer/live2d-app.js` 经 esbuild 打包，内含 `pixi.js`、`pixi-live2d-display`、`live2d-motionsync`）。
2. `Live2DApp` 内：`window.PIXI = PIXI`；用 **`app.screen.width/height`** 计算缩放与居中（避免 `autoDensity` 下误用 `canvas.width` 导致只看见局部）。
3. 修改 `live2d-app.js` 后需执行 **`npm run build:live2d`** 再启动应用。

### 拖拽

对 `#app`、`#live2d-container`、`#live2d-canvas` 等设置 `-webkit-app-region: drag`，对输入框、按钮、设置面板等设置 `no-drag`，从而在 Electron 无边框窗口上实现「几乎随处可拖」。

### 配置与主进程说明

- 当前主进程 `get-config` 实现为**始终返回内置默认对象**（便于开发联调）；**`save-config` 仍会写入 `electron-store`**。若要让界面长期读取已保存配置，需在主进程改为合并或读取 store。
- 敏感信息（API Key 等）应通过环境变量或本地配置管理，**勿将密钥提交到仓库**。更多示例见项目内 [CONFIG.md](CONFIG.md)（若含密钥，仅作本地参考）。

---

## 代码结构

```
desktop-pet/
├── package.json                 # 脚本、依赖、electron-builder 目标
├── run.sh                       # macOS/Linux：安装依赖后以 dev 方式拉起（见下文）
├── CONFIG.md                    # 可选：服务商与 TTS 说明（注意密钥安全）
├── src/
│   ├── main/
│   │   ├── index.js             # 主进程：窗口、托盘、IPC、置顶逻辑
│   │   └── preload.js           # 预加载：electronAPI
│   └── renderer/
│       ├── index.html           # UI + 聊天/TTS/Live2D 初始化脚本
│       ├── live2d-app.js        # Live2D 源码（需 build:live2d 打进 bundle）
│       └── assets/live2d/
│           ├── live2d-bundle.js # esbuild 输出（页面实际引用）
│           ├── live2dcubismcore.min.js
│           └── models/kei_vowels_pro/   # 默认模型与 motionsync3
├── test-tts.js                  # TTS 相关独立测试脚本（可选）
└── node_modules/
```

`src/renderer/assets/live2d/` 下另有历史/实验脚本（如 `live2d-render.js` 等），**当前入口仅使用 `live2d-bundle.js` + Cubism Core**。

---

## 依赖说明

### 运行时（dependencies）

| 包 | 用途 |
|----|------|
| `electron-store` | 窗口位置、用户设置等本地持久化 |
| `axios` | 已在 `package.json` 声明；当前渲染层对话/TTS 主要使用 `fetch`，可按需使用或移除 |
| `pixi.js` ^6 | 2D 渲染与 Application |
| `pixi-live2d-display` | Cubism 4 模型加载与显示 |
| `live2d-motionsync` | Motion Sync 口型与 `getAudioContext` |

### 开发（devDependencies）

| 包 | 用途 |
|----|------|
| `electron` | 桌面壳 |
| `electron-builder` | `npm run build` 打 dmg/nsis/AppImage 等 |
| `esbuild` | `npm run build:live2d` 打包 `live2d-app.js` |

### 外部资源

- **Live2D Cubism Core**：`live2dcubismcore.min.js`（须先于 bundle 加载）。
- **模型**：需带与模型匹配的 `.motionsync3.json` 才能使用本项目的 Motion Sync 口型链路。

---

## 安装与部署

### 环境要求

- **Node.js** 18+（推荐 LTS）
- 网络正常（首次安装需拉取 Electron 二进制与各 npm 包）

### 克隆与安装

```bash
git clone <你的仓库地址> desktop-pet
cd desktop-pet
npm install
```

### 启动（推荐）

```bash
# 若修改过 live2d-app.js，先打包再启动
npm run build:live2d

# 正常运行
npm start

# 开发（自动打开 DevTools）
npm run dev
```

说明：`package.json` 中 `start` / `dev` 使用 `node ./node_modules/electron/cli.js`，避免部分环境下 `npx electron` 或损坏的 `.bin/electron` 无法启动。

### 一键脚本（macOS/Linux）

```bash
chmod +x run.sh
./run.sh
```

`run.sh` 在依赖就绪后会调用本地 `electron`；若启动失败，请改用上面的 **`npm run dev`** 或 **`npm start`**。

### 打包发布

```bash
npm run build
```

产物由 `electron-builder` 根据当前平台生成（如 macOS 的 dmg/zip，Windows 的 nsis/portable，Linux 的 AppImage）。具体见 `package.json` 的 `build` 字段。

---

## 配置说明（摘要）

在应用内点击 **⚙** 打开设置，可配置 AI 服务商、API Key、端点、模型、TTS 引擎、系统提示词等。托盘可切换置顶与打开设置。

更细的接口格式与服务商说明可参考 [CONFIG.md](CONFIG.md)；生产环境请自行替换为你的 Key 并注意保密。

---

## 常见问题

1. **Live2D 不显示或口型异常**  
   确认已执行 `npm run build:live2d`；控制台无 `Live2DCubismCore` / 模型路径错误；小米/Kitten 音频是否解码成功。

2. **窗口里角色只显示一角**  
   已用 `app.screen` 逻辑尺寸适配；若改分辨率或布局，检查 `tryLoadLive2D` 中容器测量与 `live2d-app.js` 中的 `viewW/viewH`。

3. **Electron 无法启动**  
   执行 `npm install` 或 `npm rebuild electron`；直接使用 `npm start`。

4. **第二实例**  
   主进程使用单实例锁，再次启动会聚焦已有窗口。

---

## 开源与许可

使用到的 **Live2D Cubism SDK** 与官方模型需遵守 [Live2D 免费素材许可协议](https://www.live2d.com/eula/live2d-free-material-license-agreement/) 及相关条款；商用请自行确认授权范围。
