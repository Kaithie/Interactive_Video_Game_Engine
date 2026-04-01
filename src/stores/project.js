import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useProjectStore = defineStore('project', () => {
  // 项目数据
  const project = ref(null)
  const filePath = ref(null)
  const isDirty = ref(false) // 是否有未保存的修改

  // 计算属性
  const projectName = computed(() => project.value?.project?.name || '未命名项目')
  const nodes = computed(() => project.value?.nodes || [])
  const assets = computed(() => project.value?.assets || { videos: [], audios: [], images: [] })
  const entryNode = computed(() => project.value?.entry_node)
  // 全局按钮主题
  const buttonTheme = computed(() => project.value?.buttonTheme || { defaultPreset: 'default' })

  // 加载项目
  function loadProject(projectData) {
    project.value = projectData
    isDirty.value = false
  }

  // 设置文件路径
  function setFilePath(path) {
    filePath.value = path
    if (project.value) {
      project.value._filePath = path
    }
  }

  // 获取完整项目数据（用于保存）
  function getProjectData() {
    if (!project.value) return null

    // 深拷贝并清理 Vue/VueFlow 内部属性，确保可以通过 IPC 结构化克隆
    const cleanData = JSON.parse(JSON.stringify(project.value))

    // 清理节点数据，移除 VueFlow 内部属性
    if (cleanData.nodes) {
      cleanData.nodes = cleanData.nodes.map(node => {
        const cleanNode = {
          id: node.id,
          type: node.type,
          position: node.position,
          video_id: node.video_id,
          options: node.options?.map(opt => ({
            id: opt.id,
            text: opt.text,
            target_node: opt.target_node,
            position: opt.position,
            // 样式配置
            styleMode: opt.styleMode,
            stylePreset: opt.stylePreset,
            customStyle: opt.customStyle
          })),
          wait_loop: node.wait_loop
        }
        // 移除可能的 VueFlow 内部属性
        return cleanNode
      })
    }

    // 确保 buttonTheme 被保留
    if (!cleanData.buttonTheme) {
      cleanData.buttonTheme = { defaultPreset: 'default' }
    }

    return {
      ...cleanData,
      _filePath: filePath.value
    }
  }

  // 添加节点
  function addNode(node) {
    if (!project.value) return
    project.value.nodes.push(node)
    isDirty.value = true

    // 如果是第一个节点，设置为入口节点
    if (project.value.nodes.length === 1) {
      project.value.entry_node = node.id
    }
  }

  // 更新节点
  function updateNode(nodeId, updates) {
    if (!project.value) return
    const index = project.value.nodes.findIndex(n => n.id === nodeId)
    if (index !== -1) {
      project.value.nodes[index] = { ...project.value.nodes[index], ...updates }
      isDirty.value = true
    }
  }

  // 删除节点
  function deleteNode(nodeId) {
    if (!project.value) return
    project.value.nodes = project.value.nodes.filter(n => n.id !== nodeId)

    // 清理其他节点中指向该节点的选项
    project.value.nodes.forEach(node => {
      if (node.options) {
        node.options = node.options.filter(opt => opt.target_node !== nodeId)
      }
    })

    // 如果删除的是入口节点，重新设置
    if (project.value.entry_node === nodeId) {
      project.value.entry_node = project.value.nodes[0]?.id || null
    }

    isDirty.value = true
  }

  // 设置入口节点
  function setEntryNode(nodeId) {
    if (!project.value) return
    project.value.entry_node = nodeId
    isDirty.value = true
  }

  // 设置全局按钮主题
  function setButtonTheme(theme) {
    if (!project.value) return
    project.value.buttonTheme = theme
    isDirty.value = true
  }

  // 添加素材
  function addAsset(assetType, asset) {
    if (!project.value) return
    const assetList = project.value.assets[assetType]
    if (assetList) {
      assetList.push(asset)
      isDirty.value = true
    }
  }

  // 删除素材
  function deleteAsset(assetType, assetId) {
    if (!project.value) return
    const assetList = project.value.assets[assetType]
    if (assetList) {
      project.value.assets[assetType] = assetList.filter(a => a.id !== assetId)
      isDirty.value = true
    }
  }

  // 标记为已修改
  function markDirty() {
    isDirty.value = true
  }

  // 标记为已保存
  function markSaved() {
    isDirty.value = false
  }

  // 关闭项目
  function closeProject() {
    project.value = null
    filePath.value = null
    isDirty.value = false
  }

  return {
    project,
    filePath,
    isDirty,
    projectName,
    nodes,
    assets,
    entryNode,
    buttonTheme,
    loadProject,
    setFilePath,
    getProjectData,
    addNode,
    updateNode,
    deleteNode,
    setEntryNode,
    setButtonTheme,
    addAsset,
    deleteAsset,
    markDirty,
    markSaved,
    closeProject
  }
})