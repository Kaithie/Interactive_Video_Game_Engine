<template>
  <div class="option-panel">
    <!-- 全局按钮主题配置 -->
    <div class="panel-section" v-if="node.type === 'video'">
      <h4>全局按钮主题</h4>
      <el-form label-width="80px" size="small">
        <el-form-item label="默认预设">
          <el-select
            v-model="buttonTheme.defaultPreset"
            placeholder="选择预设样式"
            @change="onThemeChange"
          >
            <el-option
              v-for="preset in PRESET_OPTIONS"
              :key="preset.value"
              :label="preset.label"
              :value="preset.value"
            >
              <div class="preset-option">
                <span class="preset-preview" :style="getPresetPreviewStyle(preset.value)"></span>
                <span>{{ preset.label }}</span>
              </div>
            </el-option>
          </el-select>
        </el-form-item>
      </el-form>
    </div>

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

            <!-- 样式配置 -->
            <el-form-item label="样式">
              <el-radio-group
                :model-value="opt.styleMode"
                size="small"
                @update:model-value="(val) => onStyleModeChange(opt, val)"
              >
                <el-radio-button value="inherit">继承</el-radio-button>
                <el-radio-button value="preset">预设</el-radio-button>
                <el-radio-button value="custom">自定义</el-radio-button>
              </el-radio-group>
            </el-form-item>

            <!-- 预设选择（当 styleMode = preset 时） -->
            <el-form-item label="选择预设" v-if="opt.styleMode === 'preset'">
              <el-select
                v-model="opt.stylePreset"
                placeholder="选择预设样式"
                @change="markDirty"
              >
                <el-option
                  v-for="preset in PRESET_OPTIONS"
                  :key="preset.value"
                  :label="preset.label"
                  :value="preset.value"
                >
                  <div class="preset-option">
                    <span class="preset-preview" :style="getPresetPreviewStyle(preset.value)"></span>
                    <span>{{ preset.label }}</span>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>

            <!-- 自定义样式编辑（当 styleMode = custom 时） -->
            <div class="custom-style-section" v-if="opt.styleMode === 'custom'">
              <el-form-item label="背景透明">
                <el-slider
                  v-model="opt.customStyle.bgOpacity"
                  :min="0"
                  :max="1"
                  :step="0.05"
                  show-input
                  :show-input-controls="false"
                  input-size="small"
                  style="width: 100%"
                  @change="markDirty"
                />
              </el-form-item>
              <el-form-item label="文字透明">
                <el-slider
                  v-model="opt.customStyle.textOpacity"
                  :min="0"
                  :max="1"
                  :step="0.05"
                  show-input
                  :show-input-controls="false"
                  input-size="small"
                  style="width: 100%"
                  @change="markDirty"
                />
              </el-form-item>
              <el-form-item label="背景图片">
                <div class="bg-image-upload">
                  <el-button
                    size="small"
                    @click="uploadButtonBgImage(opt)"
                  >
                    <el-icon><Upload /></el-icon>
                    上传图片
                  </el-button>
                  <el-button
                    v-if="opt.customStyle.backgroundImage"
                    size="small"
                    type="danger"
                    @click="clearButtonBgImage(opt)"
                  >
                    清除
                  </el-button>
                  <div
                    v-if="opt.customStyle.backgroundImage"
                    class="bg-image-preview"
                    :style="{ backgroundImage: opt.customStyle.backgroundImage }"
                  />
                </div>
              </el-form-item>
              <el-form-item label="背景色">
                <el-color-picker
                  v-model="opt.customStyle.backgroundColor"
                  @change="markDirty"
                />
              </el-form-item>
              <el-form-item label="文字色">
                <el-color-picker
                  v-model="opt.customStyle.color"
                  @change="markDirty"
                />
              </el-form-item>
              <el-form-item label="字号">
                <el-input
                  v-model="opt.customStyle.fontSize"
                  placeholder="如: 14px"
                  size="small"
                  @change="markDirty"
                />
              </el-form-item>
              <el-form-item label="圆角">
                <el-input
                  v-model="opt.customStyle.borderRadius"
                  placeholder="如: 8px"
                  size="small"
                  @change="markDirty"
                />
              </el-form-item>
              <el-form-item label="边框色">
                <el-color-picker
                  v-model="opt.customStyle.borderColor"
                  @change="markDirty"
                />
              </el-form-item>
              <el-form-item label="边框宽">
                <el-input
                  v-model="opt.customStyle.borderWidth"
                  placeholder="如: 2px"
                  size="small"
                  @change="markDirty"
                />
              </el-form-item>
              <el-form-item label="阴影">
                <el-input
                  v-model="opt.customStyle.boxShadow"
                  placeholder="如: 0 2px 8px rgba(0,0,0,0.2)"
                  size="small"
                  @change="markDirty"
                />
              </el-form-item>
            </div>
          </el-form>
        </div>

        <!-- 按钮位置编辑器 -->
        <div class="position-editor-wrapper" v-if="node.video_id && node.options?.length">
          <OptionPositionEditor
            :options="node.options"
            :video-id="node.video_id"
            @update:options="updateOptions"
          />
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
import { Plus, Delete, VideoPlay, Upload } from '@element-plus/icons-vue'
import { useProjectStore } from '@/stores/project'
import { PRESET_OPTIONS, BUTTON_PRESETS } from '@/constants/buttonPresets'
import OptionPositionEditor from './OptionPositionEditor.vue'

const props = defineProps({
  node: Object
})

const projectStore = useProjectStore()

const videos = computed(() => projectStore.assets.videos || [])

// 全局按钮主题
const buttonTheme = computed(() => projectStore.buttonTheme || { defaultPreset: 'default' })

// 可作为目标的节点列表
const targetNodes = computed(() => {
  return projectStore.nodes.filter(n => n.id !== props.node.id)
})

// 是否是入口节点
const isEntryNode = computed(() => {
  return projectStore.entryNode === props.node.id
})

// 获取预设预览样式（用于下拉选项中的小预览）
function getPresetPreviewStyle(presetKey) {
  const preset = BUTTON_PRESETS[presetKey]
  if (!preset) return {}
  return {
    backgroundColor: preset.backgroundColor,
    border: preset.borderWidth && preset.borderColor
      ? `${preset.borderWidth} solid ${preset.borderColor}`
      : 'none',
    borderRadius: '4px',
    width: '20px',
    height: '12px',
    display: 'inline-block',
    marginRight: '8px'
  }
}

// 全局主题变更
function onThemeChange() {
  projectStore.setButtonTheme(buttonTheme.value)
}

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
    target_node: null,
    position: { x: 50, y: 80 },
    // 样式配置：默认继承全局
    styleMode: 'inherit',
    stylePreset: null,
    customStyle: {
      bgOpacity: null,
      textOpacity: null,
      backgroundImage: null,
      backgroundColor: null,
      color: null,
      fontSize: null,
      borderRadius: null,
      borderWidth: null,
      borderColor: null,
      boxShadow: null
    }
  })
  markDirty()
}

// 删除选项
function deleteOption(optionId) {
  props.node.options = props.node.options.filter(o => o.id !== optionId)
  markDirty()
}

// 样式模式切换处理
function onStyleModeChange(opt, mode) {
  // 先初始化 customStyle（如果切换到 custom）
  if (mode === 'custom' && !opt.customStyle) {
    opt.customStyle = {
      bgOpacity: 1,
      textOpacity: 1,
      backgroundImage: null,
      backgroundColor: '#409eff',
      color: '#ffffff',
      fontSize: '14px',
      borderRadius: '8px',
      borderWidth: null,
      borderColor: null,
      boxShadow: null
    }
  }
  // 然后设置 styleMode
  opt.styleMode = mode
  markDirty()
}

// 更新选项（位置编辑器回调）
function updateOptions(newOptions) {
  props.node.options = newOptions
}

// 设置为入口节点
function setAsEntryNode() {
  projectStore.setEntryNode(props.node.id)
}

// 标记为已修改
function markDirty() {
  projectStore.markDirty()
}

// 上传按钮背景图片
async function uploadButtonBgImage(opt) {
  try {
    const result = await window.electronAPI?.selectImageFile()
    if (result?.success && result.path) {
      // 将图片转为 base64 或使用 local:// 协议
      const imageData = await window.electronAPI?.readImageAsBase64(result.path)
      if (imageData?.success && imageData.base64) {
        opt.customStyle.backgroundImage = `url(${imageData.base64})`
        markDirty()
      }
    }
  } catch (err) {
    console.error('上传按钮背景图片失败:', err)
  }
}

// 清除按钮背景图片
function clearButtonBgImage(opt) {
  opt.customStyle.backgroundImage = null
  markDirty()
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

.position-editor-wrapper {
  margin-top: 12px;
  padding: 12px;
  background: var(--bg-secondary);
  border-radius: 6px;
}

/* 预设选项预览样式 */
.preset-option {
  display: flex;
  align-items: center;
}

.preset-preview {
  width: 20px;
  height: 12px;
  border-radius: 4px;
  margin-right: 8px;
  display: inline-block;
}

/* 自定义样式区块 */
.custom-style-section {
  border-left: 2px solid var(--el-color-primary);
  padding-left: 8px;
  margin-left: 4px;
}

/* 背景图片上传 */
.bg-image-upload {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bg-image-upload > div:first-child {
  display: flex;
  gap: 8px;
}

.bg-image-preview {
  width: 100px;
  height: 60px;
  border-radius: 4px;
  background-size: cover;
  background-position: center;
  border: 1px solid #ddd;
}
</style>