import { createHan } from './han.js'

let han: ReturnType<typeof createHan> | undefined

export function renderTypography(context: HTMLElement): void {
  han ??= createHan()
  han(context).render()
}
