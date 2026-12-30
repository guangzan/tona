import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vite-plus/test'

/**
 * 二维码图片不变形契约（回归：图片被拉成长方形变形）。
 *
 * 根因：`.custom-qrcode` 原写死 `width: 100%; height: 248px;`，
 * 当侧边栏可用宽度与 248px 不等比时，非正方形图片会被拉伸变形。
 *
 * 契约：图片宽度自适应容器，高度 `auto` 保持原始宽高比，不得再写死像素高度。
 */
const css = fs
  .readFileSync(
    path.resolve(__dirname, '../src/plugins/qrcode/index.css'),
    'utf8',
  )
  .replace(/\/\*[\s\S]*?\*\//g, '')

const ruleBody = (() => {
  const m = /\.custom-qrcode\s*\{([^}]*)\}/.exec(css)
  return m ? m[1] : ''
})()

describe('qrcode 插件：二维码图片保持原始宽高比不变形', () => {
  it('存在 .custom-qrcode 规则', () => {
    expect(ruleBody).not.toBe('')
  })

  it('宽度自适应容器（width: 100%）', () => {
    expect(ruleBody).toMatch(/width:\s*100%/)
  })

  it('高度为 auto，且不写死像素高度', () => {
    expect(ruleBody).toMatch(/height:\s*auto/)
    expect(ruleBody).not.toMatch(/height:\s*\d+(px|rem|em)/)
  })
})
