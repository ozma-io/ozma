export const formResizeKey = Symbol('formResize')

const activeResizes = new WeakMap<
  Element,
  { count: number; callbacks: Map<object, () => void> }
>()

export function beginFormResize(element: Element): void {
  const active = activeResizes.get(element)
  if (active) active.count++
  else activeResizes.set(element, { count: 1, callbacks: new Map() })
}

export function endFormResize(element: Element): void {
  const active = activeResizes.get(element)
  if (!active || --active.count > 0) return
  activeResizes.delete(element)
  active.callbacks.forEach((callback) => callback())
}

export function deferDuringFormResize(
  element: Element,
  owner: object,
  callback: () => void,
): boolean {
  for (
    let current: Element | null = element;
    current;
    current = current.parentElement
  ) {
    const active = activeResizes.get(current)
    if (active) {
      active.callbacks.set(owner, callback)
      return true
    }
  }
  return false
}

export interface FormResize {
  enabled(): boolean
  span(key: string | number, original: number): number
  saveSpan(key: string | number, span: number | null): void
  startGlobal(event: PointerEvent): void
  moveGlobal(event: PointerEvent): void
  finishGlobal(event: PointerEvent): void
  cancelGlobal(event: PointerEvent): void
  adjustGlobal(delta: number): void
  resetGlobal(): void
}
