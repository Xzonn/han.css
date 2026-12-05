import type { HanFactory } from '../core.js'
import { $ } from '../method.js'
import type { createRuby } from './h-ruby.js'

/**
 * Normalisation rendering mechanism
 */
export function createNormalization(
  Han: HanFactory,
  support: HanFactory['support'],
  renderRuby: ReturnType<typeof createRuby>['renderRuby'],
) {
  function renderDecoLine(context: ParentNode, target = 'u, ins') {
    const elements = $.qsa(target, context)
    for (let i = elements.length - 1; i >= 0; i--) {
      const element = elements[i]
      let previous = element.previousSibling
      while ($.isIgnorable(previous)) previous = previous!.previousSibling
      if (previous === elements[i - 1]) element.classList.add('adjacent')
    }
  }

  function renderEm(context: ParentNode, target = 'em') {
    for (const element of $.qsa(target, context)) {
      const rendered = Han(element)

      if (support.textemphasis) {
        rendered.avoid('rt, h-char').charify({ biaodian: true, punct: true })
      } else {
        rendered
          .avoid('rt, h-char, h-char-group')
          .jinzify()
          .groupify({ western: true })
          .charify({
            hanzi: true,
            biaodian: true,
            punct: true,
            latin: true,
            ellinika: true,
            kirillica: true
          })
      }
    }
  }

  return {
    renderElem(context: ParentNode) {
      renderRuby(context)
      renderDecoLine(context)
      renderDecoLine(context, 's, del')
      renderEm(context)
    },
    renderDecoLine,
    renderEm
  }
}
