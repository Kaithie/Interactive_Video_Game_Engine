const { app, BrowserWindow, dialog, Menu, protocol, net, ipcMain } = require('electron')
const path = require('path')
const fs = require('fs')

// 开发环境判断
const isDev = process.env.NODE_ENV !== 'production' || !app.isPackaged

let mainWindow

// 在 app.ready 之前注册协议权限（重要！）
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'local',
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
      corsEnabled: true
    }
  }
])

// 注册自定义协议用于访问本地素材文件
function registerLocalProtocol() {
  let requestCount = 0

  protocol.handle('local', async (request) => {
    const reqId = ++requestCount
    console.log(`\n[local protocol #${reqId}] New request received`)
    console.log(`[local protocol #${reqId}] Request URL:`, request.url)
    console.log(`[local protocol #${reqId}] Request headers:`, Object.fromEntries(request.headers))

    try {
      // 解析 URL
      let urlStr = request.url
      let filePath = urlStr.replace(/^local:\/\/+/i, '')
      filePath = decodeURIComponent(filePath)

      // Windows 路径修复
      if (process.platform === 'win32') {
        const driveMatch = filePath.match(/^([a-zA-Z])[/\\](.+)$/)
        if (driveMatch) {
          filePath = driveMatch[1].toUpperCase() + ':\\' + driveMatch[2].replace(/[/]/g, '\\')
        }
      }

      filePath = path.normalize(filePath)
      console.log(`[local protocol #${reqId}] Decoded path:`, filePath)

      // 检查文件是否存在
      if (!fs.existsSync(filePath)) {
        console.error(`[local protocol #${reqId}] File not found`)
        return new Response('File not found', { status: 404 })
      }

      const stat = fs.statSync(filePath)
      const fileSize = stat.size
      console.log(`[local protocol #${reqId}] File size:`, fileSize, 'bytes')

      const ext = path.extname(filePath).toLowerCase()
      const mimeTypes = {
        '.mp4': 'video/mp4',
        '.webm': 'video/webm',
        '.mp3': 'audio/mpeg',
        '.wav': 'audio/wav',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif'
      }
      const mimeType = mimeTypes[ext] || 'application/octet-stream'

      // 处理 Range 请求
      const rangeHeader = request.headers.get('Range')
      console.log(`[local protocol #${reqId}] Range header:`, rangeHeader)

      if (rangeHeader) {
        // 解析 Range: bytes=start-end
        const rangeMatch = rangeHeader.match(/bytes=(\d+)-(\d*)/)
        if (rangeMatch) {
          const start = parseInt(rangeMatch[1], 10)
          const end = rangeMatch[2] ? parseInt(rangeMatch[2], 10) : fileSize - 1
          const chunkSize = end - start + 1

          console.log(`[local protocol #${reqId}] Serving range: ${start}-${end}, size: ${chunkSize}`)

          // 读取指定范围的数据
          const buffer = Buffer.alloc(chunkSize)
          const fd = fs.openSync(filePath, 'r')
          fs.readSync(fd, buffer, 0, chunkSize, start)
          fs.closeSync(fd)

          const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)

          return new Response(arrayBuffer, {
            status: 206, // Partial Content
            headers: {
              'Content-Type': mimeType,
              'Content-Length': chunkSize.toString(),
              'Content-Range': `bytes ${start}-${end}/${fileSize}`,
              'Accept-Ranges': 'bytes'
            }
          })
        }
      }

      // 无 Range 请求，返回完整文件
      const buffer = fs.readFileSync(filePath)
      const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)

      console.log(`[local protocol #${reqId}] Sending full file, size:`, arrayBuffer.byteLength)

      return new Response(arrayBuffer, {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Content-Length': fileSize.toString(),
          'Accept-Ranges': 'bytes'
        }
      })
    } catch (error) {
      console.error(`[local protocol #${reqId}] Error:`, error)
      return new Response('Internal error', { status: 500 })
    }
  })
}

// 创建主窗口
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true // 保持安全，使用自定义协议访问本地文件
    },
    titleBarStyle: 'hiddenInset',
    show: false
  })

  // 窗口准备好后显示（避免闪烁）
  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })

  // 加载页面
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  // 设置菜单
  createMenu()
}

// 创建应用菜单
function createMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        {
          label: '新建项目',
          accelerator: 'CmdOrCtrl+N',
          click: () => mainWindow.webContents.send('menu:new-project')
        },
        {
          label: '打开项目',
          accelerator: 'CmdOrCtrl+O',
          click: () => handleOpenProject()
        },
        {
          label: '保存项目',
          accelerator: 'CmdOrCtrl+S',
          click: () => mainWindow.webContents.send('menu:save-project')
        },
        { type: 'separator' },
        {
          label: '导出游戏',
          accelerator: 'CmdOrCtrl+E',
          click: () => mainWindow.webContents.send('menu:export-game')
        }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' }
      ]
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '刷新' },
        { role: 'toggleDevTools', label: '开发者工具' },
        { type: 'separator' },
        { role: 'resetZoom', label: '重置缩放' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '全屏' }
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

// 处理打开项目
async function handleOpenProject() {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: '游戏项目', extensions: ['vge'] }]
  })

  if (!result.canceled && result.filePaths.length > 0) {
    const filePath = result.filePaths[0]
    mainWindow.webContents.send('project:opened', filePath)
  }
}

// App 生命周期
app.whenReady().then(() => {
  // 注册自定义协议（必须在 app.ready 之后）
  registerLocalProtocol()

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// IPC 处理程序将在 services 中注册
require('./services/projectService')
require('./services/ffmpegService')
require('./services/exportService')

// 图片选择 IPC handler
ipcMain.handle('image:select', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }]
  })

  if (!result.canceled && result.filePaths.length > 0) {
    return { success: true, path: result.filePaths[0] }
  }
  return { success: false }
})

ipcMain.handle('image:read-base64', async (event, filePath) => {
  try {
    if (!fs.existsSync(filePath)) {
      return { success: false, error: 'File not found' }
    }

    const buffer = fs.readFileSync(filePath)
    const ext = path.extname(filePath).toLowerCase()
    const mimeTypes = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp'
    }
    const mimeType = mimeTypes[ext] || 'image/png'
    const base64 = `data:${mimeType};base64,${buffer.toString('base64')}`

    return { success: true, base64 }
  } catch (err) {
    return { success: false, error: err.message }
  }
})