const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // 配置
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),
  
  // 窗口控制
  moveWindow: (delta) => ipcRenderer.send('move-window', delta),
  hideWindow: () => ipcRenderer.send('hide-window'),
  resizeWindow: (size) => ipcRenderer.send('resize-window', size),
  
  // 监听主进程事件
  onOpenSettings: (callback) => ipcRenderer.on('open-settings', callback),
  
  // 移除监听
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel)
})
