// 构建代码行号
import { getCodeLangOptions } from 'tona-options'
import type { CodeLinenumbersOptions, Theme } from '../../types'
import { isMd, isPostDetailsPage } from '../../utils/cnblog'

/**
 * 构建代码行号
 */
function buildLinenumbers() {
  $('pre code').each(function () {
    const linenumberContainer = $('<ul/>').addClass('awes-linenumber')
    const lines = $(this).text().split('\n').length - 1

    for (let i = 1; i <= lines; i++) {
      linenumberContainer.append($('<li/>').text(i))
    }

    $(this).before(linenumberContainer)
  })
}

export function codeLinenumbers(_: Theme, devOptions?: CodeLinenumbersOptions) {
  const { enable } = getCodeLangOptions(devOptions)
  if (!isPostDetailsPage) {
    return
  }
  if (!enable) {
    return
  }
  if (!isMd()) {
    return
  }
  // 博客园原生「代码行号」开启时，bundle 会用 highlightjs-line-numbers 渲染行号。
  // 本插件若不跳过，会与原生行号叠加，出现两套重复行号。
  if (window.enableCodeLineNumber) {
    return
  }
  buildLinenumbers()
}
