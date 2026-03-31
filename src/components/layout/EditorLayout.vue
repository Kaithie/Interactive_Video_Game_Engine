<template>
  <div class="editor-layout">
    <!-- 顶部工具栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <el-button text @click="handleBack">
          <el-icon><Back /></el-icon>
          返回
        </el-button>
        <span class="project-name">{{ projectStore.projectName }}</span>
        <span class="dirty-indicator" v-if="projectStore.isDirty">*</span>
      </div>

      <div class="toolbar-center">
        <el-button-group>
          <el-button :type="editMode === 'edit' ? 'primary' : 'default'" @click="editMode = 'edit'">
            <el-icon><Edit /></el-icon>
            编辑
          </el-button>
          <el-button :type="editMode === 'preview' ? 'primary' : 'default'" @click="editMode = 'preview'">
            <el-icon><View /></el-icon>
            预览
          </el-button>
        </el-button-group>
      </div>

      <div class="toolbar-right">
        <el-button @click="handleSave" :disabled="!projectStore.isDirty">
          <el-icon><DocumentCopy /></el-icon>
          保存
        </el-button>
        <el-button type="primary" @click="handleExport">
          <el-icon><Download /></el-icon>
          导出
        </el-button>
      </div>
    </div>

    <!-- 主编辑区域 -->
    <div class="editor-main">
      <!-- 左侧素材面板 -->
      <div class="left-panel" :class="{ collapsed: leftPanelCollapsed }">
        <div class="panel-header">
          <span>素材库</span>
          <el-button text size="small" @click="leftPanelCollapsed = !leftPanelCollapsed">
            <el-icon><DArrowRight v-if="leftPanelCollapsed" /><DArrowLeft v-else /></el-icon>
          </el-button>
        </div>
        <AssetPanel v-if="!leftPanelCollapsed" />
      </div>

      <!-- 中间节点编辑器 -->
      <div class="canvas-area">
        <NodeEditorCanvas v-if="editMode === 'edit'" />
        <PreviewPlayer v-else />
      </div>

      <!-- 右侧属性面板 -->
      <div class="right-panel" :class="{ collapsed: rightPanelCollapsed }">
        <div class="panel-header">
          <span>属性配置</span>
          <el-button text size="small" @click="rightPanelCollapsed = !rightPanelCollapsed">
            <el-icon><DArrowLeft v-if="rightPanelCollapsed" /><DArrowRight v-else /></el-icon>
          </el-button>
        </div>
        <OptionPanel v-if="!rightPanelCollapsed && selectedNode" :node="selectedNode" />
        <div v-else-if="!rightPanelCollapsed" class="empty-tip">
          选择一个节点以配置属性
        </div>
      </div>
    </div>

    <!-- 视频选择对话框 -->
    <el-dialog
      v-model="editorStore.videoSelectorVisible"
      title="选择视频"
      width="500px"
      @close="editorStore.hideVideoSelector"
    >
      <div class="video-selector-list">
        <div
          class="video-item"
          v-for="video in projectStore.assets.videos"
          :key="video.id"
          @click="selectVideo(video.id)"
        >
          <div class="video-thumb">
            <el-icon><VideoCameraFilled /></el-icon>
          </div>
          <div class="video-info">
            <span class="video-name">{{ video.name }}</span>
            <span class="video-duration">{{ formatDuration(video.duration) }}</span>
          </div>
        </div>
        <div class="empty-tip" v-if="!projectStore.assets.videos?.length">
          暂无视频素材，请先在左侧素材库导入视频
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { Back, Edit, View, DocumentCopy, Download, DArrowLeft, DArrowRight, VideoCameraFilled } from '@element-plus/icons-vue'
import { useProjectStore } from '@/stores/project'
import { useEditorStore } from '@/stores/editor'
import AssetPanel from '@/components/AssetPanel/AssetPanel.vue'
import NodeEditorCanvas from '@/components/NodeEditor/NodeEditorCanvas.vue'
import PreviewPlayer from '@/components/Preview/PreviewPlayer.vue'
import OptionPanel from '@/components/OptionPanel/OptionPanel.vue'

const projectStore = useProjectStore()
const editorStore = useEditorStore()

const editMode = ref('edit')
const leftPanelCollapsed = ref(false)
const rightPanelCollapsed = ref(false)

const selectedNode = computed(() => {
  if (!editorStore.selectedNodeId) return null
  return projectStore.nodes.find(n => n.id === editorStore.selectedNodeId)
})

// 返回欢迎页
function handleBack() {
  if (projectStore.isDirty) {
    // TODO: 提示保存
  }
  projectStore.closeProject()
}

// 保存项目
async function handleSave() {
  const result = await window.electronAPI?.saveProject(projectStore.getProjectData())
  if (result?.success) {
    projectStore.markSaved()
    // TODO: 提示保存成功
  }
}

// 导出游戏
async function handleExport() {
  const result = await window.electronAPI?.showOpenFolderDialog()
  if (!result.canceled && result.filePaths.length > 0) {
    const response = await window.electronAPI?.exportGame(
      projectStore.filePath,
      result.filePaths[0]
    )
    if (response?.success) {
      // TODO: 提示导出成功
    }
  }
}

// 监听菜单事件
onMounted(() => {
  window.electronAPI?.onMenuSaveProject(() => handleSave())
  window.electronAPI?.onMenuExportGame(() => handleExport())
})

onUnmounted(() => {
  window.electronAPI?.removeAllListeners('menu:save-project')
  window.electronAPI?.removeAllListeners('menu:export-game')
})

// 选择视频
function selectVideo(videoId) {
  const nodeId = editorStore.videoSelectorNodeId
  if (nodeId) {
    const node = projectStore.nodes.find(n => n.id === nodeId)
    if (node) {
      node.video_id = videoId
      projectStore.markDirty()
    }
  }
  editorStore.hideVideoSelector()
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
.editor-layout {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-color);
}

.toolbar {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-color);
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.project-name {
  font-size: 16px;
  font-weight: 500;
  color: #e0e0e0;
}

.dirty-indicator {
  color: var(--warning-color);
  font-size: 18px;
}

.toolbar-center {
  display: flex;
  gap: 8px;
}

.toolbar-right {
  display: flex;
  gap: 8px;
}

.editor-main {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.left-panel {
  width: 250px;
  background: var(--bg-secondary);
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  transition: width 0.2s;
}

.left-panel.collapsed {
  width: 40px;
}

.right-panel {
  width: 300px;
  background: var(--bg-secondary);
  border-left: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  transition: width 0.2s;
}

.right-panel.collapsed {
  width: 40px;
}

.panel-header {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  border-bottom: 1px solid var(--border-color);
  font-size: 14px;
  font-weight: 500;
}

.canvas-area {
  flex: 1;
  overflow: hidden;
}

.empty-tip {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  font-size: 14px;
}

.video-selector-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
}

.video-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--bg-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.video-item:hover {
  background: var(--bg-secondary);
  border: 1px solid var(--primary-color);
}

.video-thumb {
  width: 60px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #1a1a2a;
  border-radius: 4px;
  color: #909399;
}

.video-info {
  flex: 1;
}

.video-name {
  display: block;
  font-size: 14px;
  color: #e0e0e0;
}

.video-duration {
  display: block;
  font-size: 12px;
  color: #909399;
}
</style>