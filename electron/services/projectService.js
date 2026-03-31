const { ipcMain, dialog, app } = require('electron')
const fs = require('fs').promises
const fsSync = require('fs')
const path = require('path')

// 项目文件格式版本
const PROJECT_VERSION = '1.0.0'

// 默认项目结构
const createDefaultProject = (name) => ({
  project: {
    id: generateUUID(),
    name: name,
    version: PROJECT_VERSION,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    settings: {
      resolution: [1920, 1080],
      frame_rate: 30,
      default_wait_loop: null
    }
  },
  assets: {
    videos: [],
    audios: [],
    images: []
  },
  nodes: [],
  entry_node: null
})

// UUID 生成
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

// 创建项目
ipcMain.handle('project:create', async (event, projectPath, projectName) => {
  try {
    // 创建项目目录
    const projectNameSafe = projectName.replace(/[^\w\-]/g, '_')
    const fullProjectPath = path.join(projectPath, projectNameSafe)
    await fs.mkdir(fullProjectPath, { recursive: true })

    // 创建素材目录
    await fs.mkdir(path.join(fullProjectPath, 'assets/videos'), { recursive: true })
    await fs.mkdir(path.join(fullProjectPath, 'assets/audios'), { recursive: true })
    await fs.mkdir(path.join(fullProjectPath, 'assets/images'), { recursive: true })

    // 创建项目文件
    const projectData = createDefaultProject(projectName)
    const projectFilePath = path.join(fullProjectPath, `${projectNameSafe}.vge`)
    await fs.writeFile(projectFilePath, JSON.stringify(projectData, null, 2), 'utf-8')

    // 保存最近项目记录
    await saveRecentProject(projectFilePath)

    return {
      success: true,
      projectPath: projectFilePath,
      projectData: projectData
    }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

// 保存项目
ipcMain.handle('project:save', async (event, projectData) => {
  try {
    const projectPath = projectData._filePath
    if (!projectPath) {
      return { success: false, error: '项目路径未设置' }
    }

    // 更新时间戳
    projectData.project.updated_at = new Date().toISOString()

    // 写入项目文件
    await fs.writeFile(projectPath, JSON.stringify(projectData, null, 2), 'utf-8')

    return { success: true }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

// 加载项目
ipcMain.handle('project:load', async (event, filePath) => {
  try {
    const content = await fs.readFile(filePath, 'utf-8')
    const projectData = JSON.parse(content)
    projectData._filePath = filePath

    // 保存最近项目记录
    await saveRecentProject(filePath)

    return { success: true, projectData: projectData }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

// 获取最近项目
ipcMain.handle('project:get-recent', async () => {
  try {
    const recentPath = path.join(app.getPath('userData'), 'recent_projects.json')
    if (fsSync.existsSync(recentPath)) {
      const content = await fs.readFile(recentPath, 'utf-8')
      return { success: true, recentProjects: JSON.parse(content) }
    }
    return { success: true, recentProjects: [] }
  } catch (error) {
    return { success: false, recentProjects: [] }
  }
})

// 保存最近项目记录
async function saveRecentProject(filePath) {
  try {
    const recentPath = path.join(app.getPath('userData'), 'recent_projects.json')
    let recentProjects = []

    if (fsSync.existsSync(recentPath)) {
      const content = await fs.readFile(recentPath, 'utf-8')
      recentProjects = JSON.parse(content)
    }

    // 移除已存在的记录
    recentProjects = recentProjects.filter(p => p.path !== filePath)

    // 添加新记录
    recentProjects.unshift({
      path: filePath,
      name: path.basename(filePath, '.vge'),
      lastOpened: new Date().toISOString()
    })

    // 只保留最近10个项目
    recentProjects = recentProjects.slice(0, 10)

    await fs.writeFile(recentPath, JSON.stringify(recentProjects, null, 2), 'utf-8')
  } catch (error) {
    console.error('保存最近项目记录失败:', error)
  }
}

// 文件对话框
ipcMain.handle('dialog:save', async (event, options) => {
  const result = await dialog.showSaveDialog(options)
  return result
})

ipcMain.handle('dialog:open', async (event, options) => {
  const result = await dialog.showOpenDialog(options)
  return result
})

ipcMain.handle('dialog:open-folder', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  })
  return result
})