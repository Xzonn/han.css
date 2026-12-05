import type { HanFactory } from '../core.js'
import { $ } from '../method.js'

const SELECTOR_TO_IGNORE = 'textarea, code, kbd, samp, pre'

function compareGlyphs(Han: HanFactory, font: string, test: string, control: string) {
  return () => Han.localize.compareCanvases(
    Han.localize.writeOnCanvas(test, font),
    Han.localize.writeOnCanvas(control, font)
  )
}

function createSubstitution(Han: HanFactory, ligature: HTMLElement, patterns: string[][]) {
  return (context: ParentNode = document) => {
    const finder = Han.find(context).avoid(SELECTOR_TO_IGNORE)
    for (const [pattern, display] of patterns) {
      finder.replace(new RegExp(pattern, 'ig'), (portion, match) => {
        const character = $.clone(ligature)
        character.innerHTML = '<h-inner>' + match[0] + '</h-inner>'
        character.setAttribute('display-as', display)
        return portion.index === 0 ? character : ''
      })
    }
    return finder
  }
}

export function installSubstitution(Han: HanFactory) {
  const ligature = $.create('h-char', 'comb-liga')
  const display = Han.TYPESET['display-as']
  const vowels = display['comb-liga-vowel']
  const vowelI = vowels.filter(([pattern]) => pattern.startsWith('i'))
  const substituteI = createSubstitution(Han, ligature, vowelI)

  Han.isVowelCombLigaNormal = compareGlyphs(Han, '"Romanization Sans"', '\u0061\u030D', '\uDB80\uDC61')
  Han.isVowelICombLigaNormal = compareGlyphs(Han, '"Romanization Sans"', '\u0069\u030D', '\uDB80\uDC69')
  Han.isZhuyinCombLigaNormal = compareGlyphs(Han, '"Zhuyin Kaiti"', '\u31B4\u0358', '\uDB8C\uDDB4')
  Han.isCombLigaNormal = Han.isVowelICombLigaNormal()
  Han.substVowelCombLiga = createSubstitution(Han, ligature, vowels)
  Han.substZhuyinCombLiga = createSubstitution(Han, ligature, display['comb-liga-zhuyin'])
  Han.substCombLigaWithPUA = createSubstitution(Han, ligature, display['comb-liga-pua'])
  Han.substInaccurateChar = function(context = document) {
    const finder = Han.find(context).avoid(SELECTOR_TO_IGNORE)
    for (const [pattern, character] of Han.TYPESET['inaccurate-char']) {
      finder.replace(new RegExp(pattern, 'ig'), character)
    }
  }

  $.extend(Han.fn, {
    'comb-liga-vowel': null,
    'comb-liga-vowel-i': null,
    'comb-liga-zhuyin': null,
    'inaccurate-char': null,

    substVowelCombLiga() {
      this['comb-liga-vowel'] = Han.substVowelCombLiga(this.context)
      return this
    },

    substVowelICombLiga() {
      this['comb-liga-vowel-i'] = substituteI(this.context)
      return this
    },

    substZhuyinCombLiga() {
      this['comb-liga-zhuyin'] = Han.substZhuyinCombLiga(this.context)
      return this
    },

    substCombLigaWithPUA() {
      if (!Han.isVowelCombLigaNormal()) {
        this['comb-liga-vowel'] = Han.substVowelCombLiga(this.context)
      } else if (!Han.isVowelICombLigaNormal()) {
        this['comb-liga-vowel-i'] = substituteI(this.context)
      }

      if (!Han.isZhuyinCombLigaNormal()) {
        this['comb-liga-zhuyin'] = Han.substZhuyinCombLiga(this.context)
      }
      return this
    },

    revertVowelCombLiga() {
      this['comb-liga-vowel']?.revert('all')
      return this
    },

    revertVowelICombLiga() {
      this['comb-liga-vowel-i']?.revert('all')
      return this
    },

    revertZhuyinCombLiga() {
      this['comb-liga-zhuyin']?.revert('all')
      return this
    },

    revertCombLigaWithPUA() {
      this['comb-liga-vowel']?.revert('all')
      this['comb-liga-vowel-i']?.revert('all')
      this['comb-liga-zhuyin']?.revert('all')
      return this
    },

    substInaccurateChar() {
      this['inaccurate-char'] = Han.substInaccurateChar(this.context)
      return this
    },

    revertInaccurateChar() {
      this['inaccurate-char']?.revert('all')
      return this
    }
  })
}
