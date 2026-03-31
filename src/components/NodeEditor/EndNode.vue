<template>
  <div class="end-node" :class="{ selected: selected }">
    <div class="node-icon">
      <el-icon><CircleClose /></el-icon>
    </div>
    <span class="node-label">结束</span>
    <Handle type="target" :position="Position.Left" />
  </div>
</template>

<script setup>
import { Handle, Position } from '@vue-flow/core'
import { CircleClose } from '@element-plus/icons-vue'

defineProps({
  id: String,
  data: Object,
  selected: Boolean
})
</script>

<style scoped>
.end-node {
  width: 80px;
  height: 60px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: var(--bg-secondary);
  border: 2px solid var(--danger-color);
  border-radius: 8px;
  transition: all 0.2s;
}

.end-node.selected {
  border-color: #fff;
  box-shadow: 0 0 10px rgba(245, 108, 108, 0.5);
}

.node-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(245, 108, 108, 0.2);
  border-radius: 50%;
  color: var(--danger-color);
}

.node-label {
  font-size: 12px;
  font-weight: 500;
}
</style>