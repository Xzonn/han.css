import type { HanFactory } from './core.js'
import { installJiya } from './inline/jiya.js'
import { installHanging } from './inline/hanging.js'
import { installHws } from './inline/hws.js'
import { installSubstitution } from './inline/subst.js'

export function installInline(Han: HanFactory) {
  installHws(Han)
  installHanging(Han)
  installJiya(Han)
  installSubstitution(Han)
}
