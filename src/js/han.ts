import { createCore } from './core.js'
import { installFind } from './find.js'
import { installInline } from './inline.js'
import { installLocale } from './locale.js'
import { TYPESET } from './regex/typeset.js'
import { UNICODE } from './regex/unicode.js'
import { installTypeface } from './typeface.js'
import { installBiaodian } from './typography/biaodian.js'

export function createHan() {
  const Han = createCore()
  Han.UNICODE = UNICODE
  Han.TYPESET = TYPESET
  installFind(Han)
  installLocale(Han)
  installTypeface(Han)
  installBiaodian(Han)
  installInline(Han)
  return Han
}
