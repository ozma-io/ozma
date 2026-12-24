<template>
  <ModalDialog
    show
    class="inline-field-sheet-modal"
    :name="headingId"
    :label="label"
    width="100%"
    height="auto"
    :shift-x="0"
    :shift-y="0"
    focus-trap
    @before-close="onBeforeClose"
  >
    <section
      class="inline-field-sheet"
      :aria-labelledby="headingId"
      @keydown.capture="$emit('editor-keydown', $event)"
      @keyup.esc.stop="$emit('cancel')"
    >
      <h2 :id="headingId">{{ label }}</h2>
      <div class="inline-field-sheet-body">
        <slot :autofocus="true" />
        <div v-if="error" class="inline-field-sheet-error" role="alert">
          {{ error }}
        </div>
      </div>
      <footer class="inline-field-sheet-actions">
        <UiButton variant="outline-primary" @click="$emit('cancel')">
          {{ cancelLabel }}
        </UiButton>
        <UiButton variant="primary" @click="$emit('accept')">
          {{ applyLabel }}
        </UiButton>
      </footer>
    </section>
  </ModalDialog>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import ModalDialog from '@/components/modal/ModalDialog.vue'

defineProps<{
  label: string
  applyLabel: string
  cancelLabel: string
  error?: string | null
}>()

const emit = defineEmits<{
  accept: []
  cancel: []
  'editor-keydown': [event: KeyboardEvent]
}>()

const headingId = useId()

function onBeforeClose(event: { cancel: () => void }) {
  event.cancel()
  emit('cancel')
}
</script>

<style lang="scss" scoped>
.inline-field-sheet-modal > :deep(.vm--modal) {
  top: auto !important;
  bottom: 0;
  left: 0 !important;
  border-radius: 12px 12px 0 0 !important;
  background: var(--surface-card, var(--default-backgroundColor)) !important;
  width: 100% !important;
  max-height: 90dvh;
  color: var(--text-primary, var(--default-foregroundColor));
}

.inline-field-sheet {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 16px max(16px, env(safe-area-inset-bottom));
  max-height: 90dvh;

  &::before {
    align-self: center;
    border-radius: 4px;
    background: var(--border-strong, var(--border-subtle));
    width: 36px;
    height: 4px;
    content: '';
  }

  h2 {
    margin: 0;
    color: var(--text-muted, var(--default-foregroundColor));
    font-weight: 500;
    font-size: 13px;
    line-height: 1.35;
  }
}

.inline-field-sheet-body {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}

.inline-field-sheet-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  flex: 0 0 auto;
  gap: 8px;

  ::v-deep .ui-button {
    min-height: 44px;
    font-size: 13px;
  }
}

.inline-field-sheet-error {
  padding-top: 0.25rem;
  color: var(--danger, var(--FailColor));
  font-size: 0.75rem;
}
</style>
