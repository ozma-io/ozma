<template>
  <DialogWindow
    v-for="currentMessage in visibleMessages"
    :key="currentMessage.id"
    v-bind="currentMessage.options"
    initially-open
    :ok-only="!currentMessage.confirm"
    @ok="finishMessageBox(currentMessage, true)"
    @cancel="finishMessageBox(currentMessage, false)"
    @hidden="finishMessageBox(currentMessage, null)"
  >
    {{ currentMessage.message }}
  </DialogWindow>

  <PopupWindow
    v-for="box in visiblePopups"
    :key="box.id"
    :popup="box.popup"
    @choose="finishPopup(box, $event)"
  />

  <ToastProvider :duration="5000">
    <ToastRoot
      v-for="item in toasts"
      :id="item.options.id"
      :key="item.key"
      as="div"
      class="ui-toast"
      :class="[
        item.options.toastClass,
        item.options.variant && `ui-toast--${item.options.variant}`,
        { 'ui-toast--solid': item.options.solid },
      ]"
      :duration="
        item.options.noAutoHide ? Infinity : item.options.autoHideDelay
      "
      @update:open="!$event && dismissToast(item.key)"
    >
      <div v-if="item.options.title" class="ui-toast-header">
        <ToastTitle as="strong" class="oz:me-auto">{{
          item.options.title
        }}</ToastTitle>
        <ToastClose type="button" class="ui-toast-close" aria-label="Close"
          >×</ToastClose
        >
      </div>
      <div class="ui-toast-row">
        <ToastDescription as="div" class="ui-toast-body">{{
          item.message
        }}</ToastDescription>
        <ToastAction
          v-if="item.options.action"
          type="button"
          class="ui-toast-action"
          :alt-text="item.options.action.label"
          @click="item.options.action.handler()"
        >
          {{ item.options.action.label }}
        </ToastAction>
        <ToastClose
          v-if="!item.options.title"
          type="button"
          class="ui-toast-close"
          aria-label="Close"
          >×</ToastClose
        >
      </div>
    </ToastRoot>
    <!-- Top right, below the header row: in the very corner toasts covered the
         header buttons of modal windows, the close button included. -->
    <ToastViewport
      as="div"
      class="ui-toast-viewport oz:fixed oz:end-4 oz:top-20 oz:m-0 oz:flex oz:w-87.5 oz:max-w-[calc(100vw-1rem)] oz:flex-col oz:gap-2 oz:p-0"
    />
  </ToastProvider>

  <TooltipProvider>
    <TooltipRoot
      v-if="activeTooltip"
      :key="activeTooltip.id"
      :open="true"
      disable-hoverable-content
      @update:open="!$event && hideTooltip()"
    >
      <TooltipPortal>
        <TooltipContent
          class="ui-tooltip"
          :side="activeTooltip.side"
          :side-offset="4"
          :collision-padding="8"
          :reference="activeTooltip.target"
        >
          <span :id="activeTooltip.id" class="ui-tooltip-body oz:block">{{
            activeTooltip.title
          }}</span>
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </TooltipProvider>
</template>

<script setup lang="ts">
import {
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastRoot,
  ToastTitle,
  ToastViewport,
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
} from 'reka-ui'
import { computed } from 'vue'
import DialogWindow from './DialogWindow.vue'
import PopupWindow from './PopupWindow.vue'
import {
  dismissToast,
  finishMessageBox,
  finishPopup,
  messageBoxes,
  popupBoxes,
  toasts,
} from './services'
import { activeTooltip, hideTooltip } from './tooltip'
import './styles.css'

const visibleMessages = computed(() => messageBoxes.slice(0, 1))
const visiblePopups = computed(() => popupBoxes.slice(0, 1))
</script>

<style scoped>
.ui-toast-action {
  display: inline-flex;
  flex: none;
  align-items: center;
  cursor: pointer;
  border: 1px solid var(--border-default, rgb(0 0 0 / 15%));
  border-radius: var(--radius-button);
  padding: 4px 9px;
  min-height: 30px;
  color: var(--accent-500, #0d6efd);
  font-weight: 600;
}

.ui-toast-action:focus-visible {
  outline: 2px solid var(--border-focus);
}
</style>
