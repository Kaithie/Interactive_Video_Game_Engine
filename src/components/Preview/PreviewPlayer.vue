<template>
  <div class="preview-player">
    <div class="preview-header">
      <h3>游戏预览</h3>
      <div class="preview-controls">
        <el-button size="small" @click="restart">
          <el-icon><RefreshRight /></el-icon>
          重置
        </el-button>
      </div>
    </div>

    <div class="preview-content">
      <!-- 视频播放区域 -->
      <div class="video-container" ref="videoContainerRef">
        <div
          class="video-wrapper"
          ref="videoWrapperRef"
          :style="videoWrapperStyle"
        >
          <video
            ref="videoRef"
            v-if="currentVideo && currentVideoPath"
            :key="videoKey"
            :src="currentVideoPath"
            @loadedmetadata="onVideoMetadata"
            @ended="onVideoEnded"
            @timeupdate="onTimeUpdate"
            @canplay="onVideoCanPlay"
            @error="onVideoError"
            muted
            playsinline
          />

          <!-- 选项区域 - 放在 video-wrapper 内部，跟随视频尺寸 -->
          <div class="options-overlay" v-if="showOptions && currentOptions.length">
            <div
              class="option-button"
              v-for="opt in currentOptions"
              :key="opt.id"
              :style="getButtonStyle(opt)"
              @click="selectOption(opt)"
            >
              {{ opt.text }}
            </div>
          </div>
        </div>

        <div class="no-video" v-if="!currentVideo || !currentVideoPath">
          <el-icon><VideoCameraFilled /></el-icon>
          <p>选择开始节点后预览</p>
        </div>
      </div>
    </div>

    <!-- 状态信息 -->
    <div class="preview-status">
      <span>当前节点: {{ currentNodeLabel }}</span>
      <span v-if="isLooping">等待用户选择...</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { RefreshRight, VideoCameraFilled } from '@element-plus/icons-vue'
import { useProjectStore } from '@/stores/project'
import { computeButtonStyle } from '@/utils/buttonStyleUtils'

const projectStore = useProjectStore()

const videoRef = ref(null)
const videoContainerRef = ref(null)
const videoWrapperRef = ref(null)
const currentNodeId = ref(null)
const showOptions = ref(false)
const isLooping = ref(false)

// 视频原始尺寸
const videoAspectRatio = ref(16 / 9) // 默认 16:9
const containerSize = ref({ width: 0, height: 0 })

// 计算 video-wrapper 的样式（模拟 object-fit: contain）
const videoWrapperStyle = computed(() => {
  if (containerSize.value.width === 0 || containerSize.value.height === 0) {
    return { width: '100%', height: '100%' }
  }

  const containerAspect = containerSize.value.width / containerSize.value.height
  const videoAspect = videoAspectRatio.value

  // 计算实际显示尺寸
  let width, height
  if (containerAspect > videoAspect) {
    // 容器更宽，视频高度填满，宽度按比例
    height = containerSize.value.height
    width = height * videoAspect
  } else {
    // 容器更高，视频宽度填满，高度按比例
    width = containerSize.value.width
    height = width / videoAspect
  }

  return {
    width: width + 'px',
    height: height + 'px'
  }
})

// 当前节点
const currentNode = computed(() => {
  return projectStore.nodes.find(n => n.id === currentNodeId.value)
})

// 当前节点标签
const currentNodeLabel = computed(() => {
  if (!currentNode.value) return '--'
  if (currentNode.value.type === 'start') return '开始'
  if (currentNode.value.type === 'end') return '结束'
  const video = projectStore.assets.videos.find(v => v.id === currentNode.value.video_id)
  return video?.name || '视频节点'
})

// 当前视频
const currentVideo = computed(() => {
  if (!currentNode.value) return null
  if (currentNode.value.type === 'video') {
    return projectStore.assets.videos.find(v => v.id === currentNode.value.video_id)
  }
  return null
})

// 当前视频路径（完整路径）
const currentVideoPath = ref('')

// 视频元素 key，用于强制重新渲染
const videoKey = ref(0)

// 是否已开始播放（防止重复触发）
const hasStartedPlaying = ref(false)

// 获取视频完整路径
async function loadVideoPath(videoId) {
  console.log('[Preview] loadVideoPath called', { videoId, filePath: projectStore.filePath })
  if (!videoId || !projectStore.filePath) {
    currentVideoPath.value = ''
    return
  }

  const result = await window.electronAPI?.getAssetPath(videoId, projectStore.filePath)
  console.log('[Preview] getAssetPath result:', result)
  if (result?.success && result.path) {
    // 使用自定义 local:// 协议访问本地文件（Electron 注册的协议）
    currentVideoPath.value = 'local://' + result.path
    console.log('[Preview] video path set to:', currentVideoPath.value)
  } else {
    currentVideoPath.value = ''
  }
}

// 视频可以播放时，开始播放
function onVideoCanPlay() {
  console.log('[Preview] Video canplay event fired')
  console.log('[Preview] videoRef.value:', videoRef.value)
  console.log('[Preview] videoRef.paused:', videoRef.value?.paused)
  console.log('[Preview] videoRef.readyState:', videoRef.value?.readyState)

  // 如果已经开始播放，不重复触发
  if (hasStartedPlaying.value) {
    console.log('[Preview] Already playing, skipping')
    return
  }

  if (videoRef.value) {
    hasStartedPlaying.value = true
    // 确保从开头播放
    videoRef.value.currentTime = 0
    const playPromise = videoRef.value.play()
    if (playPromise !== undefined) {
      playPromise.then(() => {
        console.log('[Preview] Video playing successfully')
      }).catch(err => {
        console.warn('[Preview] Play failed:', err.name, err.message)
        hasStartedPlaying.value = false
      })
    }
  }
}

// 视频元数据加载完成，获取原始宽高比
function onVideoMetadata() {
  if (videoRef.value) {
    const vw = videoRef.value.videoWidth
    const vh = videoRef.value.videoHeight
    if (vw && vh) {
      videoAspectRatio.value = vw / vh
      console.log('[Preview] Video aspect ratio:', vw, vh, videoAspectRatio.value)
    }
  }
}

// ResizeObserver 监听容器尺寸变化
let resizeObserver = null

function updateContainerSize() {
  if (videoContainerRef.value) {
    containerSize.value = {
      width: videoContainerRef.value.clientWidth,
      height: videoContainerRef.value.clientHeight
    }
  }
}

// 视频加载错误
function onVideoError(event) {
  const error = videoRef.value?.error
  console.error('[Preview] Video error:', error)
  if (error) {
    console.error('[Preview] Error code:', error.code)
    console.error('[Preview] Error message:', error.message)
  }
}

// 监听当前视频变化，加载路径
watch(currentVideo, (video) => {
  if (video) {
    loadVideoPath(video.id)
  } else {
    currentVideoPath.value = ''
  }
}, { immediate: true })

// 监听视频路径变化，更新 key 强制重新渲染
watch(currentVideoPath, (path) => {
  console.log('[Preview] currentVideoPath changed:', path)
  if (path) {
    // 更新 key 强制 video 元素重新渲染
    videoKey.value++
    // 重置播放标志
    hasStartedPlaying.value = false
    console.log('[Preview] videoKey updated to:', videoKey.value)
  }
})

// 当前选项列表
const currentOptions = computed(() => {
  return currentNode.value?.options || []
})

// 开始预览
function startPreview() {
  const entryNode = projectStore.entryNode
  if (!entryNode) {
    // 尝试找开始节点
    const startNode = projectStore.nodes.find(n => n.type === 'start')
    if (startNode) {
      goToNextNode(startNode)
    } else if (projectStore.nodes.length > 0) {
      currentNodeId.value = projectStore.nodes[0].id
      playCurrentNode()
    }
  } else {
    currentNodeId.value = entryNode
    playCurrentNode()
  }
}

// 播放当前节点
function playCurrentNode() {
  const node = currentNode.value
  if (!node) return

  console.log('[Preview] playCurrentNode called, node:', node.id, node.type)
  showOptions.value = false
  isLooping.value = false

  if (node.type === 'start') {
    // 开始节点：自动跳转到下一个
    setTimeout(() => goToNextNode(node), 500)
  } else if (node.type === 'end') {
    // 结束节点：停止
    // TODO: 显示结束画面
  } else if (node.type === 'video') {
    // 视频节点：不在这里调用 play()，等 onVideoCanPlay 事件触发
    // 路径加载和播放完全由 watch 和 onVideoCanPlay 处理
    console.log('[Preview] Video node, waiting for canplay event')
  }
}

// 视频播放结束
function onVideoEnded() {
  const node = currentNode.value
  if (!node) return

  if (node.wait_loop?.enabled) {
    // 进入等待循环
    isLooping.value = true
    showOptions.value = true
    playLoopVideo()
  } else if (node.options?.length > 0) {
    // 显示选项
    showOptions.value = true
  } else {
    // 没有选项，自动跳转或结束
    goToNextNode(node)
  }
}

// 播放循环视频
function playLoopVideo() {
  // TODO: 实现循环视频播放逻辑
  // 需要在指定时间范围内循环
}

// 时间更新（用于循环控制）
function onTimeUpdate() {
  if (isLooping.value && currentNode.value?.wait_loop) {
    const { end_time } = currentNode.value.wait_loop
    if (videoRef.value && videoRef.value.currentTime >= end_time) {
      videoRef.value.currentTime = currentNode.value.wait_loop.start_time
    }
  }
}

// 跳转到下一个节点
function goToNextNode(currentNode) {
  // 查找连接的目标节点
  const edges = [] // TODO: 从 store 获取边信息

  if (currentNode.type === 'start') {
    // 开始节点后的第一个视频节点
    const firstVideoNode = projectStore.nodes.find(n => n.type === 'video')
    if (firstVideoNode) {
      currentNodeId.value = firstVideoNode.id
      playCurrentNode()
    }
  }
}

// 选择选项
function selectOption(option) {
  if (option.target_node) {
    currentNodeId.value = option.target_node
    showOptions.value = false
    isLooping.value = false
    playCurrentNode()
  }
}

// 获取按钮样式（使用配置的位置和样式）
function getButtonStyle(opt) {
  const x = opt.position?.x || 50
  const y = opt.position?.y || 80

  // 计算按钮样式（继承全局主题或使用预设/自定义）
  const computedStyle = computeButtonStyle(projectStore.buttonTheme, opt)

  return {
    left: x + '%',
    top: y + '%',
    transform: 'translate(-50%, -50%)',
    cursor: 'pointer',
    minWidth: '80px',
    textAlign: 'center',
    transition: 'all 0.2s',
    ...computedStyle
  }
}

// 重置预览
function restart() {
  currentNodeId.value = null
  showOptions.value = false
  isLooping.value = false
  startPreview()
}

// 监听项目变化
watch(() => projectStore.entryNode, () => {
  if (currentNodeId.value === null) {
    startPreview()
  }
})

onMounted(() => {
  if (projectStore.nodes.length > 0) {
    startPreview()
  }

  // 设置 ResizeObserver（确保 DOM 已准备好）
  nextTick(() => {
    if (videoContainerRef.value) {
      resizeObserver = new ResizeObserver(() => {
        updateContainerSize()
      })
      resizeObserver.observe(videoContainerRef.value)
      updateContainerSize()
    }
  })
})

onUnmounted(() => {
  if (resizeObserver) {
    resizeObserver.disconnect()
  }
})
</script>

<style scoped>
.preview-player {
  width: 100%;
  height: 100%;
  position: relative;
  background: #000;
}

.preview-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  background: rgba(30, 30, 46, 0.8);
  z-index: 10;
}

.preview-header h3 {
  font-size: 16px;
  font-weight: 500;
}

.preview-content {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

.video-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.video-wrapper {
  position: relative;
  background: #000;
}

.video-wrapper video {
  width: 100%;
  height: 100%;
  object-fit: fill;
}

.options-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.no-video {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: #909399;
}

.options-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 5;
}

.option-button {
  position: absolute;
  pointer-events: auto;
  cursor: pointer;
  /* 基础布局样式，具体颜色/背景等由内联样式控制 */
}

.option-button:hover {
  transform: translate(-50%, -50%) scale(1.05);
  filter: brightness(1.1);
}

.preview-status {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  font-size: 12px;
  color: #909399;
  background: rgba(30, 30, 46, 0.8);
  z-index: 10;
}
</style>