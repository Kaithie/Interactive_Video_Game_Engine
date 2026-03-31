<template>
  <div class="start-node" :class="{ selected: selected }">
    <div class="node-icon">
      <el-icon><VideoPlay /></el-icon>
    </div>
    <span class="node-label">开始</span>
    <Handle type="source" :position="Position.Right" />
  </div>
</template>

<script setup>
import { Handle, Position } from '@vue-flow/core'
import { VideoPlay } from '@element-plus/icons-vue'

defineProps({
  id: String,
  data: Object,
  selected: Boolean
})
</script>

<style scoped>
.start-node {
  width: 80px;
  height: 60px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: var(--bg-secondary);
  border: 2px solid var(--success-color);
  border-radius: 8px;
  transition: all 0.2s;
}

.start-node.selected {
  border-color: #fff;
  box-shadow: 0 0 10px rgba(103, 194, 58, 0.5);
}

.node-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(103, 194, 58, 0.2);
  border-radius: 50%;
  color: var(--success-color);
}

.node-label {
  font-size: 12px;
  font-weight: 500;
}
</style>