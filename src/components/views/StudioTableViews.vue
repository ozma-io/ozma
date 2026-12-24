<i18n>
{
  "en": {
    "views": "Views",
    "saved_views": "Saved views",
    "density": "Row density",
    "comfortable": "Comfortable",
    "compact": "Compact",
    "name": "View name",
    "save": "Save new view",
    "update": "Update current view",
    "delete": "Delete current view",
    "duplicate": "A view with this name already exists.",
    "storage_error": "Could not save views in this browser.",
    "apply_error": "Could not apply this view."
  },
  "ru": {
    "views": "Виды",
    "saved_views": "Сохранённые виды",
    "density": "Плотность строк",
    "comfortable": "Обычная",
    "compact": "Компактная",
    "name": "Название вида",
    "save": "Сохранить новый вид",
    "update": "Обновить текущий вид",
    "delete": "Удалить текущий вид",
    "duplicate": "Вид с таким названием уже существует.",
    "storage_error": "Не удалось сохранить виды в этом браузере.",
    "apply_error": "Не удалось применить вид."
  },
  "es": {
    "views": "Vistas",
    "saved_views": "Vistas guardadas",
    "density": "Densidad de filas",
    "comfortable": "Cómoda",
    "compact": "Compacta",
    "name": "Nombre de la vista",
    "save": "Guardar vista nueva",
    "update": "Actualizar vista actual",
    "delete": "Eliminar vista actual",
    "duplicate": "Ya existe una vista con este nombre.",
    "storage_error": "No se pudieron guardar las vistas en este navegador.",
    "apply_error": "No se pudo aplicar la vista."
  }
}
</i18n>

<template>
  <Popper
    class="editorial-table-columns studio-table-views"
    :append-to-body="false"
    :visible-arrow="false"
    :force-show="open"
    :options="{
      placement: 'bottom-end',
      positionFixed: true,
      modifiers: {
        offset: { offset: '0, 6' },
        preventOverflow: { padding: 12 },
      },
    }"
    @document-click="open = false"
    @escape="close"
  >
    <template #reference>
      <UiButton
        ref="toggle"
        type="button"
        class="dropdown-toggle dropdown-toggle-no-caret"
        variant="outline-secondary"
        :aria-expanded="open"
        :aria-controls="panelId"
        :title="activeName || undefined"
        @click="open = !open"
      >
        <AppIcon name="view_list" aria-hidden="true" />
        <span class="studio-table-views__label">{{
          activeName || t('views')
        }}</span>
        <AppIcon name="expand_more" aria-hidden="true" />
      </UiButton>
    </template>

    <div
      :id="panelId"
      class="dropdown-menu show studio-table-views__panel"
      style="position: static"
    >
      <ul
        v-if="views.length"
        :aria-label="t('saved_views')"
        class="studio-table-views__list"
      >
        <li v-for="view in views" :key="view.name">
          <button
            class="studio-table-views__item"
            type="button"
            :aria-current="view.name === activeName ? 'true' : undefined"
            :disabled="busy"
            @click="apply(view)"
          >
            {{ view.name }}
            <AppIcon
              v-if="view.name === activeName"
              name="check"
              aria-hidden="true"
            />
          </button>
        </li>
      </ul>

      <label class="studio-table-views__field">
        {{ t('density') }}
        <select v-model="density" :disabled="busy">
          <option
            v-for="option in studioTableDensities"
            :key="option"
            :value="option"
          >
            {{ t(option) }}
          </option>
        </select>
      </label>

      <form class="studio-table-views__form" @submit.prevent="saveNew">
        <label class="studio-table-views__field">
          {{ t('name') }}
          <input
            v-model="name"
            type="text"
            :maxlength="studioViewNameLimit"
            :disabled="busy"
          />
        </label>
        <UiButton
          type="submit"
          variant="outline-secondary"
          :disabled="busy || !name.trim()"
        >
          {{ t('save') }}
        </UiButton>
      </form>
      <div v-if="activeName" class="studio-table-views__actions">
        <UiButton
          type="button"
          variant="outline-secondary"
          :disabled="busy"
          @click="update"
        >
          {{ t('update') }}
        </UiButton>
        <UiButton
          type="button"
          variant="outline-danger"
          :disabled="busy"
          @click="remove"
        >
          {{ t('delete') }}
        </UiButton>
      </div>
      <p v-if="error" class="studio-table-views__error" role="alert">
        {{ t(error) }}
      </p>
    </div>
  </Popper>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import Popper from '@/components/common/OzmaPopper.vue'
import {
  readStudioTableViews,
  studioTableDensities,
  studioViewNameLimit,
  writeStudioTableViews,
  type StudioTableDensity,
  type StudioTableSnapshot,
  type StudioTableView,
} from './studio_table_views'

const props = defineProps<{
  storageKey: string
  takeSnapshot: () => StudioTableSnapshot
  applyView: (snapshot: StudioTableSnapshot) => Promise<boolean>
}>()
const density = defineModel<StudioTableDensity>('density', { required: true })

const { t } = useI18n({ useScope: 'local' })
const panelId = useId()
const getStorage = () => window.localStorage
const views = ref(readStudioTableViews(getStorage, props.storageKey))
const toggle = ref<{ $el: HTMLElement }>()
const name = ref('')
const activeName = ref('')
const open = ref(false)
const busy = ref(false)
const error = ref<'apply_error' | 'duplicate' | 'storage_error' | ''>('')

const refresh = () => {
  views.value = readStudioTableViews(getStorage, props.storageKey)
  if (!views.value.some((view) => view.name === activeName.value)) {
    activeName.value = ''
  }
}

const onStorage = (event: StorageEvent) => {
  if (event.key === null || event.key === props.storageKey) refresh()
}

onMounted(() => window.addEventListener('storage', onStorage))
onUnmounted(() => window.removeEventListener('storage', onStorage))

const close = () => {
  open.value = false
  error.value = ''
  toggle.value?.$el.focus()
}

const persist = (next: StudioTableView[]) => {
  if (!writeStudioTableViews(getStorage, props.storageKey, next)) {
    error.value = 'storage_error'
    return false
  }
  views.value = next
  error.value = ''
  return true
}

const saveNew = () => {
  const trimmedName = name.value.trim()
  if (!trimmedName || busy.value) return
  refresh()
  if (views.value.some((view) => view.name === trimmedName)) {
    error.value = 'duplicate'
    return
  }
  if (
    persist([
      ...views.value,
      { name: trimmedName, snapshot: props.takeSnapshot() },
    ])
  ) {
    activeName.value = trimmedName
    name.value = ''
    close()
  }
}

const apply = async (view: StudioTableView) => {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    if (await props.applyView(view.snapshot)) {
      activeName.value = view.name
      close()
    } else {
      error.value = 'apply_error'
    }
  } catch {
    error.value = 'apply_error'
  } finally {
    busy.value = false
  }
}

const update = () => {
  refresh()
  if (!activeName.value) return
  const snapshot = props.takeSnapshot()
  if (
    persist(
      views.value.map((view) =>
        view.name === activeName.value ? { ...view, snapshot } : view,
      ),
    )
  ) {
    close()
  }
}

const remove = () => {
  refresh()
  if (!activeName.value) return
  if (persist(views.value.filter((view) => view.name !== activeName.value))) {
    activeName.value = ''
    close()
  }
}
</script>

<style lang="scss" scoped>
:global(.editorial-table-columns-target:has(.studio-table-views)) {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.studio-table-views {
  flex-shrink: 0;
}

.studio-table-views__label {
  max-inline-size: 12ch;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.studio-table-views__panel {
  display: grid;
  gap: 10px;
  padding: 12px;
  inline-size: min(19rem, calc(100vw - 24px));
  color: var(--text-primary);
}

.studio-table-views__list {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  max-block-size: 11rem;
  overflow: auto;
  list-style: none;
}

.studio-table-views__item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  border: 0;
  border-radius: var(--radius-input, 6px);
  background: transparent;
  padding: 6px 8px;
  inline-size: 100%;
  color: inherit;
  text-align: start;
  overflow-wrap: anywhere;

  &:hover,
  &[aria-current='true'] {
    background: var(--surface-hover);
  }
}

.studio-table-views__field,
.studio-table-views__form {
  display: grid;
  gap: 4px;
  margin: 0;
}

.studio-table-views__field :is(input, select) {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-input, 6px);
  background: var(--surface-inset);
  padding: 5px 7px;
  min-inline-size: 0;
  color: inherit;
}

.studio-table-views__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.studio-table-views__error {
  margin: 0;
  color: var(--text-danger, var(--text-primary));
}
</style>
