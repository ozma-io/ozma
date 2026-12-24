<template>
  <component :is="tagName" ref="root">
    <span
      ref="anchor"
      class="oz:contents"
      @click="onReferenceClick"
      @pointerover="onPointerEnter"
      @pointerout="onPointerLeave"
      @focusin="onFocusIn"
      @focusout="onFocusOut"
    >
      <slot name="reference" />
    </span>
    <Teleport :to="portalTarget ?? 'body'" :disabled="!appendToBody">
      <Transition
        :name="animationsEnabled ? transition : undefined"
        :css="animationsEnabled"
        :enter-active-class="enterActiveClass"
        :leave-active-class="leaveActiveClass"
      >
        <span
          v-show="open"
          ref="floating"
          class="ozma-popper-positioner oz:block oz:w-max"
          :class="rootClass"
          :style="floatingStyle"
          :data-placement="placement"
          @pointerover="onPointerEnter"
          @pointerout="onPointerLeave"
          @focusin="onFocusIn"
          @focusout="onFocusOut"
        >
          <slot>{{ content }}</slot>
          <span
            v-if="visibleArrow"
            ref="arrowElement"
            class="popper__arrow"
            :style="arrowStyle"
          />
        </span>
      </Transition>
    </Teleport>
  </component>
</template>

<script setup lang="ts">
import {
  arrow,
  autoPlacement,
  autoUpdate,
  computePosition,
  flip,
  hide,
  offset,
  shift,
  type Placement,
  type ReferenceElement,
} from '@floating-ui/dom'
import {
  computed,
  getCurrentInstance,
  inject,
  onBeforeUnmount,
  provide,
  ref,
  useTemplateRef,
  watch,
  type CSSProperties,
} from 'vue'
import {
  closeOverlayLayer,
  containsOverlayTarget,
  createOverlayLayer,
  isTopOverlayLayer,
  openOverlayLayer,
  overlayParent,
} from '@/components/modal/overlayLayers'

type Trigger = 'clickToOpen' | 'clickToToggle' | 'click' | 'hover' | 'focus'
interface PopperOptions {
  placement?: Placement | 'auto' | 'auto-start' | 'auto-end'
  positionFixed?: boolean
  modifiers?: {
    offset?: { offset?: string | number }
    flip?: { enabled?: boolean }
    preventOverflow?: {
      enabled?: boolean
      boundariesElement?: string | Element
      escapeWithReference?: boolean
      padding?: number
    }
    hide?: { enabled?: boolean }
    computeStyle?: { gpuAcceleration?: boolean }
  }
}

const props = withDefaults(
  defineProps<{
    tagName?: string
    trigger?: Trigger | null
    delayOnMouseOver?: number
    delayOnMouseOut?: number
    disabled?: boolean
    content?: string
    enterActiveClass?: string
    leaveActiveClass?: string
    boundariesSelector?: string
    reference?: ReferenceElement | null
    forceShow?: boolean
    dataValue?: unknown
    appendToBody?: boolean
    portalTarget?: HTMLElement | null
    visibleArrow?: boolean
    transition?: string
    stopPropagation?: boolean
    preventDefault?: boolean
    options?: PopperOptions
    rootClass?: string
  }>(),
  {
    tagName: 'span',
    trigger: 'hover',
    delayOnMouseOver: 0,
    delayOnMouseOut: 0,
    forceShow: undefined,
    appendToBody: true,
    visibleArrow: true,
  },
)

const emit = defineEmits<{
  show: [popper: typeof exposed]
  hide: [popper: typeof exposed]
  created: [popper: typeof exposed]
  escape: []
  'document-click': [popper: typeof exposed, event: MouseEvent]
}>()

const root = useTemplateRef<HTMLElement>('root')
const anchor = useTemplateRef<HTMLElement>('anchor')
const floating = useTemplateRef<HTMLElement>('floating')
const arrowElement = useTemplateRef<HTMLElement>('arrowElement')
const layer = createOverlayLayer(inject(overlayParent, undefined))
provide(overlayParent, layer)
const placement = ref<Placement>('bottom')
const positioned = ref(false)
let hasPosition = false
const coordinates = ref({ x: 0, y: 0 })
const arrowStyle = ref<CSSProperties>({})
const zIndex = ref(0)

const instance = getCurrentInstance()
const animationsEnabled = computed(() => {
  const settings =
    instance?.appContext.config.globalProperties.$store?.state.settings?.current
  const globalFlag = document.documentElement.getAttribute('data-ui-animations')
  if (globalFlag === 'off') return false
  if (globalFlag === 'on') return true
  return settings?.getEntry('ui_animations_enabled', Boolean, true) ?? true
})
const controlled = computed(() => props.forceShow !== undefined)
const localOpen = ref(false)
const open = computed(
  () => !props.disabled && (props.forceShow ?? localOpen.value),
)
const referenceElement = () =>
  props.reference ?? anchor.value?.firstElementChild
const strategy = computed(() =>
  props.appendToBody || props.options?.positionFixed ? 'fixed' : 'absolute',
)
const floatingStyle = computed<CSSProperties>(() => ({
  position: strategy.value,
  left: `${coordinates.value.x}px`,
  top: `${coordinates.value.y}px`,
  visibility: positioned.value ? undefined : 'hidden',
  zIndex: zIndex.value,
}))

let pendingUpdate = 0
async function updatePopper() {
  const reference = referenceElement()
  const element = floating.value
  if (!reference || !element || !open.value) return

  const updateId = ++pendingUpdate
  const modifiers = props.options?.modifiers
  const requestedPlacement = props.options?.placement ?? 'bottom'
  const automaticPlacement =
    requestedPlacement === 'auto' ||
    requestedPlacement === 'auto-start' ||
    requestedPlacement === 'auto-end'
  const boundariesElement = props.boundariesSelector
    ? document.querySelector(props.boundariesSelector)
    : modifiers?.preventOverflow?.boundariesElement
  const overflow = {
    padding: modifiers?.preventOverflow?.padding ?? 5,
    boundary:
      boundariesElement instanceof Element ? boundariesElement : undefined,
  }
  const rawOffset = modifiers?.offset?.offset ?? 0
  const [crossAxis, mainAxis] =
    typeof rawOffset === 'string'
      ? rawOffset.split(',').map(Number)
      : [rawOffset, 0]
  const {
    x,
    y,
    middlewareData,
    placement: nextPlacement,
  } = await computePosition(reference, element, {
    strategy: strategy.value,
    placement: automaticPlacement ? undefined : requestedPlacement,
    middleware: [
      offset({ crossAxis: crossAxis || 0, mainAxis: mainAxis || 0 }),
      automaticPlacement
        ? autoPlacement({
            ...overflow,
            alignment:
              requestedPlacement === 'auto-start'
                ? 'start'
                : requestedPlacement === 'auto-end'
                  ? 'end'
                  : undefined,
          })
        : modifiers?.flip?.enabled !== false && flip(overflow),
      modifiers?.preventOverflow?.enabled !== false &&
        !modifiers?.preventOverflow?.escapeWithReference &&
        shift(overflow),
      arrowElement.value && arrow({ element: arrowElement.value }),
      modifiers?.hide?.enabled !== false && hide(overflow),
    ],
  })

  if (updateId !== pendingUpdate || !open.value) return
  coordinates.value = { x, y }
  placement.value = nextPlacement
  const arrowPosition = middlewareData.arrow
  if (arrowPosition) {
    const side = nextPlacement.split('-')[0] as
      | 'top'
      | 'right'
      | 'bottom'
      | 'left'
    const opposite = {
      top: 'bottom',
      right: 'left',
      bottom: 'top',
      left: 'right',
    }[side]
    arrowStyle.value = {
      left: arrowPosition.x !== undefined ? `${arrowPosition.x}px` : undefined,
      top: arrowPosition.y !== undefined ? `${arrowPosition.y}px` : undefined,
      [opposite]: '-0.3rem',
    }
  }

  positioned.value = !middlewareData.hide?.referenceHidden
  if (!hasPosition) {
    hasPosition = true
    emit('created', exposed)
  }
}

function doShow() {
  if (!props.disabled) localOpen.value = true
}

function doClose() {
  localOpen.value = false
}

const exposed = {
  doShow,
  doClose,
  updatePopper,
  get popper() {
    return floating.value
  },
  get dataValue() {
    return props.dataValue
  },
}
defineExpose(exposed)

function onReferenceClick(event: MouseEvent) {
  if (
    controlled.value ||
    !['click', 'clickToOpen', 'clickToToggle'].includes(props.trigger ?? '')
  )
    return
  if (props.stopPropagation) event.stopPropagation()
  if (props.preventDefault) event.preventDefault()
  if (open.value && props.trigger !== 'clickToOpen') doClose()
  else doShow()
}

function isInside(target: EventTarget | null) {
  return (
    (target instanceof Node &&
      (root.value?.contains(target) || floating.value?.contains(target))) ||
    containsOverlayTarget(layer, target)
  )
}

let timer: ReturnType<typeof setTimeout> | undefined
function schedule(animation: () => void, delay: number) {
  clearTimeout(timer)
  if (delay > 0) timer = setTimeout(animation, delay)
  else animation()
}

function onPointerEnter() {
  if (!controlled.value && props.trigger === 'hover')
    schedule(doShow, props.delayOnMouseOver)
}

function onPointerLeave(event: PointerEvent) {
  if (
    !controlled.value &&
    props.trigger === 'hover' &&
    !isInside(event.relatedTarget)
  )
    schedule(doClose, props.delayOnMouseOut)
}

function onFocusIn() {
  if (!controlled.value && props.trigger === 'focus')
    schedule(doShow, props.delayOnMouseOver)
}

function onFocusOut(event: FocusEvent) {
  if (
    !controlled.value &&
    props.trigger === 'focus' &&
    !isInside(event.relatedTarget)
  )
    schedule(doClose, props.delayOnMouseOut)
}

function onDocumentClick(event: MouseEvent) {
  if (!open.value || isInside(event.target)) return
  const reference = referenceElement()
  if (
    reference instanceof Element &&
    event.target instanceof Node &&
    reference.contains(event.target)
  )
    return
  emit('document-click', exposed, event)
  if (!controlled.value) doClose()
}

function onDocumentKeyDown(event: KeyboardEvent) {
  if (
    event.key !== 'Escape' ||
    event.defaultPrevented ||
    !isTopOverlayLayer(layer)
  )
    return
  event.preventDefault()
  if (controlled.value) emit('escape')
  else doClose()
}

watch(
  open,
  (visible, wasVisible) => {
    if (visible) {
      hasPosition = false
      positioned.value = false
      zIndex.value = openOverlayLayer(layer)
      emit('show', exposed)
    } else if (wasVisible) {
      // The initial run is not a close: consumers treat `hide` as losing focus.
      pendingUpdate += 1
      closeOverlayLayer(layer)
      emit('hide', exposed)
    }
  },
  { immediate: true, flush: 'sync' },
)

watch(
  [
    open,
    floating,
    () => props.reference,
    () => props.options,
    () => props.portalTarget,
  ],
  ([visible, element], _previous, cleanup) => {
    if (!visible || !element) return
    const reference = referenceElement()
    if (!reference) return

    layer.element = element
    const stopPositioning = autoUpdate(reference, element, () => {
      void updatePopper()
    })
    // An autofocus popup can mount while the click that opened its editor is still bubbling.
    const clickRegistration = setTimeout(() => {
      document.addEventListener('click', onDocumentClick)
    }, 0)
    document.addEventListener('keydown', onDocumentKeyDown, true)
    cleanup(() => {
      clearTimeout(clickRegistration)
      stopPositioning()
      layer.element = undefined
      document.removeEventListener('click', onDocumentClick)
      document.removeEventListener('keydown', onDocumentKeyDown, true)
    })
  },
  { immediate: true, flush: 'post' },
)

onBeforeUnmount(() => {
  clearTimeout(timer)
  pendingUpdate += 1
  closeOverlayLayer(layer)
})
</script>

<style scoped>
.popper__arrow {
  position: absolute;
  rotate: 45deg;
  background: var(--default-backgroundColor);
  width: 0.6rem;
  height: 0.6rem;
}
</style>
