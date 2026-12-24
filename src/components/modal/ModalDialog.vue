<template>
  <Teleport defer to="#ozma-modal-container">
    <DialogRoot :open="open" :modal="focusTrap">
      <div
        v-show="present"
        ref="container"
        class="vm--container"
        :style="{ zIndex }"
        v-bind="{ ...attrs, ...scopeAttribute }"
      >
        <Transition :name="overlayTransition" appear>
          <div
            v-if="open"
            class="vm--overlay"
            :class="{ 'vm--overlay-no-blur': !overlayBlurEnabled }"
            :data-modal="name"
            @click.self="onBackdropClick"
          />
        </Transition>
        <Transition
          :name="transition"
          appear
          @after-enter="emit('opened')"
          @after-leave="onClosed"
        >
          <DialogContent
            v-if="open"
            force-mount
            :aria-describedby="undefined"
            class="vm--modal"
            :class="classes"
            :style="[surfaceStyle, styles]"
            @interact-outside.prevent
            @escape-key-down="onEscape"
            @close-auto-focus="restoreFocus"
            @keydown.esc="onContentEscape"
            @pointerdown="onSurfacePointerDown"
          >
            <DialogTitle class="oz:sr-only!">{{ label }}</DialogTitle>
            <slot />
            <div v-if="focusTrap" ref="popupHost" class="vm--popup-host" />
            <div v-if="$slots['top-right']" class="vm--top-right">
              <slot name="top-right" />
            </div>
            <button
              v-if="resizable && rightPanel"
              type="button"
              class="vm--panel-resize"
              :aria-label="panelResizeLabel"
              aria-keyshortcuts="ArrowLeft ArrowRight Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown"
              :title="panelResizeLabel"
              @pointerdown.stop="startResize"
              @click="togglePanelWidth"
              @keydown="onPanelResizeKeydown"
            />
            <div
              v-if="resizable && !rightPanel"
              class="vm--resize-handle"
              aria-hidden="true"
              @pointerdown.stop="startResize"
            />
            <button
              v-if="resizable && rightPanel"
              type="button"
              class="vm--panel-corner-resize"
              :aria-label="panelSizeLabel"
              :title="panelSizeLabel"
              aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
              @pointerdown.stop="startResize($event, true)"
              @click="restorePanelHeight"
              @keydown="onPanelResizeKeydown($event, true)"
            />
          </DialogContent>
        </Transition>
      </div>
    </DialogRoot>
  </Teleport>
</template>

<script setup lang="ts">
import { DialogContent, DialogRoot, DialogTitle } from 'reka-ui'
import {
  computed,
  getCurrentInstance,
  inject,
  onBeforeUnmount,
  provide,
  ref,
  useAttrs,
  watch,
  watchEffect,
} from 'vue'
import { registerNamedModal } from './modalService'
import {
  closeOverlayLayer,
  createOverlayLayer,
  isTopOverlayLayer,
  openOverlayLayer,
  overlayParent,
  modalPopupHost,
} from './overlayLayers'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    name: string
    show?: boolean
    width?: string | number
    height?: string | number
    minWidth?: string | number
    minHeight?: string | number
    maxWidth?: string | number
    maxHeight?: string | number
    shiftX?: number
    shiftY?: number
    draggable?: boolean | string
    resizable?: boolean
    rightPanel?: boolean
    panelResizeLabel?: string
    panelSizeLabel?: string
    adaptive?: boolean
    scrollable?: boolean
    focusTrap?: boolean
    reset?: boolean
    clickToClose?: boolean
    transition?: string
    overlayTransition?: string
    overlayBlurEnabled?: boolean
    label?: string
    classes?: string | string[] | Record<string, boolean>
    styles?: string | Record<string, string | number>
  }>(),
  {
    show: undefined,
    width: 600,
    height: 300,
    shiftX: 0.5,
    shiftY: 0.5,
    clickToClose: true,
    overlayBlurEnabled: true,
    label: 'Dialog',
  },
)
interface ModalEvent {
  name: string
  cancel: () => void
}
const emit = defineEmits<{
  'before-open': [event: ModalEvent]
  'before-close': [event: ModalEvent]
  opened: []
  closed: []
}>()

const attrs = useAttrs()
const instance = getCurrentInstance()
const ownerScope = instance?.vnode.scopeId ?? instance?.parent?.vnode.scopeId
const scopeAttribute = ownerScope ? { [ownerScope]: '' } : {}
const container = ref<HTMLElement | null>(null)
const popupHost = ref<HTMLElement | null>(null)
provide(modalPopupHost, popupHost)
const layer = createOverlayLayer(inject(overlayParent, undefined), {
  window: true,
})
provide(overlayParent, layer)
const zIndex = ref(0)
const localOpen = ref(false)
const present = ref(false)
const open = computed(() => props.show ?? localOpen.value)
const frame = ref<{ x: number; y: number; width?: number; height?: number }>({
  x: 0,
  y: 0,
})
const panelInset = 12
const panelFrame = ref<{
  right?: number
  top?: number
  width?: number
  height?: number
}>({})

const cssLength = (value?: string | number) =>
  typeof value === 'number' ? `${value}px` : value
const surfaceStyle = computed(() =>
  props.rightPanel
    ? {
        '--modal-panel-inset': cssLength(panelInset),
        '--modal-panel-right': cssLength(panelFrame.value.right),
        '--modal-panel-top': cssLength(panelFrame.value.top),
        '--modal-panel-width': cssLength(panelFrame.value.width),
        '--modal-panel-height': cssLength(panelFrame.value.height),
      }
    : {
        width: cssLength(frame.value.width ?? props.width),
        height: cssLength(frame.value.height ?? props.height),
        minWidth: cssLength(props.minWidth),
        minHeight: cssLength(props.minHeight),
        maxWidth:
          cssLength(props.maxWidth) ?? (props.adaptive ? '100%' : undefined),
        maxHeight:
          cssLength(props.maxHeight) ?? (props.adaptive ? '100%' : undefined),
        left: `clamp(0px, calc(${props.shiftX * 100}% + ${frame.value.x}px), 100%)`,
        top: `clamp(0px, calc(${props.shiftY * 100}% + ${frame.value.y}px), 100%)`,
        translate: `${-props.shiftX * 100}% ${-props.shiftY * 100}%`,
        overflow: props.scrollable ? 'auto' : undefined,
      },
)

function transitionAllowed(event: 'before-open' | 'before-close'): boolean {
  let allowed = true
  const payload = {
    name: props.name,
    cancel: () => {
      allowed = false
    },
  }
  if (event === 'before-open') emit('before-open', payload)
  else emit('before-close', payload)
  return allowed
}

function setVisible(visible: boolean) {
  if (open.value === visible) return
  if (!transitionAllowed(visible ? 'before-open' : 'before-close')) return
  localOpen.value = visible
}

function onBackdropClick() {
  if (props.clickToClose && isTopOverlayLayer(layer)) setVisible(false)
}

function onEscape(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing) return
  event.preventDefault()
  if (isTopOverlayLayer(layer)) setVisible(false)
}

function onContentEscape(event: KeyboardEvent) {
  if (props.focusTrap && isTopOverlayLayer(layer)) onEscape(event)
}

let previousFocus: HTMLElement | null = null

function restoreFocus(event: Event) {
  if (!props.focusTrap || !previousFocus?.isConnected) return
  event.preventDefault()
  if (!open.value) previousFocus.focus({ preventScroll: true })
}

let stopGesture: (() => void) | undefined
function capturePointer(
  event: PointerEvent,
  apply: (x: number, y: number) => void,
  dragThreshold = 0,
) {
  if (event.button !== 0) return
  stopGesture?.()
  const handle = event.currentTarget as HTMLElement
  const pointerId = event.pointerId
  let captured = false
  if (dragThreshold === 0) event.preventDefault()

  function move(next: PointerEvent) {
    if (next.pointerId !== pointerId) return
    const dx = next.clientX - event.clientX
    const dy = next.clientY - event.clientY
    if (!captured && Math.hypot(dx, dy) < dragThreshold) return
    if (!captured) {
      handle.setPointerCapture(pointerId)
      captured = true
    }
    next.preventDefault()
    apply(dx, dy)
  }

  function stop(next?: PointerEvent) {
    if (next && next.pointerId !== pointerId) return
    document.removeEventListener('pointermove', move)
    document.removeEventListener('pointerup', stop)
    document.removeEventListener('pointercancel', stop)
    if (handle.hasPointerCapture(pointerId))
      handle.releasePointerCapture(pointerId)
    stopGesture = undefined
  }

  document.addEventListener('pointermove', move)
  document.addEventListener('pointerup', stop)
  document.addEventListener('pointercancel', stop)
  stopGesture = stop
}

function panelSurface() {
  return container.value?.querySelector<HTMLElement>('.vm--modal')
}

function movePanel(rect: DOMRect, dx: number, dy: number) {
  const viewportWidth = container.value?.clientWidth ?? window.innerWidth
  const viewportHeight = container.value?.clientHeight ?? window.innerHeight
  const { height } = panelFrame.value
  panelFrame.value = {
    ...panelFrame.value,
    right: Math.max(
      panelInset,
      Math.min(
        viewportWidth - rect.width - panelInset,
        viewportWidth - rect.right - dx,
      ),
    ),
    top:
      height === undefined
        ? rect.top + dy
        : Math.min(viewportHeight - rect.height - panelInset, rect.top + dy),
  }
}

function onSurfacePointerDown(event: PointerEvent) {
  if (!props.draggable || !(event.target instanceof Element)) return
  if (
    event.target.closest('button, input, textarea, select, a, [role="button"]')
  )
    return
  if (
    typeof props.draggable === 'string' &&
    !event.target.closest(props.draggable)
  )
    return
  if (props.rightPanel) {
    const surface = panelSurface()
    if (!surface || getComputedStyle(surface).position === 'fixed') return
    const rect = surface.getBoundingClientRect()
    capturePointer(event, (dx, dy) => movePanel(rect, dx, dy), 4)
    return
  }
  const start = frame.value
  capturePointer(
    event,
    (dx, dy) => {
      frame.value = { ...start, x: start.x + dx, y: start.y + dy }
    },
    4,
  )
}

let panelResizeDragged = false

function startResize(event: PointerEvent, resizesHeight = false) {
  const rect = panelSurface()?.getBoundingClientRect()
  if (!rect) return
  if (props.rightPanel) {
    panelResizeDragged = false
    const start = panelFrame.value
    capturePointer(
      event,
      (dx, dy) => {
        panelResizeDragged = true
        resizePanel(rect, dx, resizesHeight ? dy : 0, start)
      },
      3,
    )
    return
  }
  capturePointer(event, (dx, dy) => {
    frame.value = {
      ...frame.value,
      width: Math.max(0, rect.width + dx),
      height: Math.max(0, rect.height + dy),
    }
  })
}

function togglePanelWidth(event: MouseEvent) {
  if (event.detail !== 0 && panelResizeDragged) return
  const rect = panelSurface()?.getBoundingClientRect()
  const viewportWidth = container.value?.clientWidth ?? window.innerWidth
  if (rect && rect.width < viewportWidth - panelInset * 2 - 1) {
    panelFrame.value = {
      ...panelFrame.value,
      right: panelInset,
      width: viewportWidth,
    }
  } else {
    panelFrame.value = {}
  }
}

function restorePanelHeight(event: MouseEvent) {
  if (event.detail !== 0 && panelResizeDragged) return
  panelFrame.value = { ...panelFrame.value, height: undefined }
}

function resizePanel(
  rect: DOMRect,
  dx: number,
  dy: number,
  start = panelFrame.value,
) {
  panelFrame.value = {
    ...start,
    width: dx ? rect.width - dx : start.width,
    height: dy ? rect.height + dy : start.height,
  }
}

function onPanelResizeKeydown(event: KeyboardEvent, resizesHeight = false) {
  const rect = panelSurface()?.getBoundingClientRect()
  if (!rect) return
  const dx =
    event.key === 'ArrowLeft' ? -32 : event.key === 'ArrowRight' ? 32 : 0
  const dy = event.key === 'ArrowUp' ? -24 : event.key === 'ArrowDown' ? 24 : 0
  if (!(dx || ((event.shiftKey || resizesHeight) && dy))) return
  event.preventDefault()
  if (event.shiftKey) movePanel(rect, dx, dy)
  else resizePanel(rect, dx, resizesHeight ? dy : 0)
}

function onClosed() {
  if (open.value) return
  present.value = false
  panelFrame.value = {}
  if (props.reset) frame.value = { x: 0, y: 0 }
  emit('closed')
}

watch(
  () => props.name,
  (name, _previous, cleanup) => {
    cleanup(registerNamedModal(name, setVisible))
  },
  { immediate: true },
)

watch(
  open,
  (visible) => {
    if (visible) {
      previousFocus =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
      present.value = true
      zIndex.value = openOverlayLayer(layer)
    } else {
      closeOverlayLayer(layer)
      stopGesture?.()
    }
  },
  { immediate: true, flush: 'sync' },
)

watchEffect(
  () => {
    layer.element = open.value ? (container.value ?? undefined) : undefined
  },
  { flush: 'post' },
)

onBeforeUnmount(() => {
  closeOverlayLayer(layer)
  stopGesture?.()
})
</script>

<style lang="scss">
.vm--container {
  position: fixed;
  inset: 0;
}

.vm--overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.2);
  pointer-events: auto;
}

.vm--overlay.vm--overlay-no-blur {
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

.vm--modal {
  position: absolute;
  z-index: 1;
  box-sizing: border-box;
  border-radius: 0.25rem;
  background: var(--default-backgroundColor, white);
  overflow: hidden;
  color: var(--default-foregroundColor, #222);
}

.vm--popup-host {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.vm--popup-host > .ozma-popper-positioner {
  pointer-events: auto;
}

.vm--top-right {
  position: absolute;
  top: 0;
  right: 0;
}

.vm--resize-handle {
  position: absolute;
  right: 0;
  bottom: 0;
  z-index: 2;
  cursor: nwse-resize;
  width: 1rem;
  height: 1rem;
  touch-action: none;
}
</style>
