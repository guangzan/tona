# reacg-bugfixes — 对齐记录

来源：用户反馈 <https://www.cnblogs.com/zshsboke/p/23513207> 四处显示异常，确认该博客通过 `awescnb` loader 加载 Tona **reacg** 皮肤（`opts.theme.name = 'reacg'`）。

## 结论与修复

| #   | 现象                   | 根因                                                                                                                                                                                                                                                                          | 修复                                                                                                                                                                                                                                                           |
| --- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 公告错位               | `#blog-news` 原为 grid（`grid-template-areas: 'avatar info' 'follow follow'`）。公告 DOM（`#sidebar_news_container`）没有 `grid-area`，被自动塞进剩余格子，与头像/信息卡横向错位                                                                                              | 改用 `flex-wrap`：头像与信息并排，关注按钮与公告容器独占整行；仅在 `profile` 注入个人信息卡后加 `has-profile` 启用。`response.scss` 移动端 column 布局下重置 `.custom-avatar` 的 `flex` 为 `0 0 auto`，避免 `flex-basis` 覆盖高度                              |
| 2   | 代码行号重复           | 页面 `window.enableCodeLineNumber = true`（博客园原生 highlightjs-line-numbers）与皮肤 `lineNumbers.enable = true` 同时渲染两套行号；`codeLinenumbers` 插件不感知原生开关                                                                                                     | `packages/plugins/src/plugins/codeLinenumbers/index.ts` 增加 `if (window.enableCodeLineNumber) return` 守卫（并在 `global.d.ts` 声明该字段）                                                                                                                   |
| 3   | 微信分享按钮尺寸不一致 | `#green_channel_wechat`/`#green_channel_weibo` 图标硬编码 24px、无 padding，而文字按钮为 `padding: 8px 12px`                                                                                                                                                                  | 分享按钮统一 `display: inline-flex; align-items: center; padding: 8px 12px !important`，图标改为 `1.2em`                                                                                                                                                       |
| 4   | 顶部导航栏图标错位     | 基础 `.icon` 为 54×54，`#navList li .icon` 只改 `width: 27px` 未改 height → 27×54 纵向拉伸；且 mode-change/GitHub/码云原先被插到外层 `div#navigator` 而非 `ul#navList` 内，不享有 `li a` 的 flex 居中，`#navList .custom-github .icon { width: 54px }` 还把 GitHub 拉成 54×27 | `#navList li .icon` 补 `height: 27px`；GitHub、码云按顺序 `append` 到 `#navList` 末尾（图标 27×27）；深浅色切换按钮（`.mode-change`）放在 `#navigator` 末尾、`margin-left: auto` **在导航栏内靠右展示**，并单独补齐 flex 居中、`padding: 0 16px` 与 27×27 图标 |

## 验证

- 新增回归测试（均通过）：
  - `packages/plugins/test/code-linenumbers-native-guard.test.ts`（2 tests）
  - `themes/test/reacg-fixes.test.ts`（6 tests，覆盖 SCSS 与 TS 契约）
- `pnpm -C themes/reacg build` ✅，`pnpm -C packages/plugins build` ✅，产物中已核对新规则。
- `pnpm test` 全量 303/304 通过；唯一失败 `packages/tona-vite/test/cold-start.test.ts`（`expected 403 to be 200`）为既有本机网络/hosts 环境问题，与本次改动无关。
- 说明：本机无可用 Chromium/Playwright，未做浏览器截图级复验；CSS 布局已做静态与产物核对。

| 5（追加） | 侧边栏二维码图片拉伸变形（218.73×248） | `qrcode` 插件 CSS `.custom-qrcode { width: 100%; height: 248px }` 写死像素高度，非正方形图/不同侧栏宽度下被拉伸 | `packages/plugins/src/plugins/qrcode/index.css` 改为 `display: block; width: 100%; height: auto`，按原图宽高比自适应；新增 `qrcode-aspect.test.ts` 回归测试 |

## 构建警告修复（追加）

`pnpm build:theme reacg` 有 6 条 postcss `is empty` 警告：`background`/`clickEffects`/`codeTrafficLight`/`colorMode`/`live2d`/`webTag` 的插件 CSS 为空文件（这些插件没有静态样式），但 reacg/geek 的 `plugins.css` 仍在 `@import` 它们。由于契约测试要求每个插件 `src/plugins/*/index.css` 存在且 dist 一一对应，不能删文件；改为从 `themes/reacg/src/style/plugins.css`（去掉 6 条）和 `themes/geek/src/style/plugins.css`（去掉 2 条）移除这些无效 `@import`，同步更新 `themes/test/plugins-css.test.ts` 的期望引入数（reacg 26→20、geek 13→11），并新增`不 @import 空的插件 CSS`断言。两个主题构建均零警告。

## 公告卡片垂直间距优化（追加）

用户截图反馈公告正文（`#sidebar_news_content` 里的欢迎语 + 配图）与个人信息（昵称/园龄/粉丝/关注）贴在一起。根因：reacg 的 `reset.scss` 将 `h1` margin 清零、`body` `line-height` 设为 `1`，且配图是 inline 元素（基线间隙）；各区块（签名、二维码说明、雷达图）padding 也互不统一。

统一为 **区块间 12px、组内 8px** 的垂直节奏：

- `themes/reacg/src/style/index.scss`：`#sidebar_news_content { margin-top: 12px }`；`h1 { line-height: 1.5 }`；`h1 img { display: block; max-width: 100%; height: auto; margin-top: 8px }`。
- `themes/reacg/src/modules/profile/index.scss`：`.custom-info { margin-top: 12px; line-height: 1.7 }`（四行信息不再因 `line-height: 1` 挤在一起）；`#profile_block { margin-top: 12px }`。
- `themes/reacg/src/style/plugins.css`：`#sidebar_news .custom-signature { padding-top: 0; padding-bottom: 12px }`；`#sidebar_news .custom-qrcode-desc { padding: 8px 14px 4px }`；`#sidebar_news #chart { padding-top: 8px }`。不改 `:root` 覆盖值，避免破坏 `plugins-css.test.ts` 的迁移契约。
- 新增回归测试：`themes/test/reacg-news-spacing.test.ts`（3 tests）。`pnpm build:theme reacg` ✅ 无警告，产物 CSS 已核对；`pnpm test` 仅剩既有 `cold-start.test.ts` 环境失败。

## emoji 弹窗显示修复（追加）

用户截图反馈评论表情弹窗（emoji 插件）背景透明、颜文字重叠成一团：

- **背景透明**：`themes/reacg/src/style/plugins.css`（`view` 同样存在）`:root` 里 `--emoji-bg: var(--emoji-bg)` 自引用 → CSS 变量循环，浅色模式下计算值无效，`background-color: var(--emoji-bg)` 失效。改为 `--emoji-bg: var(--color-basic-50)`；暗色由 `variables.scss` 的 `:root[theme='dark']`（更高优先级）给 `--color-basic-200`。同步更新 `themes/test/plugins-css.test.ts` 的 `expectedOverrides`。
- **颜文字重叠**：`packages/plugins/src/plugins/emoji/index.css` 原先 `.emoji-list` 为 `grid-template-columns: repeat(6, minmax(0, 1fr))`，宽窄不一的颜文字被挤进 ~40px 格子换行；`reset.scss` 的 `body { line-height: 1 }` 又让换行后的字符上下重叠。改为 `display: flex; flex-wrap: wrap; align-items: stretch; line-height: 1.5`，`.emoji-item` 设 `flex: 0 0 auto; min-width: 36px; padding: 6px 8px; white-space: nowrap`，让图片/单字符 emoji/颜文字都按内容宽度单行排布、自动换行。
- 新增回归测试：`themes/test/emoji-popup.test.ts`（4 tests）。`pnpm build:theme reacg`、`pnpm build:theme view` 均成功无警告，产物 CSS 已核对。

## 线上生效

用户侧需等主题产物（`reacg.min.js`）发布/部署后重新加载，或由用户自己重建静态资源。
