import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vite-plus/test'

/**
 * reacg 公告卡片（#sidebar_news）垂直节奏回归契约。
 *
 * 背景（用户截图反馈）：公告正文（h1 内的文字 + 配图）与下方个人信息
 * （昵称/园龄/粉丝/关注）之间几乎没有间距，红框处贴在一起。根因：
 * reacg 的 reset 把 h1 margin 清零、body line-height 设为 1，
 * 图片又是 inline 元素，导致公告内容、个人信息各行之间都非常拥挤。
 *
 * 调整后的统一节奏：
 * - 区块之间 12px（头像→公告、公告→个人信息、个人信息→关注按钮、
 *   关注按钮→签名、签名→二维码）；
 * - 组内 8px（公告标题→配图、二维码→说明文案、说明文案→雷达图）；
 * - 个人信息四行用 line-height 撑开行距。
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

describe('reacg 公告卡片垂直间距', () => {
  it('公告正文：标题与配图留 8px，配图独占一行', () => {
    const scss = read('themes/reacg/src/style/index.scss')
    const content = blockAfter(scss, /#sidebar_news_content\s*\{/)
    expect(content, '#sidebar_news_content 规则应存在').toBeTruthy()
    expect(content!, '顶部与头像的间距应为 12px').toMatch(/margin-top:\s*12px/)
    const h1 = blockAfter(content!, /\bh1\s*\{/)
    expect(h1, 'h1 规则应存在').toBeTruthy()
    expect(h1!, 'reset 把 body line-height 设为 1，这里需恢复行高').toMatch(
      /line-height:\s*1\.5/,
    )
    const img = blockAfter(h1!, /\bimg\s*\{/)
    expect(img, 'h1 内配图规则应存在').toBeTruthy()
    expect(img!, '配图需独占一行（去掉 inline 基线间隙）').toMatch(
      /display:\s*block/,
    )
    expect(img!, '配图与标题之间留 8px').toMatch(/margin-top:\s*8px/)
  })

  it('个人信息与关注按钮：上方留 12px，四行信息用行高撑开', () => {
    const scss = read('themes/reacg/src/modules/profile/index.scss')
    const info = blockAfter(scss, /\.custom-info\s*\{/)
    expect(info, '.custom-info 规则应存在').toBeTruthy()
    expect(info!, '与公告正文的间距应为 12px').toMatch(/margin-top:\s*12px/)
    expect(info!, 'reset 把 body line-height 设为 1，信息行需恢复行高').toMatch(
      /line-height:\s*1\.7/,
    )
    const profile = blockAfter(scss, /#profile_block\s*\{/)
    expect(profile, '#profile_block 规则应存在').toBeTruthy()
    expect(profile!, '关注按钮与个人信息的间距应为 12px').toMatch(
      /margin-top:\s*12px/,
    )
  })

  it('签名 / 二维码说明 / 雷达图的间距与 12px 节奏一致', () => {
    const css = read('themes/reacg/src/style/plugins.css')
    const signature = blockAfter(css, /#sidebar_news\s+\.custom-signature\s*\{/)
    expect(signature, '#sidebar_news .custom-signature 规则应存在').toBeTruthy()
    expect(signature!, '签名顶部不叠加（#blog-news 底部已有 12px）').toMatch(
      /padding-top:\s*0/,
    )
    expect(signature!, '签名底部留 12px（紧接二维码）').toMatch(
      /padding-bottom:\s*12px/,
    )
    const desc = blockAfter(css, /#sidebar_news\s+\.custom-qrcode-desc\s*\{/)
    expect(desc, '#sidebar_news .custom-qrcode-desc 规则应存在').toBeTruthy()
    expect(desc!, '二维码说明上方 8px、下方 4px').toMatch(
      /padding:\s*8px\s+14px\s+4px/,
    )
    const chart = blockAfter(css, /#sidebar_news\s+#chart\s*\{/)
    expect(chart, '#sidebar_news #chart 规则应存在').toBeTruthy()
    expect(chart!, '雷达图顶部留 8px（与说明文案底部 4px 合计 12px）').toMatch(
      /padding-top:\s*8px/,
    )
  })
})
