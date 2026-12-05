export interface Portion {
  node: Text
  text: string
  index: number
  indexInMatch: number
  endIndexInNode: number
  isEnd: boolean
}

export type Replacement = (portion: Portion, match: RegExpExecArray) => Node | string

export type CharacterOptions = Partial<Record<
  'biaodian' | 'hanzi' | 'cjk' | 'punct' | 'latin' | 'ellinika' |
  'greek' | 'kirillica' | 'cyrillic' | 'kana' | 'eonmun' | 'hangul',
  boolean | Element | Replacement
>> & { avoid?: boolean }

export type GroupOptions = Partial<Record<
  'biaodian' | 'hanzi' | 'cjk' | 'kana' | 'eonmun' | 'hangul' | 'western', boolean
>>

export interface FibreInstance {
  context: Node
  normalize(): this
  jinzify(selector?: string): this
  groupify(options?: GroupOptions): this
  charify(options?: CharacterOptions): this
  filter(selector: string | null): this
  endFilter(all?: boolean): this
  avoid(selector: string): this
  endAvoid(all?: boolean): this
  addBoundary(selector: string): this
  removeBoundary(): this
  setMode(mode: 'first' | 'retain'): this
  replace(pattern: RegExp, replacement: string | Element | Replacement): this
  wrap(pattern: RegExp, wrapper: string | Element | Replacement): this
  revert(level?: number | 'all'): this
}

export function matches(node: Node | null, selector: string, bypassContainer?: boolean): boolean

export const Fibre: {
  (context: Node | string, noPreset?: boolean): FibreInstance
  readonly fn: FibreInstance
  readonly matches: typeof matches
}
