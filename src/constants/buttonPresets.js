/**
 * 选项按钮预设样式定义
 */

export const BUTTON_PRESETS = {
  // 默认蓝色填充按钮
  default: {
    name: '默认',
    backgroundColor: 'rgba(64, 158, 255, 0.85)',
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: 'normal',
    padding: '12px 24px',
    borderRadius: '8px',
    borderWidth: '0',
    borderColor: 'transparent',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
    opacity: 1
  },

  // 极简灰色按钮
  minimal: {
    name: '极简',
    backgroundColor: 'rgba(120, 120, 130, 0.6)',
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: 'normal',
    padding: '10px 20px',
    borderRadius: '4px',
    borderWidth: '0',
    borderColor: 'transparent',
    boxShadow: 'none',
    opacity: 1
  },

  // 白色边框透明按钮
  outline: {
    name: '边框',
    backgroundColor: 'transparent',
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: 'normal',
    padding: '12px 24px',
    borderRadius: '8px',
    borderWidth: '2px',
    borderColor: '#ffffff',
    boxShadow: 'none',
    opacity: 1
  },

  // 半透明毛玻璃效果
  glass: {
    name: '毛玻璃',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: 'normal',
    padding: '12px 24px',
    borderRadius: '12px',
    borderWidth: '1px',
    borderColor: 'rgba(255, 255, 255, 0.3)',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)',
    backdropFilter: 'blur(8px)',
    opacity: 1
  },

  // 发光霓虹效果
  neon: {
    name: '霓虹',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    color: '#00ffff',
    fontSize: '14px',
    fontWeight: 'bold',
    padding: '14px 28px',
    borderRadius: '8px',
    borderWidth: '2px',
    borderColor: '#00ffff',
    boxShadow: '0 0 10px #00ffff, 0 0 20px #00ffff, 0 0 40px #00ffff',
    opacity: 1
  }
}

/**
 * 预设选项列表（用于下拉选择）
 */
export const PRESET_OPTIONS = Object.entries(BUTTON_PRESETS).map(([key, value]) => ({
  value: key,
  label: value.name
}))

/**
 * 样式模式选项
 */
export const STYLE_MODE_OPTIONS = [
  { value: 'inherit', label: '继承全局' },
  { value: 'preset', label: '使用预设' },
  { value: 'custom', label: '自定义' }
]

/**
 * 可自定义的样式属性列表
 */
export const CUSTOM_STYLE_PROPERTIES = [
  { key: 'bgOpacity', label: '背景透明度', type: 'number', placeholder: '0-1，如: 0.85' },
  { key: 'textOpacity', label: '文字透明度', type: 'number', placeholder: '0-1，如: 1' },
  { key: 'backgroundImage', label: '背景图片', type: 'image' },
  { key: 'backgroundColor', label: '背景色', type: 'color' },
  { key: 'color', label: '文字颜色', type: 'color' },
  { key: 'fontSize', label: '字体大小', type: 'text', placeholder: '如: 14px' },
  { key: 'fontWeight', label: '字体粗细', type: 'select', options: ['normal', 'bold'] },
  { key: 'padding', label: '内边距', type: 'text', placeholder: '如: 12px 24px' },
  { key: 'borderRadius', label: '圆角', type: 'text', placeholder: '如: 8px' },
  { key: 'borderWidth', label: '边框宽度', type: 'text', placeholder: '如: 2px' },
  { key: 'borderColor', label: '边框颜色', type: 'color' },
  { key: 'boxShadow', label: '阴影', type: 'text', placeholder: '如: 0 2px 8px rgba(0,0,0,0.2)' }
]