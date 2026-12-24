<template>
  <DialogWindow
    initially-open
    centered
    :title="popup.title"
    cancel-title="Close"
    :hide-footer="popup.buttons.length === 0"
    frame-class="glass-confirm-modal"
    shell-class="glass-confirm-dialog ui-popup-shell"
    content-class="glass-confirm-content"
    body-class="ui-popup-body"
    footer-class="glass-confirm-footer ui-popup-footer"
    @hidden="emit('choose', null)"
  >
    <p v-if="popup.subtitle" class="ui-popup-subtitle">{{ popup.subtitle }}</p>

    <dl v-if="popup.fields.length > 0" class="ui-popup-fields">
      <template v-for="(field, i) in popup.fields" :key="i">
        <dt>{{ field.label }}</dt>
        <dd>{{ field.value }}</dd>
      </template>
    </dl>

    <section
      v-for="(section, i) in popup.sections"
      :key="i"
      class="ui-popup-section"
    >
      <h6 v-if="section.title" class="ui-popup-section-title">
        {{ section.title }}
      </h6>
      <div class="ui-popup-choices">
        <UiButton
          v-for="(item, j) in section.items"
          :key="j"
          :variant="item.variant"
          class="ui-popup-choice"
          @click="emit('choose', item.link)"
        >
          <span class="ui-popup-choice-label">{{ item.label }}</span>
          <span v-if="item.hint" class="ui-popup-choice-hint">{{
            item.hint
          }}</span>
        </UiButton>
      </div>
    </section>

    <p v-if="popup.sections.length === 0 && popup.empty" class="ui-popup-empty">
      {{ popup.empty }}
    </p>

    <template #footer>
      <UiButton
        v-for="(button, i) in popup.buttons"
        :key="i"
        :variant="button.variant"
        @click="emit('choose', button.link)"
      >
        {{ button.label }}
      </UiButton>
    </template>
  </DialogWindow>
</template>

<script setup lang="ts">
import { UiButton } from '@/components/ui/controls'
import type { IPopup } from '@/popup'
import DialogWindow from './DialogWindow.vue'

defineProps<{
  popup: IPopup<unknown>
}>()

const emit = defineEmits<{
  choose: [link: unknown]
}>()
</script>

<style>
.ui-popup-shell {
  max-width: min(640px, calc(100vw - 1.5rem));
}

.ui-popup-body {
  padding: 1.25rem 1.5rem 1.5rem;
  max-height: min(70vh, 640px);
  overflow-y: auto;
  color: var(--text-primary, #212529);
}

.ui-popup-subtitle {
  margin: 0 0 1rem;
  font-weight: 600;
  font-size: 1.1rem;
}

.ui-popup-fields {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.35rem 1rem;
  margin: 0 0 1.25rem;
  border-radius: var(--radius-card, 0.5rem);
  background: var(--surface-inset, rgb(0 0 0 / 4%));
  padding: 0.75rem 1rem;
}

.ui-popup-fields dt {
  color: var(--text-muted, #6c757d);
  font-weight: 400;
}

.ui-popup-fields dd {
  margin: 0;
  font-weight: 600;
}

.ui-popup-section + .ui-popup-section {
  margin-top: 1rem;
}

.ui-popup-section-title {
  margin: 0 0 0.5rem;
  color: var(--text-secondary, #495057);
  font-weight: 600;
  font-size: 0.85rem;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.ui-popup-choices {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
  gap: 0.5rem;
}

.ui-popup-choice {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
  padding: 0.5rem 0.6rem;
  min-height: 3rem;
  line-height: 1.2;
}

.ui-popup-choice-label {
  font-weight: 600;
}

.ui-popup-choice-hint {
  opacity: 0.75;
  font-size: 0.8rem;
}

.ui-popup-empty {
  margin: 0;
  color: var(--text-muted, #6c757d);
}

.ui-popup-footer {
  flex-wrap: wrap;
  justify-content: flex-end;
}
</style>
