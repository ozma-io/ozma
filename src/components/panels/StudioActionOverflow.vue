<template>
  <OzmaPopper
    class="studio-action-overflow buttons-panel"
    :force-show="open"
    :append-to-body="!inOverlay || Boolean(popupHost)"
    :portal-target="popupHost"
    :visible-arrow="false"
    :options="{ placement: 'bottom-end', positionFixed: true }"
    @created="focusFirstAction"
    @document-click="close(false)"
    @escape="closeOnEscape"
  >
    <template #reference>
      <UiButton
        ref="trigger"
        type="button"
        class="studio-action-overflow__trigger"
        :aria-label="label"
        :title="label"
        :aria-expanded="open"
        :aria-controls="open ? panelId : undefined"
        @click="open = !open"
        @keydown.enter.stop
        @keydown.space.stop
      >
        <AppIcon name="more_horiz" aria-hidden="true" />
      </UiButton>
    </template>
    <div
      v-if="open"
      :id="panelId"
      ref="panel"
      class="studio-action-overflow__panel"
      role="group"
      :aria-label="label"
      tabindex="-1"
    >
      <ButtonList
        :buttons="actions"
        @button-click="onAction"
        @goto="emit('goto', $event)"
      />
    </div>
  </OzmaPopper>
</template>

<script setup lang="ts">
import { inject, nextTick, ref, useId, useTemplateRef } from 'vue'
import type { Button, IButton } from '@/components/buttons/buttons'
import ButtonList from '@/components/buttons/ButtonList.vue'
import OzmaPopper from '@/components/common/OzmaPopper.vue'
import { modalPopupHost, overlayParent } from '@/components/modal/overlayLayers'
import type { ILinkHandlerParams } from '@/links'

defineProps<{ actions: Button[]; label: string }>()
const emit = defineEmits<{
  goto: [Parameters<NonNullable<ILinkHandlerParams['goto']>>[0]]
}>()
const panelId = useId()
// A modal keeps keyboard focus inside its own DOM tree, but the header
// around the trigger clips the panel, so it moves to the modal's popup host.
const inOverlay = Boolean(inject(overlayParent, undefined))
const popupHost = inject(modalPopupHost, undefined)
const open = ref(false)
const trigger = useTemplateRef<{ $el: HTMLElement }>('trigger')
const panel = useTemplateRef<HTMLElement>('panel')

const focusFirstAction = async () => {
  await nextTick()
  const first = panel.value?.querySelector<HTMLElement>(
    'a[href]:not(:has([disabled])), button:not(:disabled):not([tabindex="-1"])',
  )
  const target = first ?? panel.value
  target?.focus({ preventScroll: true })
}

const close = async (restoreFocus: boolean) => {
  open.value = false
  if (!restoreFocus) return
  await nextTick()
  if (document.activeElement === document.body)
    trigger.value?.$el?.focus({ preventScroll: true })
}

const closeOnEscape = () => {
  trigger.value?.$el?.focus({ preventScroll: true })
  open.value = false
}

const onAction = (button: IButton) => {
  if (!button.keepButtonGroupOpened) void close(true)
}
</script>

<style scoped lang="scss">
.studio-action-overflow__panel {
  box-shadow: var(--studio-panel-shadow);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-card);
  min-width: min(11rem, calc(100vw - 16px));
  max-width: min(22rem, calc(100vw - 16px));

  :deep(.ui-list-item) {
    white-space: normal;
    overflow-wrap: anywhere;
  }
}
</style>
