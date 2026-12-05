import type { HanFactory, HanInstance } from './core.js'
import { compareCanvases, detectFont, writeOnCanvas } from './locale/detect-font.js'
import { createRuby } from './locale/h-ruby.js'
import { initCond } from './locale/init-cond.js'
import { createNormalization } from './locale/normalize.js'
import { detectSupport } from './locale/support.js'

export function createLocale(Han: HanFactory) {
  const support: Record<string, boolean | undefined> = detectSupport()
  const ruby = createRuby(Boolean(support['ruby-interchar']))
  return {
    support,
    writeOnCanvas,
    compareCanvases,
    detectFont,
    initCond: (target?: HTMLElement) => initCond(support, target),
    ...ruby,
    ...createNormalization(Han, support, ruby.renderRuby)
  }
}

export function installLocale(Han: HanFactory) {
  const locale = createLocale(Han)
  Han.normalize = locale
  Han.localize = locale
  Han.support = locale.support
  Han.detectFont = locale.detectFont

  Han.fn.initCond = function() {
    this.condition.classList.add('han-js-rendered')
    locale.initCond(this.condition)
    return this
  }

  for (const method of ['renderElem', 'renderDecoLine', 'renderEm', 'renderRuby'] as const) {
    Han.fn[method] = function(this: HanInstance, target?: string) {
      locale[method](this.context, target)
      return this
    }
  }
}
