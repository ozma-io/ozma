<template>
  <template v-if="mode === 'modal'">
    <TabbedModal :show="show" fullscreen @close="close">
      <div class="modal-slots">
        <div class="header">
          <div class="label">
            {{ $ustOrEmpty(label) }}
          </div>
        </div>
        <div class="modal-field-slot">
          <slot :mode="mode" :isOpen="true" />
        </div>
        <div class="modal-inner-slot">
          <slot name="inner" modal :autofocus="show" />
        </div>
      </div>
    </TabbedModal>

    <div class="input-field-wrapper" @click="emit('update:show', true)">
      <slot :mode="mode" :isOpen="false" />
    </div>
  </template>

  <Popper
    v-else
    ref="popup"
    trigger="clickToToggle"
    transition="ozma-popover"
    enter-active-class="ozma-popover-enter-active"
    leave-active-class="ozma-popover-leave-active"
    :visible-arrow="false"
    :options="popperOptions"
    :portal-target="popupHost"
    :force-show="show"
    @document-click="close"
    @escape="close"
  >
    <template #reference>
      <div class="input-field-wrapper" @click="emit('update:show', !show)">
        <slot :mode="mode" :isOpen="show" />
      </div>
    </template>
    <div ref="popupEl" class="popper popup" :style="popupStyle">
      <div class="popup-inner-slot">
        <slot name="inner" />
      </div>
      <div
        v-if="resizable"
        class="resize-handle"
        @pointerdown.prevent.stop="onResizeStart"
      />
    </div>
  </Popper>
</template>

<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  inject,
  onBeforeUnmount,
  ref,
  useTemplateRef,
  watch,
} from 'vue'
import Popper from '@/components/common/OzmaPopper.vue'
import TabbedModal from '@/components/modal/TabbedModal.vue'
import { modalPopupHost } from '@/components/modal/overlayLayers'
import type { UserString } from '@/state/translations'

const props = withDefaults(
  defineProps<{
    label?: UserString
    show?: boolean
    popperOptions?: InstanceType<typeof Popper>['$props']['options']
    popupMinWidth?: string
    popupMaxWidth?: string
    popupHeight?: string
    resizable?: boolean
  }>(),
  {
    popupMinWidth: '20rem',
    popupMaxWidth: '40rem',
    popupHeight: '19rem',
    resizable: true,
  },
)

const emit = defineEmits<{ 'update:show': [visible: boolean] }>()
const instance = getCurrentInstance()
const popupHost = inject(modalPopupHost, undefined)
const mode = computed(() => (instance?.proxy?.$isMobile ? 'modal' : 'popup'))
const popup = useTemplateRef<InstanceType<typeof Popper>>('popup')
const popupEl = useTemplateRef<HTMLElement>('popupEl')
const resizedWidth = ref<string>()
const resizedHeight = ref<string>()
const popupStyle = computed(() => ({
  height: resizedHeight.value ?? props.popupHeight,
  minWidth: props.popupMinWidth,
  maxWidth: props.popupMaxWidth,
  width: resizedWidth.value,
}))

let stopResize: (() => void) | undefined
function onResizeStart(event: PointerEvent) {
  const element = popupEl.value
  if (!element || event.button !== 0) return

  stopResize?.()
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  const initialWidth = element.offsetWidth
  const initialHeight = element.offsetHeight
  function move(next: PointerEvent) {
    resizedWidth.value = `${Math.max(0, initialWidth + next.clientX - event.clientX)}px`
    resizedHeight.value = `${Math.max(0, initialHeight + next.clientY - event.clientY)}px`
  }
  function stop() {
    handle.removeEventListener('pointermove', move)
    handle.removeEventListener('lostpointercapture', stop)
    if (handle.hasPointerCapture(event.pointerId))
      handle.releasePointerCapture(event.pointerId)
    stopResize = undefined
  }
  handle.addEventListener('pointermove', move)
  handle.addEventListener('lostpointercapture', stop)
  stopResize = stop
}

function close() {
  emit('update:show', false)
}

watch(
  () => props.show,
  (visible) => {
    if (visible) return
    stopResize?.()
    resizedWidth.value = undefined
    resizedHeight.value = undefined
  },
)
onBeforeUnmount(() => stopResize?.())
defineExpose({ updatePopper: () => popup.value?.updatePopper() })
</script>

<style lang="scss" scoped>
.modal-slots {
  display: flex;
  position: relative;
  flex-direction: column;
  justify-content: center;
  background-color: var(--default-backgroundColor);
  padding: 0.5rem;
  height: 100%;
}

.header {
  flex: 0 0 0%;
  margin-bottom: 0.5rem;
}

.modal-field-slot {
  flex: 0 0 auto;
  max-height: 20%; /* Euristic number to fit everything on mobiles with opened keyboard */
}

.modal-inner-slot {
  flex: 1 1;
  height: 0;
}

.popup {
  display: flex;
  position: relative;
  flex-direction: column;
  z-index: 1002;
  box-shadow: 0px 3px 12px 0px rgba(0, 0, 0, 0.08);
  border: 1px solid #efefef;
  border-radius: 0.5rem;
  width: max-content;
  max-height: 80vh;
  overflow: hidden;
  font-size: 1rem;

  .popup-inner-slot {
    flex: 1 1;
    min-height: 0;
    overflow: auto;
  }

  .resize-handle {
    position: absolute;
    right: 0;
    bottom: 0;
    cursor: nwse-resize;
    width: 16px;
    height: 16px;
    touch-action: none;

    &::after {
      position: absolute;
      right: 3px;
      bottom: 3px;
      border-right: 2px solid rgba(0, 0, 0, 0.2);
      border-bottom: 2px solid rgba(0, 0, 0, 0.2);
      width: 8px;
      height: 8px;
      content: '';
    }
  }
}

.label {
  overflow: hidden;
  font-size: 1.5rem;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.close-button-wrapper {
  display: flex;
  justify-content: flex-end;
  padding: 0.5rem;
}
</style>
