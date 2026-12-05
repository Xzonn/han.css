import type { HanFactory } from '../core.js'
import { $ } from '../method.js'

export function installBiaodian(Han: HanFactory) {
  Han.correctBiaodian = function(context = document) {
    const finder = Han.find(context)
      .avoid('h-char')
      .replace(/([‘“])/g, (portion) => {
        const char = Han.createBDChar(portion.text)
        char.classList.add('bd-open', 'punct')
        return char
      })
      .replace(/([’”])/g, (portion) => {
        const char = Han.createBDChar(portion.text)
        char.classList.add('bd-close', 'bd-end', 'punct')
        return char
      })

    return Han.support.unicoderange ? finder : finder.charify({ biaodian: true })
  }

  Han.correctBasicBD = Han.correctBiaodian
  Han.correctBD = Han.correctBiaodian

  $.extend(Han.fn, {
    biaodian: null,
    correctBiaodian() {
      this.biaodian = Han.correctBiaodian(this.context)
      return this
    },
    revertCorrectedBiaodian() {
      try {
        this.biaodian?.revert('all')
      } catch (e) {}
      return this
    }
  })

  // Deprecated aliases for the browser API.
  Han.fn.correctBasicBD = Han.fn.correctBiaodian
  Han.fn.revertBasicBD = Han.fn.revertCorrectedBiaodian
}
