<template>
  <div class="app-container">
    <!-- 无项目时显示欢迎界面 -->
    <WelcomeScreen v-if="!currentProject" @create="handleCreateProject" @open="handleOpenProject" />

    <!-- 有项目时显示编辑器 -->
    <EditorLayout v-else />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import WelcomeScreen from '@/components/layout/WelcomeScreen.vue'
import EditorLayout from '@/components/layout/EditorLayout.vue'
import { useProjectStore } from '@/stores/project'

const projectStore = useProjectStore()
const currentProject = ref(null)

// 监听项目状态变化
onMounted(() => {
  currentProject.value = projectStore.project

  // 监听菜单事件
  window.electronAPI?.onMenuNewProject(() => handleCreateProject())
  window.electronAPI?.onMenuSaveProject(() => handleSaveProject())
  window.electronAPI?.onMenuExportGame(() => handleExportGame())
  window.electronAPI?.onProjectOpened((event, filePath) => handleOpenProject(filePath))

  // 监听 store 变化
  projectStore.$subscribe((mutation, state) => {
    currentProject.value = state.project
  })
})

onUnmounted(() => {
  window.electronAPI?.removeAllListeners('menu:new-project')
  window.electronAPI?.removeAllListeners('menu:save-project')
  window.electronAPI?.removeAllListeners('menu:export-game')
  window.electronAPI?.removeAllListeners('project:opened')
})

// 创建新项目
async function handleCreateProject() {
  const result = await window.electronAPI?.showOpenFolderDialog()
  if (!result || result.canceled || result.filePaths.length === 0) return

  const projectName = '我的游戏' // TODO: 弹窗输入名称
  const response = await window.electronAPI?.createProject(result.filePaths[0], projectName)
  if (response?.success) {
    projectStore.loadProject(response.projectData)
    projectStore.setFilePath(response.projectPath)
  }
}

// 打开项目
async function handleOpenProject(filePath) {
  if (!filePath) {
    const result = await window.electronAPI?.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: '游戏项目', extensions: ['vge'] }]
    })
    if (!result || result.canceled || result.filePaths.length === 0) return
    filePath = result.filePaths[0]
  }

  const response = await window.electronAPI?.loadProject(filePath)
  if (response?.success) {
    projectStore.loadProject(response.projectData)
    projectStore.setFilePath(filePath)
  }
}

// 保存项目
async function handleSaveProject() {
  if (!projectStore.project) return
  const response = await window.electronAPI?.saveProject(projectStore.getProjectData())
  if (response?.success) {
    // TODO: 提示保存成功
  }
}

// 导出游戏
async function handleExportGame() {
  if (!projectStore.project) return

  const result = await window.electronAPI?.showOpenFolderDialog()
  if (!result || result.canceled || result.filePaths.length === 0) return

  const response = await window.electronAPI?.exportGame(
    projectStore.filePath,
    result.filePaths[0]
  )
  if (response?.success) {
    // TODO: 提示导出成功
  }
}
</script>

<style scoped>
.app-container {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}
</style>