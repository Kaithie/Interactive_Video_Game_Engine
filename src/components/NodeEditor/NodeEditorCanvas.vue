<template>
  <div class="node-editor-canvas">
    <VueFlow
      v-model:nodes="flowNodes"
      v-model:edges="flowEdges"
      :default-viewport="{ zoom: 1, x: 0, y: 0 }"
      :min-zoom="0.2"
      :max-zoom="2"
      :snap-to-grid="true"
      :snap-grid="[20, 20]"
      @node-click="onNodeClick"
      @node-double-click="onNodeDoubleClick"
      @connect="onConnect"
      @nodes-change="onNodesChange"
      class="vue-flow-canvas"
    >
      <!-- 背景 -->
      <Background pattern-color="#3a3a4e" :gap="20" />

      <!-- 控制按钮 -->
      <Controls position="bottom-left" />

      <!-- 小地图 -->
      <MiniMap pannable zoomable position="bottom-right" :node-color="getNodeColor" />

      <!-- 自定义节点类型 -->
      <template #node-video="nodeProps">
        <VideoNode :data="nodeProps.data" :id="nodeProps.id" :selected="nodeProps.selected" />
      </template>

      <template #node-start="nodeProps">
        <StartNode :data="nodeProps.data" :id="nodeProps.id" :selected="nodeProps.selected" />
      </template>

      <template #node-end="nodeProps">
        <EndNode :data="nodeProps.data" :id="nodeProps.id" :selected="nodeProps.selected" />
      </template>
    </VueFlow>

    <!-- 添加节点工具栏 -->
    <div class="node-toolbar">
      <el-dropdown trigger="click" @command="addNode">
        <el-button type="primary">
          <el-icon><Plus /></el-icon>
          添加节点
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="video">
              <el-icon><VideoCamera /></el-icon>
              视频节点
            </el-dropdown-item>
            <el-dropdown-item command="start">
              <el-icon><VideoPlay /></el-icon>
              开始节点
            </el-dropdown-item>
            <el-dropdown-item command="end">
              <el-icon><CircleClose /></el-icon>
              结束节点
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <el-button @click="deleteSelectedNode" :disabled="!selectedNodeId">
        <el-icon><Delete /></el-icon>
        删除
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import { MiniMap } from '@vue-flow/minimap'
import { Plus, VideoCamera, VideoPlay, CircleClose, Delete } from '@element-plus/icons-vue'
import { useProjectStore } from '@/stores/project'
import { useEditorStore } from '@/stores/editor'
import VideoNode from './VideoNode.vue'
import StartNode from './StartNode.vue'
import EndNode from './EndNode.vue'

const projectStore = useProjectStore()
const editorStore = useEditorStore()

const { addNodes, addEdges, removeNodes, getNodes, fitView } = useVueFlow()

const selectedNodeId = ref(null)

// 使用 ref 而非 computed，让 VueFlow 可以写入
const flowNodes = ref([])
const flowEdges = ref([])

// 同步项目节点到 flowNodes
watch(
  () => projectStore.nodes,
  (nodes) => {
    flowNodes.value = nodes.map(node => ({
      id: node.id,
      type: node.type || 'video',
      position: node.position || { x: 100, y: 100 },
      data: node,
      selected: node.id === selectedNodeId.value
    }))
  },
  { deep: true, immediate: true }
)

// 同步选项到 flowEdges
watch(
  () => projectStore.nodes,
  (nodes) => {
    const edges = []
    nodes.forEach(node => {
      if (node.options) {
        node.options.forEach((opt, index) => {
          if (opt.target_node) {
            edges.push({
              id: `${node.id}-${opt.id}`,
              source: node.id,
              target: opt.target_node,
              label: opt.text,
              type: 'smoothstep',
              animated: true,
              style: { stroke: '#409eff', strokeWidth: 2 },
              labelStyle: { fill: '#e0e0e0', fontSize: 12 },
              labelBgStyle: { fill: '#2a2a3e', fillOpacity: 0.8 }
            })
          }
        })
      }
    })
    flowEdges.value = edges
  },
  { deep: true, immediate: true }
)

// 监听选中状态
watch(selectedNodeId, (id) => {
  editorStore.selectNode(id)
})

// 点击节点
function onNodeClick(event) {
  // VueFlow 事件参数: { node, ... }
  const nodeId = event?.node?.id || event?.id
  if (nodeId) {
    selectedNodeId.value = nodeId
  }
}

// 双击节点打开视频配置
function onNodeDoubleClick(event) {
  const nodeId = event?.node?.id || event?.id
  if (nodeId) {
    selectedNodeId.value = nodeId
    const node = projectStore.nodes.find(n => n.id === nodeId)
    if (node?.type === 'video' && !node.video_id) {
      // 触发视频选择对话框
      editorStore.showVideoSelector(nodeId)
    }
  }
}

// 连接节点
function onConnect(params) {
  // 创建新连接时，需要添加选项
  const sourceNode = projectStore.nodes.find(n => n.id === params.source)
  if (sourceNode) {
    const newOption = {
      id: `opt_${Date.now()}`,
      text: '新选项',
      target_node: params.target
    }
    if (!sourceNode.options) {
      sourceNode.options = []
    }
    sourceNode.options.push(newOption)
    projectStore.markDirty()
  }
}

// 节点位置变化
function onNodesChange(changes) {
  changes.forEach(change => {
    if (change.type === 'position' && change.position) {
      projectStore.updateNode(change.id, { position: change.position })
    }
  })
}

// 添加节点
function addNode(type) {
  const id = `node_${Date.now()}`
  const position = { x: 200 + Math.random() * 100, y: 200 + Math.random() * 100 }

  const newNode = {
    id,
    type,
    position,
    video_id: null,
    options: type === 'video' ? [] : null,
    wait_loop: type === 'video' ? { enabled: false, video_id: null, start_time: 0, end_time: 10 } : null
  }

  projectStore.addNode(newNode)
  selectedNodeId.value = id

  // 自动调整视图
  setTimeout(() => fitView({ padding: 0.2 }), 100)
}

// 删除选中节点
function deleteSelectedNode() {
  if (selectedNodeId.value) {
    projectStore.deleteNode(selectedNodeId.value)
    selectedNodeId.value = null
  }
}

// 小地图节点颜色
function getNodeColor(node) {
  switch (node.type) {
    case 'start': return '#67c23a'
    case 'end': return '#f56c6c'
    case 'video': return '#409eff'
    default: return '#909399'
  }
}

// 初始化时调整视图
onMounted(() => {
  setTimeout(() => fitView({ padding: 0.2 }), 200)
})
</script>

<style scoped>
.node-editor-canvas {
  width: 100%;
  height: 100%;
  position: relative;
}

.vue-flow-canvas {
  width: 100%;
  height: 100%;
}

.node-toolbar {
  position: absolute;
  top: 16px;
  left: 16px;
  display: flex;
  gap: 8px;
  z-index: 10;
}
</style>