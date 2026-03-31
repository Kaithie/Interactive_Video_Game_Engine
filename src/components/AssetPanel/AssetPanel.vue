<template>
  <div class="asset-panel">
    <el-tabs v-model="activeTab" size="small">
      <el-tab-pane label="视频" name="videos">
        <div class="asset-list">
          <div
            class="asset-item"
            v-for="video in videos"
            :key="video.id"
            draggable="true"
            @dragstart="onDragStart($event, video, 'video')"
            @click="selectAsset(video)"
          >
            <div class="asset-thumbnail">
              <el-icon><VideoCameraFilled /></el-icon>
            </div>
            <div class="asset-info">
              <span class="asset-name">{{ video.name }}</span>
              <span class="asset-meta">{{ formatDuration(video.duration) }} | {{ video.resolution?.join('x') }}</span>
            </div>
            <el-button text size="small" @click.stop="deleteAsset('videos', video.id)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>

          <el-button class="add-btn" @click="importAsset('videos')">
            <el-icon><Plus /></el-icon>
            添加视频
          </el-button>
        </div>
      </el-tab-pane>

      <el-tab-pane label="音乐" name="audios">
        <div class="asset-list">
          <div
            class="asset-item"
            v-for="audio in audios"
            :key="audio.id"
            draggable="true"
            @dragstart="onDragStart($event, audio, 'audio')"
          >
            <div class="asset-thumbnail audio">
              <el-icon><Headset /></el-icon>
            </div>
            <div class="asset-info">
              <span class="asset-name">{{ audio.name }}</span>
              <span class="asset-meta">{{ formatDuration(audio.duration) }}</span>
            </div>
            <el-button text size="small" @click.stop="deleteAsset('audios', audio.id)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>

          <el-button class="add-btn" @click="importAsset('audios')">
            <el-icon><Plus /></el-icon>
            添加音乐
          </el-button>
        </div>
      </el-tab-pane>

      <el-tab-pane label="图片" name="images">
        <div class="asset-list">
          <div
            class="asset-item"
            v-for="image in images"
            :key="image.id"
            draggable="true"
            @dragstart="onDragStart($event, image, 'image')"
          >
            <div class="asset-thumbnail image">
              <el-icon><Picture /></el-icon>
            </div>
            <div class="asset-info">
              <span class="asset-name">{{ image.name }}</span>
            </div>
            <el-button text size="small" @click.stop="deleteAsset('images', image.id)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>

          <el-button class="add-btn" @click="importAsset('images')">
            <el-icon><Plus /></el-icon>
            添加图片
          </el-button>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { VideoCameraFilled, Headset, Picture, Plus, Delete } from '@element-plus/icons-vue'
import { useProjectStore } from '@/stores/project'
import { ElMessage } from 'element-plus'

const projectStore = useProjectStore()
const activeTab = ref('videos')

const videos = computed(() => projectStore.assets.videos || [])
const audios = computed(() => projectStore.assets.audios || [])
const images = computed(() => projectStore.assets.images || [])

// 导入素材
async function importAsset(assetType) {
  const filters = {
    videos: [{ name: '视频', extensions: ['mp4', 'webm', 'mov', 'avi', 'mkv'] }],
    audios: [{ name: '音频', extensions: ['mp3', 'wav', 'ogg', 'flac', 'aac'] }],
    images: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }]
  }

  const result = await window.electronAPI?.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: filters[assetType]
  })

  if (result?.canceled) return

  for (const filePath of result.filePaths) {
    const response = await window.electronAPI?.importAsset(filePath, projectStore.filePath, assetType)
    if (response?.success) {
      let asset = response.asset

      // 获取视频元数据
      if (assetType === 'videos') {
        const metadata = await window.electronAPI?.getVideoMetadata(filePath)
        if (metadata?.success) {
          asset.duration = metadata.metadata.duration
          asset.resolution = [metadata.metadata.video?.width, metadata.metadata.video?.height]
        }
      }

      // 获取音频元数据（使用同样的方法）
      if (assetType === 'audios') {
        const metadata = await window.electronAPI?.getVideoMetadata(filePath)
        if (metadata?.success) {
          asset.duration = metadata.metadata.duration
        }
      }

      projectStore.addAsset(assetType, asset)
      ElMessage.success(`已添加: ${asset.name}`)
    } else {
      ElMessage.error(response?.error || '导入失败')
    }
  }
}

// 删除素材
async function deleteAsset(assetType, assetId) {
  const response = await window.electronAPI?.deleteAsset(assetId, projectStore.filePath)
  if (response?.success) {
    projectStore.deleteAsset(assetType, assetId)
    ElMessage.success('素材已删除')
  } else {
    ElMessage.error(response?.error || '删除失败')
  }
}

// 选择素材
function selectAsset(asset) {
  // TODO: 显示素材详情或预览
}

// 拖拽开始
function onDragStart(event, asset, type) {
  event.dataTransfer.setData('asset', JSON.stringify({ ...asset, type }))
  event.dataTransfer.effectAllowed = 'copy'
}

// 格式化时长
function formatDuration(seconds) {
  if (!seconds) return '--'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
</script>

<style scoped>
.asset-panel {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.asset-panel .el-tabs {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.asset-panel .el-tabs__content {
  flex: 1;
  overflow-y: auto;
}

.asset-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
}

.asset-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  background: var(--bg-color);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.asset-item:hover {
  background: #3a3a4e;
}

.asset-thumbnail {
  width: 48px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #1a1a2a;
  border-radius: 4px;
  color: var(--primary-color);
}

.asset-thumbnail.audio {
  color: var(--success-color);
}

.asset-thumbnail.image {
  color: var(--warning-color);
}

.asset-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.asset-name {
  font-size: 13px;
  color: #e0e0e0;
}

.asset-meta {
  font-size: 11px;
  color: #909399;
}

.add-btn {
  width: 100%;
  margin-top: 8px;
}
</style>