const { ipcMain, dialog, app } = require('electron')
const path = require('path')
const fs = require('fs').promises
const fsSync = require('fs')

// 导出游戏
ipcMain.handle('export:game', async (event, projectPath, outputPath) => {
  try {
    // 加载项目数据
    const projectContent = await fs.readFile(projectPath, 'utf-8')
    const projectData = JSON.parse(projectContent)

    // 创建导出目录
    const projectName = projectData.project.name.replace(/[^\w\-]/g, '_')
    const exportDir = path.join(outputPath, projectName)
    await fs.mkdir(exportDir, { recursive: true })

    // 复制素材文件
    const projectDir = path.dirname(projectPath)

    // 复制视频素材
    for (const video of projectData.assets.videos) {
      const sourcePath = path.join(projectDir, video.path)
      const destPath = path.join(exportDir, video.path)
      await fs.mkdir(path.dirname(destPath), { recursive: true })
      await fs.copyFile(sourcePath, destPath)
    }

    // 复制音频素材
    for (const audio of projectData.assets.audios) {
      const sourcePath = path.join(projectDir, audio.path)
      const destPath = path.join(exportDir, audio.path)
      await fs.mkdir(path.dirname(destPath), { recursive: true })
      await fs.copyFile(sourcePath, destPath)
    }

    // 复制图片素材
    for (const image of projectData.assets.images) {
      const sourcePath = path.join(projectDir, image.path)
      const destPath = path.join(exportDir, image.path)
      await fs.mkdir(path.dirname(destPath), { recursive: true })
      await fs.copyFile(sourcePath, destPath)
    }

    // 创建导出项目文件（去掉内部属性）
    const exportProjectData = { ...projectData }
    delete exportProjectData._filePath

    // 复制并处理播放器模板
    const templatePath = path.join(__dirname, '../templates/game-player.html')
    let templateContent = await fs.readFile(templatePath, 'utf-8')

    // 将游戏数据注入到 HTML 中
    const gameDataScript = JSON.stringify(exportProjectData)
    templateContent = templateContent.replace('__GAME_DATA_PLACEHOLDER__', gameDataScript)

    // 写入 index.html
    await fs.writeFile(path.join(exportDir, 'index.html'), templateContent, 'utf-8')

    // 同时保留 game.json（备用）
    await fs.writeFile(
      path.join(exportDir, 'game.json'),
      JSON.stringify(exportProjectData, null, 2),
      'utf-8'
    )

    return {
      success: true,
      exportPath: exportDir,
      message: `游戏已导出到 ${exportDir}`
    }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

// 素材导入
ipcMain.handle('asset:import', async (event, assetPath, projectPath, assetType) => {
  try {
    const projectDir = path.dirname(projectPath)
    const assetDir = path.join(projectDir, 'assets', assetType)

    // 生成唯一文件名
    const ext = path.extname(assetPath)
    const id = generateUUID()
    const fileName = `${id}${ext}`
    const destPath = path.join(assetDir, fileName)

    // 复制文件
    await fs.mkdir(assetDir, { recursive: true })
    await fs.copyFile(assetPath, destPath)

    // 相对路径（用于项目文件）
    const relativePath = `assets/${assetType}/${fileName}`

    return {
      success: true,
      asset: {
        id: id,
        name: path.basename(assetPath),
        path: relativePath,
        fullPath: destPath
      }
    }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

// 删除素材
ipcMain.handle('asset:delete', async (event, assetId, projectPath) => {
  try {
    const projectDir = path.dirname(projectPath)
    const assetsDir = path.join(projectDir, 'assets')

    // 查找并删除素材文件
    const subDirs = ['videos', 'audios', 'images']
    for (const subDir of subDirs) {
      const files = await fs.readdir(path.join(assetsDir, subDir))
      for (const file of files) {
        if (file.startsWith(assetId)) {
          await fs.unlink(path.join(assetsDir, subDir, file))
          return { success: true }
        }
      }
    }

    return { success: false, error: '素材未找到' }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

// 获取素材完整路径
ipcMain.handle('asset:get-path', async (event, assetId, projectPath) => {
  try {
    const projectDir = path.dirname(projectPath)
    const assetsDir = path.join(projectDir, 'assets')

    const subDirs = ['videos', 'audios', 'images']
    for (const subDir of subDirs) {
      const files = await fs.readdir(path.join(assetsDir, subDir))
      for (const file of files) {
        if (file.startsWith(assetId)) {
          return { success: true, path: path.join(assetsDir, subDir, file) }
        }
      }
    }

    return { success: false, error: '素材未找到' }
  } catch (error) {
    return { success: false, error: error.message }
  }
})

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

console.log('Export Service 已加载')