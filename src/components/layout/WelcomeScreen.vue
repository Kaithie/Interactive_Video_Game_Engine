<template>
  <div class="welcome-screen">
    <div class="welcome-content">
      <h1 class="welcome-title">视频交互游戏引擎</h1>
      <p class="welcome-desc">创建属于你的互动故事</p>

      <div class="welcome-actions">
        <el-button type="primary" size="large" @click="$emit('create')">
          <el-icon><Plus /></el-icon>
          创建新项目
        </el-button>
        <el-button size="large" @click="$emit('open')">
          <el-icon><FolderOpened /></el-icon>
          打开项目
        </el-button>
      </div>

      <div class="recent-projects" v-if="recentProjects.length > 0">
        <h3>最近的项目</h3>
        <div class="recent-list">
          <div
            class="recent-item"
            v-for="project in recentProjects"
            :key="project.path"
            @click="$emit('open', project.path)"
          >
            <el-icon><Document /></el-icon>
            <span class="recent-name">{{ project.name }}</span>
            <span class="recent-time">{{ formatDate(project.lastOpened) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Plus, FolderOpened, Document } from '@element-plus/icons-vue'

defineEmits(['create', 'open'])

const recentProjects = ref([])

onMounted(async () => {
  const result = await window.electronAPI?.getRecentProjects()
  if (result?.success) {
    recentProjects.value = result.recentProjects
  }
})

function formatDate(dateStr) {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now - date

  if (diff < 1000 * 60 * 60) return '刚刚'
  if (diff < 1000 * 60 * 60 * 24) return '今天'
  if (diff < 1000 * 60 * 60 * 24 * 7) return '本周'
  return date.toLocaleDateString()
}
</script>

<style scoped>
.welcome-screen {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1e1e2e 0%, #2a2a3e 100%);
}

.welcome-content {
  text-align: center;
  max-width: 500px;
}

.welcome-title {
  font-size: 36px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 12px;
}

.welcome-desc {
  font-size: 16px;
  color: #909399;
  margin-bottom: 40px;
}

.welcome-actions {
  display: flex;
  gap: 16px;
  justify-content: center;
  margin-bottom: 40px;
}

.recent-projects {
  text-align: left;
}

.recent-projects h3 {
  font-size: 14px;
  color: #909399;
  margin-bottom: 12px;
  padding-left: 8px;
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.recent-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: var(--bg-secondary);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.recent-item:hover {
  background: #3a3a4e;
}

.recent-name {
  flex: 1;
  color: #e0e0e0;
}

.recent-time {
  font-size: 12px;
  color: #909399;
}
</style>