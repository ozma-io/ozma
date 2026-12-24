<i18n>
{
  "en": {
    "selected": "Selected: {n}",
    "actions": "Selection actions",
    "clear": "Clear selection"
  },
  "ru": {
    "selected": "Выбрано: {n}",
    "actions": "Действия с выбранными строками",
    "clear": "Снять выделение"
  },
  "es": {
    "selected": "Seleccionadas: {n}",
    "actions": "Acciones de selección",
    "clear": "Borrar selección"
  }
}
</i18n>

<template>
  <span class="oz:sr-only" role="status" aria-atomic="true">
    {{ count > 0 ? $t('selected', { n: count }) : '' }}
  </span>
  <div
    v-if="count > 0"
    class="studio-selection-bar"
    role="group"
    :aria-label="$t('actions')"
  >
    <span class="studio-selection-count" aria-hidden="true">
      {{ $t('selected', { n: count }) }}
    </span>
    <UiButton
      class="studio-selection-clear"
      variant="outline-secondary"
      size="sm"
      :aria-label="$t('clear')"
      :title="$t('clear')"
      @click="$emit('clear')"
    >
      <AppIcon name="close" />
    </UiButton>
    <ButtonsPanel
      v-if="buttons.length > 0"
      class="studio-selection-actions"
      :buttons="buttons"
      @goto="$emit('goto', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import type { Button } from '@/components/buttons/buttons'
import ButtonsPanel from '@/components/panels/ButtonsPanel.vue'
import type { ILinkHandlerParams } from '@/links'

defineProps<{ count: number; buttons: Button[] }>()

defineEmits<{
  clear: []
  goto: [target: Parameters<NonNullable<ILinkHandlerParams['goto']>>[0]]
}>()
</script>

<style lang="scss" scoped>
.studio-selection-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  margin-block-start: 6px;
  border: 1px solid var(--studio-rule);
  border-radius: var(--radius-card);
  background: var(--surface-card);
  padding: 5px 8px;
  max-block-size: 40dvh;
  overflow: auto;
  color: var(--text-primary);
}

.studio-selection-count {
  padding-inline-start: 4px;
  color: var(--studio-accent);
  font-weight: 650;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.studio-selection-clear {
  flex: 0 0 auto;
  border-color: transparent;
  min-inline-size: 32px;
  min-block-size: 32px;
}

.studio-selection-actions {
  flex: 1 1 auto;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;

  :deep(.button-element) {
    flex-grow: 0;
  }

  :deep(.ui-button) {
    min-block-size: 32px;
    white-space: normal;
    overflow-wrap: anywhere;
  }
}

@media (pointer: coarse) {
  .studio-selection-clear {
    min-inline-size: 44px;
    min-block-size: 44px;
  }

  .studio-selection-actions :deep(.ui-button) {
    min-block-size: 44px;
  }
}
</style>
