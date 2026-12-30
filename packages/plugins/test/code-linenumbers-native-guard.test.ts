import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test'
import { codeLinenumbers } from '../src/plugins/codeLinenumbers'

/**
 * codeLinenumbers 原生行号守卫（回归：行号重复显示）。
 *
 * 当博客园原生「代码行号」开启时（window.enableCodeLineNumber = true），
 * bundle 会用 highlightjs-line-numbers 渲染行号；若 Tona 再渲染一套，
 * 页面会出现两列重复行号。故插件必须在原生行号开启时跳过。
 *
 * 用一个最小 jQuery 桩记录对 `pre code` 的访问：插件渲染行号时会调用
 * `$('pre code').each(...)`，据此判断 buildLinenumbers 是否执行。
 */

type JQueryStub = (sel: unknown) => Record<string, unknown>

let calls: string[]

beforeEach(() => {
  calls = []
  const $: JQueryStub = (sel) => {
    if (typeof sel === 'string') {
      calls.push(sel)
      // isMd() -> $('#cnblogs_post_body').hasClass('cnblogs-markdown')
      if (sel === '#cnblogs_post_body') {
        return { hasClass: () => true }
      }
      // buildLinenumbers() -> $('pre code').each(...)：返回空 each，
      // 只用于记录调用，不真正插入 DOM。
      if (sel === 'pre code') {
        return { each: () => {} }
      }
    }
    return {}
  }
  ;(globalThis as unknown as { $: JQueryStub }).$ = $
})

afterEach(() => {
  delete (globalThis as unknown as { $?: JQueryStub }).$
  delete (window as unknown as { enableCodeLineNumber?: boolean })
    .enableCodeLineNumber
})

describe('codeLinenumbers 原生行号守卫', () => {
  it('原生行号开启（window.enableCodeLineNumber = true）时不渲染 Tona 行号', () => {
    window.enableCodeLineNumber = true
    codeLinenumbers({} as never, { enable: true })
    expect(
      calls.includes('pre code'),
      '原生行号已开启时不应再调用 buildLinenumbers（否则重复）',
    ).toBe(false)
  })

  it('原生行号关闭时正常渲染 Tona 行号', () => {
    window.enableCodeLineNumber = false
    codeLinenumbers({} as never, { enable: true })
    expect(calls.includes('pre code'), '原生行号关闭时应正常渲染行号').toBe(
      true,
    )
  })
})
