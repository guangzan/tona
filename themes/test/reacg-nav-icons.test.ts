import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vite-plus/test'

/**
 * reacg 顶部导航栏「深浅色切换 / GitHub / 码云」图标错位与顺序契约。
 *
 * 背景（用户截图反馈）：
 * 这三项原先被 append/prepend 到外层 div#navigator 下，而不是 ul#navList 的 li，
 * 因此不享有 #navList li a 的 flex 居中与内边距（图标和文字基线错位、竖长形），
 * 且 mode-change 排在 GitHub/码云之前，而非最后。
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

vi.mock('../reacg/src/common/utils/helpers', () => ({
  randomProperty: (o: Record<string, unknown>) => Object.keys(o)[0],
  loadScript: (_url: string, cb: () => void) => {
    ;(globalThis as Record<string, unknown>).__iconBuild = cb
  },
  poll: (_cond: unknown, _cb: unknown) => {},
}))

describe('reacg 导航右侧图标尺寸（统一 27×27）', () => {
  const scss = read('themes/reacg/src/modules/icons/index.scss')

  it('#navList 下 custom-github 图标宽高均为 27px（不再 54px 拉宽）', () => {
    const gh = blockAfter(
      scss,
      /#navList\s*\{[\s\S]*?\.custom-github\s+\.icon\s*\{/,
    )
    expect(gh, '应存在 #navList 下 custom-github 图标规则').toBeTruthy()
    expect(gh!).toMatch(/width:\s*27px/)
    expect(gh!).toMatch(/height:\s*27px/)
    expect(gh!, '不应再硬编码 54px 宽度').not.toMatch(/width:\s*54px/)
  })

  it('模式切换按钮图标宽高均为 27px（不再 40px）', () => {
    const mode = blockAfter(scss, /\.mode-change\s+\.icon\s*\{/)
    expect(mode).toBeTruthy()
    expect(mode!).toMatch(/width:\s*27px/)
    expect(mode!).toMatch(/height:\s*27px/)
  })
})

describe('reacg 深浅色切换按钮在导航栏内靠右展示', () => {
  const scss = read('themes/reacg/src/style/index.scss')

  it('#navigator 使用 flex 横向布局', () => {
    const headerBlock = blockAfter(scss, /#header\s*\{/)
    expect(headerBlock).toBeTruthy()
    const nav = blockAfter(headerBlock!, /#navigator\s*\{/)
    expect(nav).toBeTruthy()
    expect(nav!).toMatch(/display:\s*flex|@include\s+center\(/)
  })

  it('.mode-change 保持 margin-left: auto 且 flex 居中（推至导航栏最右）', () => {
    const headerBlock = blockAfter(scss, /#header\s*\{/)
    const mode = blockAfter(headerBlock!, /\.mode-change\s*\{/)
    expect(mode).toBeTruthy()
    expect(mode!).toMatch(/margin-left:\s*auto/)
    expect(mode!).toMatch(/list-style:\s*none/)
    expect(mode!).toMatch(/align-items:\s*center/)
  })
})

describe('reacg 导航右侧图标插入位置与顺序', () => {
  it('github、gitee append 到 #navList 内部，mode-change append 到 #navigator 末尾靠右', async () => {
    vi.resetModules()

    const appendedTo: string[] = []
    const order: string[] = []
    const present: Record<string, string[]> = {
      '#navList': ['<ul id="navList">'],
      '#navigator': ['<div id="navigator">'],
      '#blog-sidecolumn': ['x'],
      '.mode-change': [],
      '.custom-gitee': [],
    }
    const makeWrapper = (sel: string): Record<string, unknown> => {
      const w: Record<string, unknown> = {
        length: (present[sel] ?? []).length,
        append: (html: string) => {
          appendedTo.push(sel)
          if (html.includes('mode-change')) order.push('mode-change')
          else if (html.includes('custom-gitee')) order.push('gitee')
          else if (html.includes('custom-github')) order.push('github')
          return w
        },
        prepend: () => w,
        after: () => w,
        before: () => w,
        attr: () => undefined,
        toggleClass: () => w,
        hasClass: () => false,
        on: () => w,
        find: () => w,
        replaceAll: () => w,
        each: () => w,
      }
      return w
    }
    ;(globalThis as Record<string, unknown>).$ = (sel: string) =>
      makeWrapper(String(sel))
    // 直接写 window.opts（tona-options 的 defineOptions 在调用时读取），
    // 不依赖 vi.mock 拦截 workspace 包（新版 vite 会把包外部化）。
    ;(window as unknown as Record<string, unknown>).opts = {
      github: { enable: true, color: '#DD2C00', url: 'https://github.com/x' },
      gitee: { enable: true, color: '#DD2C00', url: 'https://gitee.com/x' },
    }

    try {
      const mod = await import('../reacg/src/modules/icons/index')
      mod.install()
      const build = (globalThis as Record<string, unknown>)
        .__iconBuild as () => void
      build()

      expect(
        order,
        '插入顺序应为 GitHub → 码云 → 深浅色切换（mode-change 最后）',
      ).toEqual(['github', 'gitee', 'mode-change'])
      expect(appendedTo.filter((s) => s === '#navList')).toHaveLength(2)
      expect(appendedTo.filter((s) => s === '#navigator')).toHaveLength(1)
    } finally {
      delete (globalThis as Record<string, unknown>).$
      delete (globalThis as Record<string, unknown>).__iconBuild
      delete (window as unknown as Record<string, unknown>).opts
    }
  })
})
