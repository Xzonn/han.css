import { version } from '../../package.json'
import type { Fibre, FibreInstance, Portion } from '../lib/fibre.js/index.js'
import type { finderMethods } from './find.js'
import type { createLocale } from './locale.js'
import type { UNICODE } from './regex/unicode.js'
import type { TYPESET } from './regex/typeset.js'

type Routine = Array<string | [string, ...unknown[]]>
type FinderMethods = {
  [K in typeof finderMethods[number]]: (...args: Parameters<FibreInstance[K]>) => HanInstance
}

export interface HanInstance extends FinderMethods {
  version: string
  constructor: HanFactory
  context: ParentNode
  condition: HTMLElement
  routine: Routine
  init: new (context?: ParentNode, condition?: HTMLElement) => HanInstance
  setRoutine(routine: Routine): HanInstance
  render(routine?: Routine): HanInstance
  finder?: FibreInstance
  hws?: FibreInstance | null
  HWS?: Node[]
  biaodian?: FibreInstance | null
  'comb-liga-vowel'?: FibreInstance | null
  'comb-liga-vowel-i'?: FibreInstance | null
  'comb-liga-zhuyin'?: FibreInstance | null
  'inaccurate-char'?: FibreInstance | null
  initCond(): HanInstance
  renderElem(): HanInstance
  renderDecoLine(target?: string): HanInstance
  renderEm(target?: string): HanInstance
  renderRuby(target?: string): HanInstance
  renderJiya(): HanInstance
  revertJiya(): HanInstance
  renderHanging(): HanInstance
  revertHanging(): HanInstance
  renderHWS(strict?: boolean): HanInstance
  revertHWS(): HanInstance
  correctBiaodian(): HanInstance
  correctBasicBD(): HanInstance
  revertCorrectedBiaodian(): HanInstance
  revertBasicBD(): HanInstance
}

type Locale = ReturnType<typeof createLocale>
type HanRender = (context?: ParentNode) => FibreInstance

export interface HanFactory {
  (context?: ParentNode, condition?: HTMLElement): HanInstance
  fn: HanInstance
  prototype: HanInstance
  version: string
  init: (() => HanInstance) | HanInstance
  UNICODE: typeof UNICODE
  TYPESET: typeof TYPESET
  support: Record<string, boolean | undefined>
  normalize: Locale
  localize: Locale
  detectFont: Locale['detectFont']
  isNodeNormalizeNormal: boolean
  find: typeof Fibre
  createBDGroup(portion: Portion): HTMLElement
  createBDChar(char: string): HTMLElement
  detectSpaceFont(): boolean
  isSpaceFontLoaded: boolean
  renderHanging: HanRender
  renderJiya: HanRender
  renderHWS(context?: ParentNode, strict?: boolean): FibreInstance
  correctBiaodian: HanRender
  correctBasicBD: HanRender
  correctBD: HanRender
  isVowelCombLigaNormal(): boolean
  isVowelICombLigaNormal(): boolean
  isZhuyinCombLigaNormal(): boolean
  isCombLigaNormal: boolean
  substVowelCombLiga: HanRender
  substZhuyinCombLiga: HanRender
  substCombLigaWithPUA: HanRender
  substInaccurateChar(context?: ParentNode): undefined
}

const ROUTINE: Routine = [
  // Initialise the condition with feature-detecting
  // classes (Modernizr-alike), binding onto the root
  // element, possibly `<html>`.
  'initCond',

  // Address element normalisation
  'renderElem',

  // Handle Biaodian
  /* 'jinzify', */
  'renderJiya',
  'renderHanging',

  // Address Biaodian correction
  'correctBiaodian',

  // Address Hanzi and Western script mixed spacing
  'renderHWS',

  // Address presentational correction to combining ligatures
  'substCombLigaWithPUA'

  // Address semantic correction to inaccurate characters
  // **Note:** inactivated by default
  /* 'substInaccurateChar', */
]

export function createCore(): HanFactory {
  function init(this: HanInstance, context?: ParentNode, condition?: HTMLElement) {
    if (context) this.context = context
    if (condition) this.condition = condition
  }

  const Han = function(context?: ParentNode, condition?: HTMLElement) {
    return new Han.fn.init(context, condition)
  } as HanFactory

  Han.version = version
  Han.fn = Han.prototype = {
    version,
    constructor: Han,
    context: document.body,
    condition: document.documentElement,
    routine: ROUTINE,
    init,
    setRoutine(this: HanInstance, routine: Routine) {
      if (Array.isArray(routine)) this.routine = routine
      return this
    },
    render(this: HanInstance, routine?: Routine) {
      const instance = this as unknown as Record<string, unknown>
      for (const step of Array.isArray(routine) ? routine : this.routine) {
        const [name, ...args] = typeof step === 'string' ? [step] : step
        const method = instance[name]
        if (typeof method === 'function') Reflect.apply(method, this, args)
      }
      return this
    }
  } as unknown as HanInstance

  init.prototype = Han.fn
  Han.init = () => Han.init = Han().render()
  return Han
}
