const { ipcMain, app } = require('electron')
const path = require('path')
const fs = require('fs').promises

// FFmpeg 路径（开发环境使用安装的版本，生产环境使用内置版本）
const getFFmpegPath = () => {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'ffmpeg', 'ffmpeg.exe')
  } else {
    // 开发环境使用 @ffmpeg-installer/ffmpeg
    try {
      const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path
      return ffmpegPath
    } catch (e) {
      // 如果没有安装，尝试系统路径
      return 'ffmpeg'
    }
  }
}

// 延迟加载 fluent-ffmpeg（避免启动时错误）
let ffmpeg = null
const getFFmpeg = () => {
  if (!ffmpeg) {
    ffmpeg = require('fluent-ffmpeg')
    ffmpeg.setFfmpegPath(getFFmpegPath())
  }
  return ffmpeg
}

// 获取视频元数据
ipcMain.handle('ffmpeg:get-metadata', async (event, filePath) => {
  return new Promise((resolve) => {
    const ff = getFFmpeg()

    ff.ffprobe(filePath, (err, data) => {
      if (err) {
        resolve({ success: false, error: err.message })
        return
      }

      try {
        const videoStream = data.streams.find(s => s.codec_type === 'video')
        const audioStream = data.streams.find(s => s.codec_type === 'audio')

        const metadata = {
          duration: data.format.duration || 0,
          size: data.format.size || 0,
          format: data.format.format_name || 'unknown',
          bitrate: data.format.bit_rate || 0,
          video: videoStream ? {
            width: videoStream.width,
            height: videoStream.height,
            codec: videoStream.codec_name,
            frameRate: eval(videoStream.r_frame_rate) || 30,
            aspectRatio: videoStream.display_aspect_ratio || 'N/A'
          } : null,
          audio: audioStream ? {
            codec: audioStream.codec_name,
            sampleRate: audioStream.sample_rate,
            channels: audioStream.channels
          } : null
        }

        resolve({ success: true, metadata: metadata })
      } catch (e) {
        resolve({ success: false, error: e.message })
      }
    })
  })
})

// 提取视频片段
ipcMain.handle('ffmpeg:extract-segment', async (event, sourcePath, outputPath, startTime, endTime) => {
  return new Promise((resolve) => {
    const ff = getFFmpeg()

    ff(sourcePath)
      .setStartTime(startTime)
      .setDuration(endTime - startTime)
      .output(outputPath)
      .on('end', () => {
        resolve({ success: true, outputPath: outputPath })
      })
      .on('error', (err) => {
        resolve({ success: false, error: err.message })
      })
      .run()
  })
})

// 获取视频缩略图
ipcMain.handle('ffmpeg:get-thumbnail', async (event, filePath, time = 1) => {
  return new Promise((resolve) => {
    const ff = getFFmpeg()
    const thumbnailPath = filePath.replace(/\.[^.]+$/, `_thumb_${time}.png`)

    ff(filePath)
      .screenshots({
        timestamps: [time],
        filename: path.basename(thumbnailPath),
        folder: path.dirname(filePath),
        size: '320x180'
      })
      .on('end', () => {
        resolve({ success: true, thumbnailPath: thumbnailPath })
      })
      .on('error', (err) => {
        resolve({ success: false, error: err.message })
      })
  })
})

console.log('FFmpeg Service 已加载，路径:', getFFmpegPath())