import {
  defineComponent,
  h,
  onMounted,
  ref,
  vModelText,
  watch,
  withDirectives,
} from 'vue'
import type { App, ObjectDirective, PropType } from 'vue'

declare module 'vue' {
  interface ComponentCustomProperties {
    uid: string
    $id(suffix?: string): string
  }
}

type EventHandler<T extends Event> = (event: T) => void
type ClickOutsideValue =
  | EventHandler<Event>
  | { handler: EventHandler<Event>; middleware?: (event: Event) => boolean }
interface Hotkeys {
  keymap: Record<string, EventHandler<KeyboardEvent>>
  enabled(event: KeyboardEvent): boolean
}

function documentDirective<T extends Event, Value>(
  eventName: string,
  handleEvent: (el: HTMLElement, event: T, value: Value) => void,
): ObjectDirective<HTMLElement, Value> {
  const listeners = new WeakMap<
    HTMLElement,
    { update(value: Value): void; stop(): void }
  >()

  return {
    mounted(el, { value }) {
      let currentValue = value
      const listener = (event: Event) =>
        handleEvent(el, event as T, currentValue)
      const owner = el.ownerDocument
      owner.addEventListener(eventName, listener)
      listeners.set(el, {
        update(newValue) {
          currentValue = newValue
        },
        stop() {
          owner.removeEventListener(eventName, listener)
        },
      })
    },
    updated(el, { value }) {
      listeners.get(el)?.update(value)
    },
    unmounted(el) {
      listeners.get(el)?.stop()
      listeners.delete(el)
    },
  }
}

function callClickOutside(value: ClickOutsideValue, event: Event) {
  if (typeof value === 'function') {
    value(event)
  } else if (!value.middleware || value.middleware(event)) {
    value.handler(event)
  }
}

const clickOutsideListeners = new WeakMap<
  HTMLElement,
  { update(value: ClickOutsideValue): void; stop(): void }
>()

// A click counts as outside only if the press that started it was outside the
// element too and happened while the element was mounted. Otherwise the click
// that mounts the element, such as the second click of a double click that
// opens a table cell editor, would close it at once, and so would a text
// selection dragged out of it. Clicks from the keyboard have no press and
// always count. As in v-click-outside, focus moving into an iframe outside the
// element counts as well.
const clickOutside: ObjectDirective<HTMLElement, ClickOutsideValue> = {
  mounted(el, { value }) {
    let currentValue = value
    let pressedOutside = false
    const owner = el.ownerDocument
    const view = owner.defaultView
    const isOutside = (event: Event) => !event.composedPath().includes(el)

    const onPointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event)
    }
    const onClick = (event: MouseEvent) => {
      // `detail` is 0 for clicks from the keyboard or from code.
      const startedOutside = event.detail === 0 || pressedOutside
      pressedOutside = false
      if (startedOutside && isOutside(event)) {
        callClickOutside(currentValue, event)
      }
    }
    let blurTimer: ReturnType<typeof setTimeout> | undefined
    const onWindowBlur = (event: FocusEvent) => {
      // The iframe becomes the active element only after the window blurs.
      blurTimer = setTimeout(() => {
        const active = owner.activeElement
        if (active instanceof HTMLIFrameElement && !el.contains(active)) {
          callClickOutside(currentValue, event)
        }
      })
    }

    owner.addEventListener('pointerdown', onPointerDown, true)
    owner.addEventListener('click', onClick)
    view?.addEventListener('blur', onWindowBlur)
    clickOutsideListeners.set(el, {
      update(newValue) {
        currentValue = newValue
      },
      stop() {
        clearTimeout(blurTimer)
        owner.removeEventListener('pointerdown', onPointerDown, true)
        owner.removeEventListener('click', onClick)
        view?.removeEventListener('blur', onWindowBlur)
      },
    })
  },
  updated(el, { value }) {
    clickOutsideListeners.get(el)?.update(value)
  },
  unmounted(el) {
    clickOutsideListeners.get(el)?.stop()
    clickOutsideListeners.delete(el)
  },
}

const hotkey = documentDirective<KeyboardEvent, Hotkeys>(
  'keydown',
  (el, event, { keymap, enabled }) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.key === 'Process' ||
      !enabled(event)
    ) {
      return
    }

    const active = el.ownerDocument.activeElement
    if (
      active instanceof HTMLElement &&
      (active.isContentEditable || active.matches('input, textarea, select'))
    ) {
      return
    }

    const key = event.key
      .toLowerCase()
      .replace(/^arrow/, '')
      .replace(/^escape$/, 'esc')
    const combination = [
      event.ctrlKey && 'ctrl',
      event.altKey && 'alt',
      event.shiftKey && 'shift',
      event.metaKey && 'meta',
      key,
    ]
      .filter(Boolean)
      .join('+')
    const handler = keymap[combination]
    if (handler) {
      event.preventDefault()
      handler(event)
    }
  },
)

function connectDragscroll(
  el: HTMLElement,
  xOnly: boolean,
  yOnly: boolean,
  noChildDrag: boolean,
) {
  let pointer: { id: number; x: number; y: number } | undefined
  const owner = el.ownerDocument

  const stop = () => {
    pointer = undefined
  }
  const start = (event: PointerEvent) => {
    if (event.button !== 0 || event.pointerType === 'touch') return

    const target = event.target
    if (
      noChildDrag &&
      target !== el &&
      !(target instanceof Element && target.hasAttribute('data-dragscroll'))
    ) {
      return
    }

    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }
  const move = (event: PointerEvent) => {
    if (!pointer || pointer.id !== event.pointerId) return
    if ((event.buttons & 1) === 0) {
      stop()
      return
    }

    const dx = pointer.x - event.clientX
    const dy = pointer.y - event.clientY
    if (!yOnly) el.scrollLeft += dx
    if (!xOnly) el.scrollTop += dy
    pointer.x = event.clientX
    pointer.y = event.clientY
    event.preventDefault()
  }
  const end = (event: PointerEvent) => {
    if (pointer?.id === event.pointerId) stop()
  }

  el.addEventListener('pointerdown', start)
  owner.addEventListener('pointermove', move)
  owner.addEventListener('pointerup', end)
  owner.addEventListener('pointercancel', end)
  owner.defaultView?.addEventListener('blur', stop)

  return () => {
    stop()
    el.removeEventListener('pointerdown', start)
    owner.removeEventListener('pointermove', move)
    owner.removeEventListener('pointerup', end)
    owner.removeEventListener('pointercancel', end)
    owner.defaultView?.removeEventListener('blur', stop)
  }
}

const dragListeners = new WeakMap<HTMLElement, () => void>()
const dragscroll: ObjectDirective<HTMLElement, boolean> = {
  mounted(el, { value, arg, modifiers }) {
    if (value !== false) {
      dragListeners.set(
        el,
        connectDragscroll(
          el,
          Boolean(modifiers.x),
          Boolean(modifiers.y),
          arg === 'nochilddrag',
        ),
      )
    }
  },
  updated(el, { value, oldValue, arg, modifiers }) {
    if (value === oldValue) return
    dragListeners.get(el)?.()
    dragListeners.delete(el)
    if (value !== false) {
      dragListeners.set(
        el,
        connectDragscroll(
          el,
          Boolean(modifiers.x),
          Boolean(modifiers.y),
          arg === 'nochilddrag',
        ),
      )
    }
  },
  unmounted(el) {
    dragListeners.get(el)?.()
    dragListeners.delete(el)
  },
}

const TextareaAutosize = defineComponent({
  name: 'TextareaAutosize',
  props: {
    value: [String, Number] as PropType<string | number | null>,
    minHeight: { type: Number, default: 0 },
    maxHeight: { type: Number, default: 0 },
  },
  emits: { input: (_value: string) => true },
  setup(props, { emit }) {
    const textarea = ref<HTMLTextAreaElement | null>(null)

    function resize() {
      const element = textarea.value
      if (!element) return

      element.style.height = 'auto'
      const contentHeight = Math.max(element.scrollHeight + 1, props.minHeight)
      const maxHeight = props.maxHeight || Infinity
      element.style.height = `${Math.min(contentHeight, maxHeight)}px`
      element.style.overflowY = contentHeight > maxHeight ? 'auto' : 'hidden'
    }

    onMounted(resize)
    watch(() => [props.value, props.minHeight, props.maxHeight], resize, {
      flush: 'post',
    })

    return () =>
      withDirectives(
        h('textarea', {
          ref: textarea,
          style: { resize: 'none' },
          onFocus: resize,
          'onUpdate:modelValue': (value: string) => {
            emit('input', value)
            resize()
          },
        }),
        [[vModelText, props.value]],
      )
  },
})

let nextComponentId = 0

export function installInteractionDirectives(app: App) {
  app.directive('click-outside', clickOutside)
  app.directive('hotkey', hotkey)
  app.directive('dragscroll', dragscroll)
  app.component('TextareaAutosize', TextareaAutosize)

  app.mixin({
    data() {
      return { uid: `uid-${++nextComponentId}` }
    },
    methods: {
      $id(suffix?: string) {
        return suffix ? `${this.uid}-${suffix}` : this.uid
      },
    },
  })
}
