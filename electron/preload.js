const { contextBridge, ipcRenderer } = require('electron')

// 暴露安全的 API 给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // 项目操作
  createProject: (projectPath, projectName) => ipcRenderer.invoke('project:create', projectPath, projectName),
  saveProject: (projectData) => ipcRenderer.invoke('project:save', projectData),
  loadProject: (filePath) => ipcRenderer.invoke('project:load', filePath),
  getRecentProjects: () => ipcRenderer.invoke('project:get-recent'),

  // 文件对话框
  showSaveDialog: (options) => ipcRenderer.invoke('dialog:save', options),
  showOpenDialog: (options) => ipcRenderer.invoke('dialog:open', options),
  showOpenFolderDialog: () => ipcRenderer.invoke('dialog:open-folder'),

  // 素材操作
  importAsset: (assetPath, projectPath, assetType) => ipcRenderer.invoke('asset:import', assetPath, projectPath, assetType),
  deleteAsset: (assetId, projectPath) => ipcRenderer.invoke('asset:delete', assetId, projectPath),
  getAssetPath: (assetId, projectPath) => ipcRenderer.invoke('asset:get-path', assetId, projectPath),

  // 图片选择和读取（用于按钮背景）
  selectImageFile: () => ipcRenderer.invoke('image:select'),
  readImageAsBase64: (filePath) => ipcRenderer.invoke('image:read-base64', filePath),

  // FFmpeg 视频处理
  getVideoMetadata: (filePath) => ipcRenderer.invoke('ffmpeg:get-metadata', filePath),
  extractVideoSegment: (sourcePath, outputPath, startTime, endTime) => ipcRenderer.invoke('ffmpeg:extract-segment', sourcePath, outputPath, startTime, endTime),
  getVideoThumbnail: (filePath, time) => ipcRenderer.invoke('ffmpeg:get-thumbnail', filePath, time),

  // 导出操作
  exportGame: (projectPath, outputPath) => ipcRenderer.invoke('export:game', projectPath, outputPath),

  // 菜单事件监听
  onMenuNewProject: (callback) => ipcRenderer.on('menu:new-project', callback),
  onMenuSaveProject: (callback) => ipcRenderer.on('menu:save-project', callback),
  onMenuExportGame: (callback) => ipcRenderer.on('menu:export-game', callback),
  onProjectOpened: (callback) => ipcRenderer.on('project:opened', callback),

  // 移除监听
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel)
})