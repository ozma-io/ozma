import {
  shallowRef,
  type DirectiveBinding,
  type ObjectDirective,
  type VNode,
} from 'vue'

type Side = 'top' | 'bottom' | 'left' | 'right'

interface TooltipState {
  id: string
  target: HTMLElement
  title: string
  side: Side
  disabled: boolean
}

type TooltipValue = string | { title?: string; disabled?: boolean } | undefined

export const activeTooltip = shallowRef<TooltipState>()

let nextId = 0
const states = new WeakMap<HTMLElement, TooltipState>()
const sides: Side[] = ['top', 'bottom', 'left', 'right']

function titleValue(
  el: HTMLElement,
  binding: DirectiveBinding<TooltipValue>,
  vnode: VNode,
) {
  const title =
    typeof binding.value === 'string' ? binding.value : binding.value?.title
  return title ?? String(vnode.props?.title ?? el.getAttribute('title') ?? '')
}

function describe(state: TooltipState, enabled: boolean) {
  const tokens = (state.target.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter((token) => token.length > 0 && token !== state.id)
  if (enabled) tokens.push(state.id)
  if (tokens.length > 0) {
    state.target.setAttribute('aria-describedby', tokens.join(' '))
  } else {
    state.target.removeAttribute('aria-describedby')
  }
}

export function hideTooltip(state = activeTooltip.value) {
  if (state && activeTooltip.value?.id === state.id) {
    describe(state, false)
    activeTooltip.value = undefined
  }
}

export const tooltip: ObjectDirective<HTMLElement, TooltipValue> = {
  mounted(el, binding, vnode) {
    const state: TooltipState = {
      id: `ozma-tooltip-${++nextId}`,
      target: el,
      title: titleValue(el, binding, vnode),
      side: sides.find((side) => binding.modifiers[side]) ?? 'top',
      disabled:
        typeof binding.value === 'object' && binding.value?.disabled === true,
    }
    states.set(el, state)
    el.removeAttribute('title')

    const delay = Object.keys(binding.modifiers).find((item) =>
      /^d\d+$/.test(item),
    )
    const hoverDelay = delay ? Number(delay.slice(1)) : 0
    const events = new AbortController()
    const listener = { signal: events.signal }
    let timer: ReturnType<typeof setTimeout> | undefined

    const show = () => {
      if (state.disabled || state.title.trim() === '') return

      hideTooltip()
      describe(state, true)
      activeTooltip.value = { ...state }
    }

    const hide = () => {
      clearTimeout(timer)
      hideTooltip(state)
    }

    if (binding.modifiers.click) {
      el.addEventListener(
        'click',
        () => {
          if (activeTooltip.value?.id === state.id) {
            hide()
          } else {
            show()
          }
        },
        listener,
      )
    } else {
      el.addEventListener(
        'pointerenter',
        (event) => {
          if (event.pointerType !== 'touch')
            timer = setTimeout(show, hoverDelay)
        },
        listener,
      )
      el.addEventListener('pointerleave', hide, listener)
      el.addEventListener('focus', show, listener)
    }
    el.addEventListener('blur', hide, listener)
    el.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') hide()
      },
      listener,
    )

    cleanup.set(el, () => {
      events.abort()
      hide()
      if (state.title) el.setAttribute('title', state.title)
    })
  },
  updated(el, binding, vnode) {
    const state = states.get(el)
    if (state) {
      state.title = titleValue(el, binding, vnode)
      state.disabled =
        typeof binding.value === 'object' && binding.value?.disabled === true
      el.removeAttribute('title')
      if (activeTooltip.value?.id === state.id) {
        if (state.disabled || state.title.trim() === '') {
          hideTooltip(state)
        } else {
          activeTooltip.value = { ...state }
        }
      }
    }
  },
  beforeUnmount(el) {
    cleanup.get(el)?.()
    cleanup.delete(el)
    states.delete(el)
  },
}

const cleanup = new WeakMap<HTMLElement, () => void>()
