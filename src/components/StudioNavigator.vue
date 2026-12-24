<i18n>
{
  "en": {
    "open": "Go to a section",
    "search": "Search sections…",
    "search_actions": "Search sections or actions…",
    "loading": "Loading sections…",
    "empty": "No sections found",
    "close": "Close navigation",
    "undo": "Undo last saved change",
    "actions": "Actions"
  },
  "ru": {
    "open": "Перейти в раздел",
    "search": "Найти раздел…",
    "search_actions": "Найти раздел или действие…",
    "loading": "Загружаем разделы…",
    "empty": "Разделы не найдены",
    "close": "Закрыть навигацию",
    "undo": "Отменить последнее сохранённое изменение",
    "actions": "Действия"
  },
  "es": {
    "open": "Ir a una sección",
    "search": "Buscar secciones…",
    "search_actions": "Buscar secciones o acciones…",
    "loading": "Cargando secciones…",
    "empty": "No se encontraron secciones",
    "close": "Cerrar navegación",
    "undo": "Deshacer el último cambio guardado",
    "actions": "Acciones"
  }
}
</i18n>

<template>
  <button
    v-if="lastUndo"
    type="button"
    class="studio-navigator-trigger studio-undo-trigger"
    :aria-label="$t('undo').toString()"
    :title="$t('undo').toString()"
    aria-keyshortcuts="Meta+Z Control+Z"
    @click="undo"
  >
    <AppIcon name="undo" aria-hidden="true" />
  </button>
  <button
    type="button"
    class="studio-navigator-trigger"
    :aria-label="$t('open').toString()"
    aria-haspopup="dialog"
    aria-keyshortcuts="Meta+K Control+K"
    @click="show"
  >
    <AppIcon name="search" />
    <span>{{ $t('open') }}</span>
    <kbd aria-hidden="true">{{ shortcut }}</kbd>
  </button>

  <ModalDialog
    :name="id"
    :show="open"
    :label="$t('open').toString()"
    :shift-y="0"
    width="min(38rem, calc(100% - 2rem))"
    height="auto"
    focus-trap
    classes="studio-navigator"
    @before-close="close"
  >
    <div class="studio-nav-search">
      <AppIcon name="search" />
      <input
        v-model="search"
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded="true"
        :aria-controls="listId"
        :aria-activedescendant="items.length ? optionId(current) : undefined"
        :aria-label="$t(lastUndo ? 'search_actions' : 'search').toString()"
        :placeholder="$t(lastUndo ? 'search_actions' : 'search').toString()"
        @keydown="onSearchKeydown"
      />
      <button type="button" :aria-label="$t('close').toString()" @click="close">
        <AppIcon name="close" />
      </button>
    </div>
    <p v-if="!items.length" class="studio-nav-empty" role="status">
      {{ $t(loading ? 'loading' : 'empty') }}
    </p>
    <div
      :id="listId"
      class="studio-nav-results"
      role="listbox"
      :aria-label="$t('open').toString()"
    >
      <button
        v-for="(item, index) in items"
        :id="optionId(index)"
        :key="item.key"
        type="button"
        role="option"
        tabindex="-1"
        :aria-selected="index === current"
        @mousedown.prevent
        @mouseenter="current = index"
        @click="choose(index)"
      >
        <AppIcon :name="item.icon || 'arrow_forward'" />
        <span>{{ item.caption }}</span>
        <small>{{ item.category }}</small>
      </button>
    </div>
  </ModalDialog>
</template>

<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  onMounted,
  onUnmounted,
  ref,
  useId,
  watch,
} from 'vue'
import { useStore } from 'vuex'
import type { IBrandBarTab } from '@/state/main_menu'
import { linkHandler, type ILinkHandlerParams } from '@/links'
import ModalDialog from '@/components/modal/ModalDialog.vue'
import type { IStagingState } from '@/state/staging_changes'
import { studioUndoOwner } from '@/state/studio_undo_owner'

const props = defineProps<{
  tabs: IBrandBarTab[]
  activeTabIndex: number | null
  loading: boolean
}>()

const emit = defineEmits<{
  goto: [target: Parameters<NonNullable<ILinkHandlerParams['goto']>>[0]]
}>()

const instance = getCurrentInstance()!.proxy!
const id = useId()
const listId = `${id}-sections`
const optionId = (index: number) => `${listId}-${index}`
const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
const open = ref(false)
const search = ref('')
const current = ref(0)
const store = useStore<{ staging: IStagingState }>()
const lastUndo = computed(() => {
  const owner = studioUndoOwner(store.state)
  return store.state.staging.studioUndoHistory.find(
    (entry) => entry.owner === owner,
  )
})

function undo() {
  if (lastUndo.value)
    void store.dispatch('staging/undoStudioUpdate', lastUndo.value.id)
}

function searchable(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

const entries = computed(() => {
  const groups = props.tabs.map((tab, index) => ({ tab, index }))
  const active = groups.findIndex(({ index }) => index === props.activeTabIndex)
  if (active > 0) groups.unshift(...groups.splice(active, 1))
  return groups.flatMap(({ tab, index }) => {
    const category = instance.$ustOrEmpty(tab.name)
    const links = tab.directLink
      ? [{ name: tab.name, link: tab.directLink, icon: undefined }]
      : tab.entries
    return links.flatMap(({ name, link, icon }, indexInTab) => {
      if (link.type !== 'query' || link.target === 'blank') return []
      const caption = instance.$ustOrEmpty(name)
      if (!caption.trim()) return []
      return [
        {
          key: `${index}-${indexInTab}`,
          caption,
          category: tab.directLink ? '' : category,
          link,
          icon,
        },
      ]
    })
  })
})

const items = computed(() => {
  const term = search.value.trim()
  const words = searchable(term).split(/\s+/)
  const undoEntry =
    term && lastUndo.value
      ? [
          {
            key: 'undo',
            caption: instance.$t('undo').toString(),
            category: instance.$t('actions').toString(),
            icon: 'undo',
            link: null,
          },
        ]
      : []
  return [...undoEntry, ...entries.value]
    .filter(({ caption, category }) => {
      const text = searchable(`${caption} ${category}`)
      return words.every((word) => text.includes(word))
    })
    .slice(0, 12)
})

watch(items, () => {
  current.value = 0
})

function show() {
  search.value = ''
  current.value = 0
  open.value = true
}

function close() {
  open.value = false
}

function move(step: number) {
  const total = items.value.length
  if (total === 0) return
  current.value = (current.value + step + total) % total
  document
    .getElementById(optionId(current.value))
    ?.scrollIntoView({ block: 'nearest' })
}

function onSearchKeydown(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    move(event.key === 'ArrowDown' ? 1 : -1)
  } else if (event.key === 'Enter') {
    event.preventDefault()
    choose(current.value)
  }
}

function choose(index: number) {
  const item = items.value[index]
  if (!item) return
  close()
  if (!item.link) {
    undo()
    return
  }
  void linkHandler(item.link, {
    goto: (target) => emit('goto', target),
  }).handler()
}

function onShortcut(event: KeyboardEvent) {
  if (
    lastUndo.value &&
    !event.defaultPrevented &&
    !event.isComposing &&
    !event.repeat &&
    !event.shiftKey &&
    !event.altKey &&
    (event.metaKey || event.ctrlKey) &&
    (event.code === 'KeyZ' || event.key.toLowerCase() === 'z') &&
    !(
      event.target instanceof HTMLElement &&
      (event.target.isContentEditable ||
        event.target.matches('input, textarea, select'))
    ) &&
    !document.querySelector('[role="alertdialog"]')
  ) {
    event.preventDefault()
    undo()
    return
  }
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.repeat ||
    event.altKey ||
    event.shiftKey ||
    (!event.metaKey && !event.ctrlKey) ||
    (event.code !== 'KeyK' && event.key.toLowerCase() !== 'k') ||
    (!open.value && document.querySelector('.vm--modal, [role="alertdialog"]'))
  )
    return

  event.preventDefault()
  if (open.value) close()
  else show()
}

onMounted(() => document.addEventListener('keydown', onShortcut))
onUnmounted(() => document.removeEventListener('keydown', onShortcut))
</script>
