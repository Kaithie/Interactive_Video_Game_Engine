<template>
  <div class="position-editor">
    <!-- 视频预览区域 -->
    <div class="preview-area" ref="previewArea">
      <!-- 视频缩略图 -->
      <div class="video-preview" v-if="videoSrc">
        <video ref="previewVideo" :src="videoSrc" muted @loadedmetadata="onVideoLoaded" />
      </div>
      <div class="no-video" v-else>
        <el-icon><VideoCameraFilled /></el-icon>
        <span>请先选择视频</span>
      </div>

      <!-- 按钮位置指示器 -->
      <div
        class="button-indicator"
        v-for="(opt, index) in options"
        :key="opt.id"
        :style="getButtonStyle(opt)"
        @mousedown="startDrag($event, opt, index)"
      >
        <span class="button-label">{{ opt.text || `选项${index + 1}` }}</span>
        <span class="position-info">{{ Math.round(opt.position?.x || 50) }}%, {{ Math.round(opt.position?.y || 80) }}%</span>
      </div>
    </div>

    <!-- 提示信息 -->
    <div class="editor-tip">
      <el-icon><InfoFilled /></el-icon>
      <span>拖动按钮调整位置（百分比坐标）</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { VideoCameraFilled, InfoFilled } from '@element-plus/icons-vue'
import { useProjectStore } from '@/stores/project'
import { computeButtonStyle } from '@/utils/buttonStyleUtils'

const props = defineProps({
  options: {
    type: Array,
    default: () => []
  },
  videoId: {
    type: String,
    default: null
  }
})

const emit = defineEmits(['update:options'])

const projectStore = useProjectStore()
const previewArea = ref(null)
const previewVideo = ref(null)
const videoSrc = ref('')
const videoLoaded = ref(false)

// 正在拖动的按钮
const dragging = ref(null)
const dragIndex = ref(-1)

// 获取视频路径
async function loadVideoPath() {
  if (!props.videoId || !projectStore.filePath) {
    videoSrc.value = ''
    return
  }

  const result = await window.electronAPI?.getAssetPath(props.videoId, projectStore.filePath)
  if (result?.success && result.path) {
    videoSrc.value = 'local://' + result.path
  } else {
    videoSrc.value = ''
  }
}

// 监听视频ID变化
watch(() => props.videoId, () => {
  loadVideoPath()
}, { immediate: true })

// 视频加载完成
function onVideoLoaded() {
  videoLoaded.value = true
}

// 获取按钮样式（合并全局预设 + 单按钮覆盖）
function getButtonStyle(opt) {
  const x = opt.position?.x || 50
  const y = opt.position?.y || 80

  // 获取全局主题
  const globalTheme = projectStore.buttonTheme

  // 获取按钮样式配置
  const optionStyle = {
    styleMode: opt.styleMode || 'inherit',
    stylePreset: opt.stylePreset,
    customStyle: opt.customStyle
  }

  // 计算最终样式
  const computedStyle = computeButtonStyle(globalTheme, optionStyle)

  return {
    position: 'absolute',
    left: x + '%',
    top: y + '%',
    transform: 'translate(-50%, -50%)',
    cursor: 'move',
    userSelect: 'none',
    minWidth: '80px',
    textAlign: 'center',
    transition: 'box-shadow 0.2s',
    ...computedStyle
  }
}

// 开始拖动
function startDrag(event, opt, index) {
  event.preventDefault()
  dragging.value = opt
  dragIndex.value = index

  document.addEventListener('mousemove', onDrag)
  document.addEventListener('mouseup', endDrag)
}

// 拖动中
function onDrag(event) {
  if (!dragging.value || !previewArea.value) return

  const rect = previewArea.value.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * 100
  const y = ((event.clientY - rect.top) / rect.height) * 100

  // 限制范围 5% - 95%
  const clampedX = Math.max(5, Math.min(95, x))
  const clampedY = Math.max(5, Math.min(95, y))

  // 更新位置
  const newOptions = [...props.options]
  newOptions[dragIndex.value] = {
    ...newOptions[dragIndex.value],
    position: { x: clampedX, y: clampedY }
  }

  emit('update:options', newOptions)
}

// 结束拖动
function endDrag() {
  dragging.value = null
  dragIndex.value = -1
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', endDrag)
  projectStore.markDirty()
}

// 清理事件监听
onUnmounted(() => {
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', endDrag)
})
</script>

<style scoped>
.position-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.preview-area {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #1a1a2a;
  border-radius: 8px;
  overflow: hidden;
}

.video-preview {
  width: 100%;
  height: 100%;
}

.video-preview video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.no-video {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #909399;
  font-size: 12px;
}

.button-indicator {
  /* 基础布局样式，具体样式由 getButtonStyle 动态计算 */
  display: flex;
  flex-direction: column;
  align-items: center;
}

.button-indicator:active {
  cursor: grabbing;
}

.button-label {
  display: block;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100px;
}

.position-info {
  display: block;
  font-size: 10px;
  opacity: 0.7;
  margin-top: 2px;
}

.editor-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #909399;
}
</style>