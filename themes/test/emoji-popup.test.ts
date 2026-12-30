import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vite-plus/test'

/**
 * 评论表情弹窗（emoji 插件）显示回归契约。
 *
 * 背景（用户截图反馈）：
 * 1. 弹窗背景透明，底下的评论框文字/「提交评论」按钮透出来：
 *    reacg / view 主题的 plugins.css 里 `--emoji-bg: var(--emoji-bg)` 自引用，
 *    在浅色 `:root` 下形成 CSS 变量循环 → 计算值无效 → background-color 失效。
 *    （variables.scss 本身已定义 `--emoji-bg: var(--color-basic-50)` 并按主题切换暗色。）
 * 2. 颜文字（如 `ヾ(≧∇≦*)ゝ`、`（╯‵□′)╯︵┴─┴`）在 6 列等宽 grid 里被挤进 ~40px 格子，
 *    再加上 reset 的 body line-height:1，文字换行后与相邻项重叠成一团。
 *    表情列表改为 flex-wrap：每项按内容宽度排布且不换行，行高正常。
 */

const root = path.resolve(__dirname, '../..')

function read(rel: string) {
  return fs.readFileSync(path.join(root, rel), 'utf8')
}

function blockAfter(src: string, re: RegExp): string | null {
  const m = re.exec(src)
  if (!m) return null
  const open = src.indexOf('{', m.index)
  if (open < 0) return null
  let depth = 0
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++
    else if (src[i] === '}') {
      depth--
      if (depth === 0) return src.slice(open + 1, i)
    }
  }
  return null
}

describe('emoji 弹窗背景', () => {
  it('reacg / view 的 --emoji-bg 不再自引用，浅色下指向 --color-basic-50', () => {
    for (const theme of ['reacg', 'view']) {
      const css = read(`themes/${theme}/src/style/plugins.css`)
      const rootBlock = blockAfter(css, /:root\s*\{/)
      expect(rootBlock, `${theme}: :root 覆盖块应存在`).toBeTruthy()
      const m = rootBlock!.match(/--emoji-bg:\s*([^;]+);/)
      expect(m, `${theme}: 应声明 --emoji-bg`).toBeTruthy()
      expect(
        m![1].trim(),
        `${theme}: --emoji-bg 自引用会导致变量循环、背景透明`,
      ).not.toBe('var(--emoji-bg)')
      expect(m![1].trim(), `${theme}: 应指向 --color-basic-50`).toBe(
        'var(--color-basic-50)',
      )
    }
  })

  it('reacg / view 的 variables.scss 仍按明暗模式提供 --emoji-bg', () => {
    for (const theme of ['reacg', 'view']) {
      const scss = read(`themes/${theme}/src/style/variables.scss`)
      expect(scss, `${theme}: 浅色应定义 --emoji-bg`).toMatch(
        /:root\s*\{[\s\S]*?--emoji-bg:\s*var\(--color-basic-50\)/,
      )
      expect(scss, `${theme}: 暗色应定义 --emoji-bg`).toMatch(
        /:root\[theme='dark'\]\s*\{[\s\S]*?--emoji-bg:\s*var\(--color-basic-200\)/,
      )
    }
  })
})

describe('emoji 弹窗颜文字布局', () => {
  it('.emoji-list 使用 flex-wrap 而不是固定 6 列 grid', () => {
    const css = read('packages/plugins/src/plugins/emoji/index.css')
    const list = blockAfter(css, /\.emoji-list\s*\{/)
    expect(list, '.emoji-list 规则应存在').toBeTruthy()
    expect(list!, '宽窄不一的表情项需按内容自适应换行').toMatch(
      /display:\s*flex/,
    )
    expect(list!).toMatch(/flex-wrap:\s*wrap/)
    expect(list!, '不再使用等宽 6 列 grid').not.toMatch(/display:\s*grid/)
    expect(list!, 'reset 的 line-height:1 会让颜文字上下重叠').toMatch(
      /line-height:\s*1\.5/,
    )
  })

  it('.emoji-item 按内容宽度排布且不换行，颜文字不再挤成一团', () => {
    const css = read('packages/plugins/src/plugins/emoji/index.css')
    const item = blockAfter(css, /\.emoji-list\s+\.emoji-item\s*\{/)
    expect(item, '.emoji-list .emoji-item 规则应存在').toBeTruthy()
    expect(item!, '不拉伸、不压缩，宽度跟随颜文字内容').toMatch(
      /flex:\s*0 0 auto/,
    )
    expect(item!, '颜文字保持单行不折行').toMatch(/white-space:\s*nowrap/)
  })
})
