<template>
  <div class="video-node" :class="{ selected: selected }">
    <div class="node-header">
      <el-icon><VideoCamera /></el-icon>
      <span>视频节点</span>
    </div>

    <div class="node-content">
      <!-- 视频预览 -->
      <div class="video-preview" v-if="data.video_id">
        <video
          ref="videoRef"
          :src="videoSrc"
          @loadedmetadata="onVideoLoaded"
          muted
        />
        <div class="video-info">
          <span>{{ formatDuration(videoDuration || storedDuration) }}</span>
        </div>
      </div>
      <div class="video-placeholder" v-else>
        <el-icon><VideoCameraFilled /></el-icon>
        <span>双击选择视频</span>
      </div>

      <!-- 选项数量 -->
      <div class="options-count" v-if="data.options?.length">
        {{ data.options.length }} 个选项
      </div>

      <!-- 等待循环标记 -->
      <div class="wait-loop-tag" v-if="data.wait_loop?.enabled">
        <el-icon><RefreshRight /></el-icon>
        循环等待
      </div>
    </div>

    <!-- 输出连接点 -->
    <Handle
      v-for="(opt, index) in data.options"
      :key="opt.id"
      type="source"
      :position="Position.Right"
      :id="opt.id"
      :style="{ top: `${60 + index * 30}px` }"
    />

    <!-- 输入连接点 -->
    <Handle type="target" :position="Position.Left" id="input" />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { VideoCamera, VideoCameraFilled, RefreshRight } from '@element-plus/icons-vue'
import { useProjectStore } from '@/stores/project'

const props = defineProps({
  id: String,
  data: Object,
  selected: Boolean
})

const projectStore = useProjectStore()
const videoRef = ref(null)
const videoDuration = ref(0)
const videoSrc = ref('')

// 获取视频对象
const video = computed(() => {
  if (!props.data.video_id) return null
  return projectStore.assets.videos.find(v => v.id === props.data.video_id)
})

// 异步加载视频路径
async function loadVideoPath() {
  if (!props.data.video_id || !projectStore.filePath) {
    console.log('[VideoNode] No video_id or filePath', { video_id: props.data.video_id, filePath: projectStore.filePath })
    videoSrc.value = ''
    return
  }

  console.log('[VideoNode] Loading video path...', { video_id: props.data.video_id, filePath: projectStore.filePath })
  const result = await window.electronAPI?.getAssetPath(props.data.video_id, projectStore.filePath)
  console.log('[VideoNode] getAssetPath result:', result)

  if (result?.success && result.path) {
    videoSrc.value = 'local://' + result.path
    console.log('[VideoNode] videoSrc set to:', videoSrc.value)
  } else {
    videoSrc.value = ''
    console.log('[VideoNode] Failed to get asset path')
  }
}

// 监听视频ID变化
watch(() => props.data.video_id, () => {
  loadVideoPath()
}, { immediate: true })

// 视频加载完成
function onVideoLoaded() {
  if (videoRef.value) {
    videoDuration.value = videoRef.value.duration
  }
}

// 使用存储的时长（从导入时获取的元数据）
const storedDuration = computed(() => {
  return video.value?.duration || 0
})

// 格式化时长
function formatDuration(seconds) {
  if (!seconds) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
</script>

<style scoped>
.video-node {
  min-width: 180px;
  background: var(--bg-secondary);
  border: 2px solid var(--node-video);
  border-radius: 8px;
  transition: all 0.2s;
}

.video-node.selected {
  border-color: #fff;
  box-shadow: 0 0 10px rgba(74, 158, 255, 0.5);
}

.node-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(74, 158, 255, 0.1);
  border-radius: 6px 6px 0 0;
  font-size: 12px;
  font-weight: 500;
}

.node-content {
  padding: 12px;
}

.video-preview {
  position: relative;
  width: 160px;
  height: 90px;
  background: #1a1a2a;
  border-radius: 4px;
  overflow: hidden;
}

.video-preview video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.video-info {
  position: absolute;
  bottom: 4px;
  right: 4px;
  background: rgba(0, 0, 0, 0.6);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 11px;
}

.video-placeholder {
  width: 160px;
  height: 90px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: #1a1a2a;
  border-radius: 4px;
  color: #909399;
  font-size: 11px;
}

.options-count {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
}

.wait-loop-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 8px;
  font-size: 11px;
  color: var(--success-color);
}
</style>