<i18n>
{
  "en": {
    "title": "Table shortcuts",
    "next": "Next row",
    "previous": "Previous row",
    "open": "Open focused record",
    "select": "Toggle row selection",
    "back": "Close record and return to row",
    "space": "Space",
    "close": "Close"
  },
  "ru": {
    "title": "Клавиатурные сочетания таблицы",
    "next": "Следующая строка",
    "previous": "Предыдущая строка",
    "open": "Открыть запись в фокусе",
    "select": "Отметить или снять отметку строки",
    "back": "Закрыть запись и вернуться к строке",
    "space": "Пробел",
    "close": "Закрыть"
  },
  "es": {
    "title": "Atajos de la tabla",
    "next": "Fila siguiente",
    "previous": "Fila anterior",
    "open": "Abrir el registro enfocado",
    "select": "Alternar selección de fila",
    "back": "Cerrar el registro y volver a la fila",
    "space": "Espacio",
    "close": "Cerrar"
  }
}
</i18n>

<template>
  <ModalWindow
    :name="name"
    :show="open"
    :label="t('title')"
    width="min(368px, calc(100% - 24px))"
    height="auto"
    max-height="calc(100% - 24px)"
    focus-trap
    scrollable
    @before-close="open = false"
  >
    <section class="table-shortcuts">
      <header class="table-shortcuts__header">
        <h2>{{ t('title') }}</h2>
        <button
          type="button"
          class="table-shortcuts__close"
          :aria-label="t('close')"
          @click="open = false"
        >
          <AppIcon name="close" aria-hidden="true" />
        </button>
      </header>
      <dl>
        <div>
          <dt>{{ t('next') }}</dt>
          <dd><kbd>J</kbd> <kbd>↓</kbd></dd>
        </div>
        <div>
          <dt>{{ t('previous') }}</dt>
          <dd><kbd>K</kbd> <kbd>↑</kbd></dd>
        </div>
        <div>
          <dt>{{ t('open') }}</dt>
          <dd><kbd>Enter</kbd></dd>
        </div>
        <div v-if="canSelect">
          <dt>{{ t('select') }}</dt>
          <dd>
            <kbd>{{ t('space') }}</kbd>
          </dd>
        </div>
        <div>
          <dt>{{ t('back') }}</dt>
          <dd><kbd>Esc</kbd></dd>
        </div>
      </dl>
    </section>
  </ModalWindow>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'
import ModalWindow from '@/components/modal/ModalWindow.vue'

defineProps<{ canSelect: boolean }>()
const open = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const name = `studio-table-shortcuts-${useId()}`
</script>

<style scoped lang="scss">
.table-shortcuts {
  padding: 14px 16px;
  color: var(--text-primary);
  font-size: 13px;

  h2 {
    margin: 0;
    font-weight: 600;
    font-size: 14px;
    line-height: 1.3;
  }

  dl {
    display: grid;
    gap: 9px;
    margin: 12px 0 0;
  }

  dl > div {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }

  dd {
    display: flex;
    gap: 4px;
    margin: 0;
  }

  kbd {
    flex-shrink: 0;
    border: 1px solid var(--border-subtle);
    border-radius: 5px;
    background: var(--surface-inset);
    padding: 1px 5px;
    min-width: 22px;
    min-height: 20px;
    color: var(--text-secondary);
    font-size: 11px;
    text-align: center;
  }
}

.table-shortcuts__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.table-shortcuts__close {
  display: grid;
  flex: 0 0 26px;
  place-items: center;
  border: 0;
  border-radius: 6px;
  background: transparent;
  padding: 0;
  width: 26px;
  height: 26px;
  color: var(--text-secondary);

  &:hover {
    background: var(--surface-inset);
  }

  &:focus-visible {
    outline: 2px solid var(--border-focus);
  }
}
</style>
