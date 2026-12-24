import { computed, shallowReactive, type InjectionKey, type Ref } from 'vue'

interface OverlayLayer {
  parent: OverlayLayer | undefined
  element?: HTMLElement
  zIndex: number
  // A modal window (ModalDialog), as opposed to a dialog or a popper.
  window: boolean
}

export const overlayParent: InjectionKey<OverlayLayer> =
  Symbol('overlay-parent')

export const modalPopupHost: InjectionKey<Readonly<Ref<HTMLElement | null>>> =
  Symbol('modal-popup-host')

const layers = shallowReactive<OverlayLayer[]>([])
const baseZIndex = 100050
// Layers are spaced so that something can sit between two of them.
const layerStep = 10
let nextZIndex = baseZIndex

export const createOverlayLayer = (
  parent: OverlayLayer | undefined,
  { window = false }: { window?: boolean } = {},
): OverlayLayer => ({
  parent,
  zIndex: 0,
  window,
})

export function openOverlayLayer(layer: OverlayLayer): number {
  closeOverlayLayer(layer)
  if (layers.length === 0) nextZIndex = baseZIndex
  nextZIndex += layerStep
  layer.zIndex = nextZIndex
  layers.push(layer)
  return layer.zIndex
}

// The z-index of the topmost open modal window, or null when none is open.
// The page save button goes right above it, so it stays clickable over modal
// windows and stays below dialogs and poppers opened later.
export const topWindowZIndex = computed(() => {
  for (let i = layers.length - 1; i >= 0; i--) {
    if (layers[i].window) return layers[i].zIndex
  }
  return null
})

export function closeOverlayLayer(layer: OverlayLayer): void {
  const index = layers.indexOf(layer)
  if (index >= 0) layers.splice(index, 1)
}

export const isTopOverlayLayer = (layer: OverlayLayer): boolean =>
  layers[layers.length - 1] === layer

export function containsOverlayTarget(
  layer: OverlayLayer,
  target: EventTarget | null,
): boolean {
  if (!(target instanceof Node)) return false
  return layers.some((candidate) => {
    if (!candidate.element?.contains(target)) return false
    for (
      let ancestor: OverlayLayer | undefined = candidate;
      ancestor;
      ancestor = ancestor.parent
    ) {
      if (ancestor === layer) return true
    }
    return false
  })
}
