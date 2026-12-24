<template>
  <DialogRoot :open="open" @update:open="open = $event">
    <DialogPortal>
      <div
        v-if="open"
        class="ui-dialog-layer oz:fixed oz:inset-0 oz:pointer-events-none"
        :style="{ zIndex }"
      >
        <DialogOverlay class="ui-dialog-backdrop oz:pointer-events-auto" />
        <div
          v-bind="$attrs"
          :id="id"
          class="ui-dialog-frame oz:pointer-events-none"
          :class="frameClass"
        >
          <div
            ref="dialog"
            class="ui-dialog-shell"
            :class="[shellClass, { 'ui-dialog-shell--centered': centered }]"
          >
            <DialogContent
              class="ui-dialog-content oz:pointer-events-auto"
              :class="contentClass"
              @close-auto-focus="restoreFocus"
              @pointer-down-outside="canDismiss"
              @escape-key-down="
                !isTopOverlayLayer(layer) && $event.preventDefault()
              "
            >
              <div v-if="title" class="ui-dialog-header">
                <DialogTitle class="ui-dialog-title" as="h5">{{
                  title
                }}</DialogTitle>
                <button
                  type="button"
                  class="ui-dialog-close"
                  :aria-label="cancelTitle"
                  @click="hide"
                >
                  ×
                </button>
              </div>
              <DialogTitle v-else class="oz:sr-only!">{{
                okTitle
              }}</DialogTitle>

              <DialogDescription
                as="div"
                class="ui-dialog-body"
                :class="bodyClass"
              >
                <slot />
              </DialogDescription>
              <div
                v-if="!hideFooter"
                class="ui-dialog-footer"
                :class="footerClass"
              >
                <slot name="footer" :cancel="cancel" :ok="ok" :hide="hide">
                  <UiButton
                    v-if="!okOnly"
                    :variant="cancelVariant"
                    @click="cancel"
                  >
                    {{ cancelTitle }}
                  </UiButton>
                  <UiButton :variant="okVariant" @click="ok">{{
                    okTitle
                  }}</UiButton>
                </slot>
              </div>
            </DialogContent>
          </div>
        </div>
      </div>
    </DialogPortal>
  </DialogRoot>
</template>

<script setup lang="ts">
import { inject, onBeforeUnmount, provide, ref, watch } from 'vue'
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'
import {
  closeOverlayLayer,
  containsOverlayTarget,
  createOverlayLayer,
  isTopOverlayLayer,
  openOverlayLayer,
  overlayParent,
} from '../../modal/overlayLayers'
import { UiButton } from '@/components/ui/controls'
import { registerDialog, type DialogOptions } from './services'

defineOptions({ inheritAttrs: false })

interface Props extends DialogOptions {
  id?: string
  hideFooter?: boolean
  okOnly?: boolean
  initiallyOpen?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  okTitle: 'OK',
  cancelTitle: 'Cancel',
  okVariant: 'primary',
  cancelVariant: 'secondary',
})

const emit = defineEmits<{
  ok: []
  cancel: []
  hidden: []
}>()

const open = ref(props.initiallyOpen)
const layer = createOverlayLayer(inject(overlayParent, undefined))
provide(overlayParent, layer)
const dialog = ref<HTMLElement | null>(null)
const zIndex = ref(0)
let returnFocus = props.initiallyOpen ? focusedElement() : undefined

function focusedElement() {
  return document.activeElement instanceof HTMLElement
    ? document.activeElement
    : undefined
}

function show() {
  if (open.value) return

  returnFocus = focusedElement()
  open.value = true
}

function hide() {
  open.value = false
}

function ok() {
  emit('ok')
  hide()
}

function cancel() {
  emit('cancel')
  hide()
}

function restoreFocus(event: Event) {
  if (!returnFocus?.isConnected) return

  event.preventDefault()
  returnFocus.focus({ preventScroll: true })
}

function canDismiss(event: CustomEvent<{ originalEvent: PointerEvent }>) {
  if (
    !isTopOverlayLayer(layer) ||
    containsOverlayTarget(layer, event.detail.originalEvent.target)
  ) {
    event.preventDefault()
  }
}

watch(
  open,
  (visible) => {
    if (visible) {
      zIndex.value = openOverlayLayer(layer)
    } else {
      closeOverlayLayer(layer)
    }
  },
  { immediate: true, flush: 'sync' },
)

watch(
  dialog,
  (node) => {
    layer.element = node ?? undefined
  },
  { flush: 'post' },
)

onBeforeUnmount(() => closeOverlayLayer(layer))

watch(
  () => props.id,
  (id, _previous, onCleanup) => {
    if (id) onCleanup(registerDialog(id, { show, hide }))
  },
  { immediate: true },
)

watch(
  open,
  (visible) => {
    if (!visible) emit('hidden')
  },
  { flush: 'post' },
)

defineExpose({ show, hide })
</script>
