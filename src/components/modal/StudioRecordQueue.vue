<i18n>
{
  "en": {
    "page": "Records on the page",
    "selection": "Selected records",
    "position": "{current} of {total}",
    "previous": "Previous record",
    "next": "Next record"
  },
  "ru": {
    "page": "Записи на странице",
    "selection": "Выбранные записи",
    "position": "{current} из {total}",
    "previous": "Предыдущая запись",
    "next": "Следующая запись"
  },
  "es": {
    "page": "Registros en la página",
    "selection": "Registros seleccionados",
    "position": "{current} de {total}",
    "previous": "Registro anterior",
    "next": "Registro siguiente"
  }
}
</i18n>

<template>
  <div ref="group" class="studio-record-queue" role="group" :aria-label="label">
    <button
      type="button"
      :aria-label="t('previous')"
      :title="t('previous')"
      aria-keyshortcuts="Alt+ArrowUp"
      :aria-disabled="!canMove(-1)"
      @click="move(-1)"
    >
      <AppIcon name="chevron_left" aria-hidden="true" />
    </button>
    <span :title="label" role="status" aria-atomic="true">
      {{ t('position', { current: position + 1, total: count }) }}
    </span>
    <button
      type="button"
      :aria-label="t('next')"
      :title="t('next')"
      aria-keyshortcuts="Alt+ArrowDown"
      :aria-disabled="!canMove(1)"
      @click="move(1)"
    >
      <AppIcon name="chevron_right" aria-hidden="true" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { isTopOverlayLayer, overlayParent } from './overlayLayers'

const props = defineProps<{
  position: number
  count: number
  selection: boolean
  busy: boolean
}>()
const emit = defineEmits<{ move: [step: -1 | 1] }>()
const { t } = useI18n({ useScope: 'local' })
const label = computed(() => t(props.selection ? 'selection' : 'page'))
const group = ref<HTMLElement>()
const layer = inject(overlayParent)

const canMove = (step: -1 | 1) =>
  !props.busy &&
  props.position + step >= 0 &&
  props.position + step < props.count

function move(step: -1 | 1) {
  if (canMove(step)) emit('move', step)
}

function onKey(event: KeyboardEvent) {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.repeat ||
    !event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    props.busy ||
    (layer && !isTopOverlayLayer(layer)) ||
    !(event.target instanceof HTMLElement) ||
    event.target.closest('input, textarea, select, [contenteditable="true"]') ||
    !group.value?.closest('.modal__tab_header.selected') ||
    !group.value.closest('.vm--modal')?.contains(event.target)
  ) {
    return
  }
  if (event.key === 'ArrowUp' && canMove(-1)) {
    event.preventDefault()
    emit('move', -1)
  } else if (event.key === 'ArrowDown' && canMove(1)) {
    event.preventDefault()
    emit('move', 1)
  }
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<style lang="scss" scoped>
.studio-record-queue {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 3px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-button);
  background: var(--surface-inset);
  padding-inline: 2px;
  color: var(--text-secondary);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;

  button {
    display: grid;
    place-items: center;
    border-radius: var(--radius-button);
    width: 26px;
    height: 26px;
    color: var(--studio-accent);

    &[aria-disabled='true'] {
      opacity: 0.4;
      cursor: default;
    }

    &[aria-disabled='false']:where(:hover, :focus-visible) {
      background: var(--accent-tint);
    }

    &:focus-visible {
      outline: 2px solid var(--border-focus);
    }

    .material-icons {
      font-size: 16px;
    }
  }

  @media (pointer: coarse) {
    button {
      width: 34px;
      height: 34px;
    }
  }
}
</style>
