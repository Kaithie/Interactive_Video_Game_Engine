import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useEditorStore = defineStore('editor', () => {
  // 编辑器状态
  const selectedNodeId = ref(null)
  const hoveredNodeId = ref(null)
  const zoomLevel = ref(1)
  const canvasOffset = ref({ x: 0, y: 0 })

  // 当前选中的节点
  const selectedNode = computed(() => {
    // 从 project store 获取
    return null // TODO: 实现
  })

  // 编辑器模式
  const editMode = ref('edit') // 'edit' | 'preview'

  // 面板状态
  const leftPanelWidth = ref(250)
  const rightPanelWidth = ref(300)
  const leftPanelCollapsed = ref(false)
  const rightPanelCollapsed = ref(false)

  // 视频选择器状态
  const videoSelectorVisible = ref(false)
  const videoSelectorNodeId = ref(null)

  // 选择节点
  function selectNode(nodeId) {
    selectedNodeId.value = nodeId
  }

  // 清除选择
  function clearSelection() {
    selectedNodeId.value = null
  }

  // 设置悬停节点
  function setHoveredNode(nodeId) {
    hoveredNodeId.value = nodeId
  }

  // 设置缩放级别
  function setZoomLevel(level) {
    zoomLevel.value = Math.max(0.1, Math.min(2, level))
  }

  // 设置画布偏移
  function setCanvasOffset(offset) {
    canvasOffset.value = offset
  }

  // 切换编辑模式
  function toggleEditMode() {
    editMode.value = editMode.value === 'edit' ? 'preview' : 'edit'
  }

  // 切换面板
  function toggleLeftPanel() {
    leftPanelCollapsed.value = !leftPanelCollapsed.value
  }

  function toggleRightPanel() {
    rightPanelCollapsed.value = !rightPanelCollapsed.value
  }

  // 设置面板宽度
  function setLeftPanelWidth(width) {
    leftPanelWidth.value = Math.max(200, Math.min(500, width))
  }

  function setRightPanelWidth(width) {
    rightPanelWidth.value = Math.max(250, Math.min(600, width))
  }

  // 显示视频选择器
  function showVideoSelector(nodeId) {
    videoSelectorNodeId.value = nodeId
    videoSelectorVisible.value = true
  }

  // 隐藏视频选择器
  function hideVideoSelector() {
    videoSelectorVisible.value = false
    videoSelectorNodeId.value = null
  }

  return {
    selectedNodeId,
    hoveredNodeId,
    zoomLevel,
    canvasOffset,
    selectedNode,
    editMode,
    leftPanelWidth,
    rightPanelWidth,
    leftPanelCollapsed,
    rightPanelCollapsed,
    videoSelectorVisible,
    videoSelectorNodeId,
    selectNode,
    clearSelection,
    setHoveredNode,
    setZoomLevel,
    setCanvasOffset,
    toggleEditMode,
    toggleLeftPanel,
    toggleRightPanel,
    setLeftPanelWidth,
    setRightPanelWidth,
    showVideoSelector,
    hideVideoSelector
  }
})