<template>
  <div class="option-panel">
    <!-- 节点基本信息 -->
    <div class="panel-section">
      <h4>节点信息</h4>
      <el-form label-width="80px" size="small">
        <el-form-item label="节点ID">
          <el-input :value="node.id" disabled />
        </el-form-item>
        <el-form-item label="节点类型">
          <el-tag>{{ node.type }}</el-tag>
        </el-form-item>
      </el-form>
    </div>

    <!-- 视频节点配置 -->
    <div class="panel-section" v-if="node.type === 'video'">
      <h4>视频配置</h4>
      <el-form label-width="80px" size="small">
        <el-form-item label="选择视频">
          <el-select
            v-model="node.video_id"
            placeholder="选择视频素材"
            @change="onVideoChange"
          >
            <el-option
              v-for="video in videos"
              :key="video.id"
              :label="video.name"
              :value="video.id"
            >
              <span>{{ video.name }}</span>
              <span style="color: #909399; font-size: 12px; margin-left: 8px;">
                {{ formatDuration(video.duration) }}
              </span>
            </el-option>
          </el-select>
        </el-form-item>
      </el-form>
    </div>

    <!-- 等待循环配置 -->
    <div class="panel-section" v-if="node.type === 'video'">
      <h4>等待循环</h4>
      <el-form label-width="80px" size="small">
        <el-form-item label="启用循环">
          <el-switch v-model="node.wait_loop.enabled" @change="markDirty" />
        </el-form-item>

        <template v-if="node.wait_loop.enabled">
          <el-form-item label="循环视频">
            <el-select
              v-model="node.wait_loop.video_id"
              placeholder="选择循环视频"
              @change="markDirty"
            >
              <el-option
                v-for="video in videos"
                :key="video.id"
                :label="video.name"
                :value="video.id"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="开始时间">
            <el-input-number
              v-model="node.wait_loop.start_time"
              :min="0"
              :max="getVideoDuration(node.wait_loop.video_id)"
              :precision="1"
              size="small"
              @change="markDirty"
            />
          </el-form-item>

          <el-form-item label="结束时间">
            <el-input-number
              v-model="node.wait_loop.end_time"
              :min="node.wait_loop.start_time"
              :max="getVideoDuration(node.wait_loop.video_id)"
              :precision="1"
              size="small"
              @change="markDirty"
            />
          </el-form-item>
        </template>
      </el-form>
    </div>

    <!-- 选项配置（仅视频节点） -->
    <div class="panel-section" v-if="node.type === 'video'">
      <h4>
        选项配置
        <el-button text size="small" @click="addOption">
          <el-icon><Plus /></el-icon>
          添加
        </el-button>
      </h4>

      <div class="options-list">
        <div class="option-item" v-for="(opt, index) in node.options" :key="opt.id">
          <div class="option-header">
            <span class="option-index">选项 {{ index + 1 }}</span>
            <el-button text size="small" @click="deleteOption(opt.id)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>

          <el-form label-width="60px" size="small">
            <el-form-item label="文字">
              <el-input
                v-model="opt.text"
                placeholder="选项显示文字"
                @change="markDirty"
              />
            </el-form-item>

            <el-form-item label="跳转到">
              <el-select
                v-model="opt.target_node"
                placeholder="选择目标节点"
                clearable
                @change="markDirty"
              >
                <el-option
                  v-for="targetNode in targetNodes"
                  :key="targetNode.id"
                  :label="getNodeLabel(targetNode)"
                  :value="targetNode.id"
                />
              </el-select>
            </el-form-item>
          </el-form>
        </div>

        <div class="empty-tip" v-if="!node.options?.length">
          暂无选项，点击上方添加按钮创建
        </div>
      </div>
    </div>

    <!-- 设置为入口节点 -->
    <div class="panel-section">
      <el-button
        :type="isEntryNode ? 'success' : 'default'"
        :disabled="isEntryNode"
        @click="setAsEntryNode"
      >
        <el-icon><VideoPlay /></el-icon>
        {{ isEntryNode ? '已是入口节点' : '设为入口节点' }}
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Plus, Delete, VideoPlay } from '@element-plus/icons-vue'
import { useProjectStore } from '@/stores/project'

const props = defineProps({
  node: Object
})

const projectStore = useProjectStore()

const videos = computed(() => projectStore.assets.videos || [])

// 可作为目标的节点列表
const targetNodes = computed(() => {
  return projectStore.nodes.filter(n => n.id !== props.node.id)
})

// 是否是入口节点
const isEntryNode = computed(() => {
  return projectStore.entryNode === props.node.id
})

// 获取视频时长
function getVideoDuration(videoId) {
  const video = videos.value.find(v => v.id === videoId)
  return video?.duration || 100
}

// 格式化时长
function formatDuration(seconds) {
  if (!seconds) return '--'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

// 获取节点标签
function getNodeLabel(node) {
  if (node.type === 'start') return '开始节点'
  if (node.type === 'end') return '结束节点'
  const video = videos.value.find(v => v.id === node.video_id)
  return video?.name || '视频节点'
}

// 视频变更
function onVideoChange() {
  markDirty()
}

// 添加选项
function addOption() {
  if (!props.node.options) {
    props.node.options = []
  }
  props.node.options.push({
    id: `opt_${Date.now()}`,
    text: '新选项',
    target_node: null
  })
  markDirty()
}

// 删除选项
function deleteOption(optionId) {
  props.node.options = props.node.options.filter(o => o.id !== optionId)
  markDirty()
}

// 设置为入口节点
function setAsEntryNode() {
  projectStore.setEntryNode(props.node.id)
}

// 标记为已修改
function markDirty() {
  projectStore.markDirty()
}
</script>

<style scoped>
.option-panel {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.panel-section {
  margin-bottom: 16px;
}

.panel-section h4 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 12px;
  color: #e0e0e0;
}

.options-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.option-item {
  background: var(--bg-color);
  border-radius: 6px;
  padding: 12px;
}

.option-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.option-index {
  font-size: 12px;
  color: #909399;
}

.empty-tip {
  text-align: center;
  color: #909399;
  font-size: 13px;
  padding: 16px;
}
</style>