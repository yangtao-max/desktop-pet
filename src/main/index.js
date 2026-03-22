const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage } = require('electron')
const path = require('path')
const Store = require('electron-store')

const store = new Store()

function applyAlwaysOnTop(win, enabled) {
  if (!win) return
  if (enabled) {
    if (process.platform === 'darwin') {
      win.setAlwaysOnTop(true, 'floating')
    } else {
      win.setAlwaysOnTop(true)
    }
  } else {
    win.setAlwaysOnTop(false)
  }
}

let mainWindow = null
let tray = null
let isDev = process.argv.includes('--dev')

// 默认配置
const DEFAULT_CONFIG = {
  aiProvider: 'volces', // 火山方舟
  apiKey: 'ba79ee28-348a-42a5-aada-50e25337e07d', // 火山方舟 API Key
  apiEndpoint: 'https://ark.cn-beijing.volces.com/api/coding/v3/chat/completions', // Coding API 端点
  model: 'ark-code-latest', // 火山方舟模型
  ttsProvider: 'xiaomi', // 小米 TTS
  xiaomiUrl: 'https://api.xiaomimimo.com/v1/chat/completions',
  xiaomiKey: 'sk-e1tgd6dkdxwzv8alkwbg2bqnyn50kuq11abfld88h3qqby2w',
  kittenttsUrl: 'http://localhost:7788',
  systemPrompt: '你是一个可爱的桌面AI助手，说话简洁有趣，回复不超过50字。',
  windowX: null,
  windowY: null,
  windowSize: 300,
  alwaysOnTop: true
}

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize
  
  const savedX = store.get('windowX', width - 350)
  const savedY = store.get('windowY', height - 400)
  const size = store.get('windowSize', DEFAULT_CONFIG.windowSize)

  mainWindow = new BrowserWindow({
    width: size,
    height: size + 120,
    x: savedX,
    y: savedY,
    transparent: true,
    frame: false,
    resizable: false,
    alwaysOnTop: store.get('alwaysOnTop', true),
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: false  // 允许加载本地资源
    }
  })

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))

  applyAlwaysOnTop(mainWindow, store.get('alwaysOnTop', true))

  // 保存窗口位置
  mainWindow.on('moved', () => {
    const [x, y] = mainWindow.getPosition()
    store.set('windowX', x)
    store.set('windowY', y)
  })

  if (isDev) {
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function createTray() {
  // 使用系统内置图标
  const icon = nativeImage.createFromDataURL(getTrayIcon())
  tray = new Tray(icon.resize({ width: 16, height: 16 }))

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示/隐藏',
      click: () => {
        if (mainWindow) {
          mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show()
        }
      }
    },
    {
      label: '始终置顶',
      type: 'checkbox',
      checked: store.get('alwaysOnTop', true),
      click: (item) => {
        store.set('alwaysOnTop', item.checked)
        applyAlwaysOnTop(mainWindow, item.checked)
      }
    },
    { type: 'separator' },
    {
      label: '⚙️ 设置',
      click: () => {
        mainWindow && mainWindow.webContents.send('open-settings')
        mainWindow && mainWindow.show()
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => app.quit()
    }
  ])

  tray.setToolTip('桌面伙伴')
  tray.setContextMenu(contextMenu)
  
  tray.on('click', () => {
    if (mainWindow) {
      mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show()
    }
  })
}

// IPC 通信处理
function setupIPC() {
  // 获取配置
  ipcMain.handle('get-config', () => {
    // 强制使用默认配置，忽略已保存的配置
    console.log('get-config called, returning:', { ttsProvider: DEFAULT_CONFIG.ttsProvider, aiProvider: DEFAULT_CONFIG.aiProvider })
    return { ...DEFAULT_CONFIG }
  })

  // 保存配置
  ipcMain.handle('save-config', (event, config) => {
    Object.keys(config).forEach(key => {
      store.set(key, config[key])
    })
    return { success: true }
  })

  // 移动窗口（拖拽）
  ipcMain.on('move-window', (event, { deltaX, deltaY }) => {
    if (mainWindow) {
      const [x, y] = mainWindow.getPosition()
      mainWindow.setPosition(x + deltaX, y + deltaY)
    }
  })

  // 最小化到托盘
  ipcMain.on('hide-window', () => {
    mainWindow && mainWindow.hide()
  })

  // 调整大小
  ipcMain.on('resize-window', (event, size) => {
    if (mainWindow) {
      mainWindow.setSize(size, size + 120)
      store.set('windowSize', size)
    }
  })
}

// 简单托盘图标（Base64 SVG 转 PNG）
function getTrayIcon() {
  return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAAdgAAAHYBTnsmCAAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAADUSURBVDiNrdMxDoIwFAbgr3GDXkDiDTh4A2/g3RgdHJzcPIDRxMHBO3g3t0YXcHDjAMZSDAXa0gQS0pf8SV/fK+8VEBERkTkAFgBuJO8AXgDCABDJDUkHoAFGkiuSmwIHSR9JtyRPJC9JBqDthJwlnQA0hpAzSSS0r+RsqgH2kp4kxyTX3QAAScsogNWA+w8YADiS3CS3/MUmRpIbAAeAO8kiCQBrWTpJzmQ5NJC0t8MqoA8sJZCIugC2ki/AF5Kz5I3k0VVgLfkM4CHpT1K7W5I2AAYAsN8CXgAAAAAASUVORK5CYII='
}

app.whenReady().then(() => {
  createWindow()
  createTray()
  setupIPC()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// 防止多实例
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      mainWindow.show()
      mainWindow.focus()
    }
  })
}
