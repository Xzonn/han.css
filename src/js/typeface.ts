import type { HanFactory } from './core.js'

export function installTypeface(Han: HanFactory) {
  Object.assign(Han.support, {
    // The font tests use sans-serif as the control.
    heiti: true,
    songti: Han.detectFont('"Han Songti"'),
    'songti-gb': Han.detectFont('"Han Songti GB"'),
    kaiti: Han.detectFont('"Han Kaiti"'),
    fangsong: Han.detectFont('"Han Fangsong"')
  })
}
