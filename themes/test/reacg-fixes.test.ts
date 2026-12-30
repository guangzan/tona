import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vite-plus/test'

/**
 * reacg 皮肤三个样式 bug 的回归契约：
 * 1. 顶部导航栏图标错位：#navList li .icon 只缩了 width 没缩 height，
 *    相对基础 .icon（54×54）会变成 27×54 的竖长形 → 必须同时 height:27px。
 * 2. 微信/微博分享按钮尺寸不一致：需与文字按钮同样 padding，图标用相对字号尺寸，
 *    不再强制 24px。
 * 3. 公告错位：#blog-news 的 grid 布局只有在个人信息卡注入（.has-profile）后才启用，
 *    否则仅有公告时会被 grid 挤压错位。
 */

const root = __dirname
function read(rel: string) {
  // root 为 themes/test，rel 以 themes/ 开头 → 上溯两级到仓库根
  return fs.readFileSync(path.resolve(root, '../..', rel), 'utf8')
}

/** 从匹配到的选择器起始处，按大括号配平取出规则体（不含外层花括号）。 */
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

describe('reacg #4 顶部导航栏图标（正方形）', () => {
  it('#navList li .icon 同时声明 width 与 height 为 27px', () => {
    const scss = read('themes/reacg/src/modules/icons/index.scss')
    const navList = blockAfter(scss, /#navList\s*\{/)
    expect(navList, '#navList 规则应存在').toBeTruthy()
    const iconBlock = blockAfter(navList!, /li\s+\.icon\s*\{/)
    expect(iconBlock, '#navList li .icon 规则应存在').toBeTruthy()
    expect(iconBlock!, '宽度应为 27px').toMatch(/width:\s*27px/)
    expect(
      iconBlock!,
      '高度也应为 27px（否则图标 27×54 被纵向拉伸错位）',
    ).toMatch(/height:\s*27px/)
  })
})

describe('reacg #3 微信/微博分享按钮尺寸', () => {
  it('分享按钮使用与文字按钮一致的 padding，图标改用相对字号尺寸', () => {
    const scss = read('themes/reacg/src/style/index.scss')
    const block = blockAfter(
      scss,
      /#green_channel_weibo,\s*\n\s*#green_channel_wechat\s*\{/,
    )
    expect(
      block,
      '#green_channel_weibo/#green_channel_wechat 规则应存在',
    ).toBeTruthy()
    expect(block!, '应与文字按钮一样 padding: 8px 12px').toMatch(
      /padding:\s*8px\s+12px/,
    )
    expect(
      block!,
      '图标不应再硬编码 24px（会与文字按钮高度不一致）',
    ).not.toMatch(/width:\s*24px/)
    expect(block!, '图标应使用相对字号尺寸').toMatch(/height:\s*1\.2em/)
  })
})

describe('reacg #1 公告错位（公告不与头像同排抢格）', () => {
  it('#blog-news 不再用 grid（避免无 grid-area 的公告 DOM 被自动塞进头像格）', () => {
    const scss = read('themes/reacg/src/modules/profile/index.scss').replace(
      /\/\/.*$/gm,
      '',
    )
    expect(scss).not.toMatch(/grid-template/)
    expect(scss).not.toMatch(/grid-area/)
    expect(scss).not.toMatch(/display:\s*grid/)
  })

  it('个人信息卡启用后公告容器与关注按钮独占整行', () => {
    const scss = read('themes/reacg/src/modules/profile/index.scss')
    const scoped = blockAfter(scss, /#blog-news\.has-profile\s*\{/)
    expect(scoped, '#blog-news.has-profile 规则应存在').toBeTruthy()
    expect(scoped!, '应使用 flex-wrap 布局').toMatch(/flex-wrap:\s*wrap/)
    expect(scoped!).toMatch(
      />\s*#sidebar_news_container\s*\{[^}]*flex:\s*0 0 100%/,
    )
  })

  it('profile/index.ts 在注入个人信息卡时给 #blog-news 加 has-profile', () => {
    const ts = read('themes/reacg/src/modules/profile/index.ts')
    expect(ts).toMatch(/\.addClass\('has-profile'\)/)
  })

  it('移动端 column 布局下头像重置 flex-basis，保证 140px/200px 高度生效', () => {
    const scss = read('themes/reacg/src/style/response.scss')
    const matches = scss.match(/\.custom-avatar\s*\{[^}]*\}/g) ?? []
    expect(matches.length).toBeGreaterThanOrEqual(2)
    for (const m of matches) {
      expect(m).toMatch(/flex:\s*0 0 auto/)
    }
  })
})
