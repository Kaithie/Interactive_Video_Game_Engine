import { BUTTON_PRESETS } from '@/constants/buttonPresets'

/**
 * 计算按钮最终样式
 * @param {Object} globalTheme - 全局主题配置 { defaultPreset: 'neon' }
 * @param {Object} optionStyle - 单按钮样式配置 { styleMode, stylePreset, customStyle }
 * @returns {Object} 最终的 CSS 样式对象
 */
export function computeButtonStyle(globalTheme, optionStyle = {}) {
  // 默认全局预设
  const globalPreset = globalTheme?.defaultPreset || 'default'

  // 按钮样式模式
  const styleMode = optionStyle?.styleMode || 'inherit'

  let finalStyle = {}

  if (styleMode === 'inherit') {
    // 继承全局预设
    finalStyle = { ...BUTTON_PRESETS[globalPreset] }
  } else if (styleMode === 'preset') {
    // 使用指定预设
    const preset = optionStyle?.stylePreset || globalPreset
    finalStyle = { ...BUTTON_PRESETS[preset] }
  } else if (styleMode === 'custom') {
    // 使用自定义样式
    finalStyle = { ...optionStyle?.customStyle }
  }

  // 过滤掉无效属性，只保留 CSS 相关的
  const cssStyle = {}
  const cssProperties = [
    'backgroundColor', 'color', 'fontSize', 'fontWeight', 'padding',
    'borderRadius', 'borderWidth', 'borderColor', 'boxShadow',
    'opacity', 'backdropFilter'
  ]

  cssProperties.forEach(prop => {
    if (finalStyle[prop] !== undefined && finalStyle[prop] !== null) {
      cssStyle[prop] = finalStyle[prop]
    }
  })

  // 处理 border（CSS 不支持 borderWidth/borderColor 分开写，需要合并）
  if (cssStyle.borderWidth && cssStyle.borderColor) {
    cssStyle.border = `${cssStyle.borderWidth} solid ${cssStyle.borderColor}`
    delete cssStyle.borderWidth
    delete cssStyle.borderColor
  } else if (cssStyle.borderWidth && !cssStyle.borderColor) {
    // 有宽度无颜色，使用透明
    cssStyle.border = `${cssStyle.borderWidth} solid transparent`
    delete cssStyle.borderWidth
  }

  return cssStyle
}

/**
 * 为预览按钮添加基础样式（position、transform 等）
 * @param {Object} option - 选项数据
 * @param {Object} computedStyle - 计算后的按钮样式
 * @returns {Object} 完整的样式对象
 */
export function getPreviewButtonStyle(option, computedStyle) {
  const x = option.position?.x || 50
  const y = option.position?.y || 80

  return {
    position: 'absolute',
    left: x + '%',
    top: y + '%',
    transform: 'translate(-50%, -50%)',
    cursor: 'move',
    userSelect: 'none',
    minWidth: '80px',
    textAlign: 'center',
    transition: 'box-shadow 0.2s',
    ...computedStyle
  }
}