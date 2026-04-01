import { BUTTON_PRESETS } from '@/constants/buttonPresets'

/**
 * 将 hex 颜色转换为 rgba 格式
 * @param {string} hex - hex 颜色值，如 #409eff 或 #fff
 * @param {number} alpha - 透明度 0-1
 * @returns {string} rgba 格式颜色
 */
function hexToRgba(hex, alpha) {
  if (!hex) return null

  // 如果已经是 rgba 格式，直接调整透明度
  if (hex.startsWith('rgba')) {
    const match = hex.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/)
    if (match) {
      return `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${alpha})`
    }
    return hex
  }

  // 如果是 rgb 格式，转为 rgba
  if (hex.startsWith('rgb')) {
    const match = hex.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
    if (match) {
      return `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${alpha})`
    }
    return hex
  }

  // 处理 hex 格式
  let r, g, b

  // 3位简写格式 #fff
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16)
    g = parseInt(hex[2] + hex[2], 16)
    b = parseInt(hex[3] + hex[3], 16)
  }
  // 6位格式 #409eff
  else if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16)
    g = parseInt(hex.slice(3, 5), 16)
    b = parseInt(hex.slice(5, 7), 16)
  }
  // 8位格式带透明度 #409eff80
  else if (hex.length === 9) {
    r = parseInt(hex.slice(1, 3), 16)
    g = parseInt(hex.slice(3, 5), 16)
    b = parseInt(hex.slice(5, 7), 16)
    // 忽略原有的透明度，使用传入的 alpha
  }
  else {
    return hex
  }

  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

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
    'opacity', 'backdropFilter', 'backgroundImage', 'backgroundSize'
  ]

  cssProperties.forEach(prop => {
    if (finalStyle[prop] !== undefined && finalStyle[prop] !== null) {
      cssStyle[prop] = finalStyle[prop]
    }
  })

  // 处理背景图片（添加 backgroundSize 和 backgroundPosition）
  if (cssStyle.backgroundImage) {
    cssStyle.backgroundSize = 'cover'
    cssStyle.backgroundPosition = 'center'
    cssStyle.backgroundRepeat = 'no-repeat'
  }

  // 处理背景透明度（custom 模式下）
  if (styleMode === 'custom') {
    const bgOpacity = finalStyle.bgOpacity
    const textOpacity = finalStyle.textOpacity

    // 背景透明度：转换背景色
    if (bgOpacity !== undefined && bgOpacity !== null && cssStyle.backgroundColor) {
      cssStyle.backgroundColor = hexToRgba(cssStyle.backgroundColor, bgOpacity)
    }

    // 文字透明度：转换文字颜色
    if (textOpacity !== undefined && textOpacity !== null && cssStyle.color) {
      cssStyle.color = hexToRgba(cssStyle.color, textOpacity)
    }
  }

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