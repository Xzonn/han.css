import type { HanFactory } from './core.js'

export function installDomReady(Han: HanFactory) {
  window.addEventListener('DOMContentLoaded', () => {
    if (document.documentElement.classList.contains('han-init') && typeof Han.init === 'function') {
      Han.init()
      return
    }

    const context = document.querySelector('.han-init-context')
    if (context) Han.init = Han(context).render()
  })
}
