<i18n>
{
  "en": { "sections": "Sections", "jump": "Jump to a section" },
  "ru": { "sections": "Разделы", "jump": "Перейти к разделу" },
  "es": { "sections": "Secciones", "jump": "Ir a una sección" }
}
</i18n>

<template>
  <OzmaPopper
    class="studio-form-outline"
    :force-show="open"
    :append-to-body="!inOverlay"
    :visible-arrow="false"
    :options="{ placement: 'bottom-start', positionFixed: true }"
    @created="focusFirstSection"
    @document-click="open = false"
    @escape="closeOnEscape"
  >
    <template #reference>
      <button
        ref="trigger"
        class="studio-form-outline__trigger"
        type="button"
        :aria-expanded="open"
        :aria-controls="open ? panelId : undefined"
        @click="open = !open"
        @keydown.enter.stop.prevent="open = !open"
        @keydown.space.stop
      >
        <AppIcon name="toc" aria-hidden="true" />
        {{ t('sections') }}
      </button>
    </template>
    <nav
      v-if="open"
      :id="panelId"
      ref="panel"
      class="studio-form-outline__panel"
      :aria-label="t('jump')"
    >
      <ul>
        <li v-for="section in sections" :key="section.key">
          <button
            type="button"
            @click="pick(section.key)"
            @keydown.enter.stop.prevent="pick(section.key)"
            @keydown.space.stop
          >
            {{ section.title }}
          </button>
        </li>
      </ul>
    </nav>
  </OzmaPopper>
</template>

<script setup lang="ts">
import { inject, nextTick, ref, useId, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import OzmaPopper from '@/components/common/OzmaPopper.vue'
import { overlayParent } from '@/components/modal/overlayLayers'

defineProps<{ sections: { key: string; title: string }[] }>()
const emit = defineEmits<{ jump: [key: string] }>()
const { t } = useI18n()
const open = ref(false)
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const panel = useTemplateRef<HTMLElement>('panel')
const panelId = useId()
const inOverlay = Boolean(inject(overlayParent, undefined))

async function focusFirstSection() {
  await nextTick()
  panel.value?.querySelector('button')?.focus({ preventScroll: true })
}

function closeOnEscape() {
  trigger.value?.focus({ preventScroll: true })
  open.value = false
}

function pick(key: string) {
  open.value = false
  emit('jump', key)
}
</script>

<style lang="scss" scoped>
.studio-form-outline__trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-input);
  background: var(--surface-inset);
  padding: 0 7px;
  min-height: 26px;
  color: var(--text-secondary);
  font: inherit;
  font-weight: 600;
  white-space: nowrap;

  &:hover,
  &[aria-expanded='true'] {
    border-color: var(--border-default);
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  &:focus-visible {
    outline: 2px solid var(--border-focus);
    outline-offset: 2px;
  }

  .material-icons {
    font-size: 16px;
  }

  @media (pointer: coarse) {
    min-height: 44px;
  }
}

.studio-form-outline__panel {
  box-shadow: var(--studio-panel-shadow);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-card);
  padding: 4px;
  width: min(19rem, calc(100vw - 16px));
  max-height: min(60vh, 24rem);
  overflow-y: auto;

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  button {
    border: 0;
    border-radius: var(--radius-input);
    background: transparent;
    padding: 7px 9px;
    width: 100%;
    min-height: 32px;
    color: var(--text-primary);
    text-align: start;
    overflow-wrap: anywhere;

    &:hover,
    &:focus-visible {
      background: var(--surface-hover);
    }

    &:focus-visible {
      outline: 2px solid var(--border-focus);
      outline-offset: -2px;
    }

    @media (pointer: coarse) {
      min-height: 44px;
    }
  }
}
</style>
