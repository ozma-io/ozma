<i18n>
  {
    "en": {
      "close": "Close",
      "click_anywhere": "You can click anywhere outside of modal window to close it",
      "drawer_width": "Form width",
      "drawer_size": "Form size"
    },
    "ru": {
      "close": "Закрыть",
      "click_anywhere": "Для закрытия модального окна можно нажать в любое место за его пределами",
      "drawer_width": "Ширина формы",
      "drawer_size": "Размер формы"
    },
    "es": {
      "close": "Cerrar",
      "click_anywhere": "Puede hacer clic en cualquier lugar fuera de la ventana modal para cerrarla",
      "drawer_width": "Ancho del formulario",
      "drawer_size": "Tamaño del formulario"
    }
  }
</i18n>

<template>
  <ModalDialog
    :show="show"
    :overlay-blur-enabled="shouldBlurOverlay"
    class="tabbed-modal"
    :class="{
      'studio-record-drawer': studioDrawer,
      'studio-record-motion': studioDrawer && uiAnimationsEnabled,
      'studio-modal-pending':
        studioTabModal && activeTab?.pending && !studioDrawer,
    }"
    :right-panel="studioDrawer"
    :panel-resize-label="$t('drawer_width').toString()"
    :panel-size-label="$t('drawer_size').toString()"
    :label="activeTab?.title"
    :focus-trap="studioTabModal"
    :width="modalWidth"
    :height="modalHeight"
    :min-width="$isMobile || studioDrawer ? undefined : minWidth"
    :min-height="100"
    :shift-y="0"
    :name="uid"
    :transition="modalTransition"
    :overlay-transition="modalOverlayTransition"
    :resizable="!$isMobile"
    :draggable="$isMobile ? false : '.tab-headers'"
    @before-close="beforeClose"
    @opened="onOpened"
    @closed="onClosed"
  >
    <template #top-right>
      <button
        v-if="$isMobile"
        type="button"
        :aria-label="$t('close').toString()"
        class="mobile-close-button-wrapper"
        @click="emit('close')"
      >
        <AppIcon name="close" />
      </button>
      <button
        v-else
        v-tooltip.hover.d1000.left.noninteractive="{
          title: $t('click_anywhere').toString(),
        }"
        type="button"
        :aria-label="$t('close').toString()"
        class="desktop-close-button-wrapper"
        @click="emit('close')"
      >
        <AppIcon name="close" />
      </button>
    </template>

    <div v-if="displayedTabs" class="header oz:flex! oz:items-center!">
      <div :class="['tab-headers', { 'is-mobile': $isMobile }]">
        <ModalTabHeader
          v-for="(tab, index) in displayedTabs"
          :key="tab.key"
          :is-active="index === selectedTab"
          :window-key="tab.key"
          :only-tab="displayedTabs.length === 1"
          @tab-click="switchTab(index)"
          @tab-close="emit('tab-close', index)"
        >
          <template #header>
            <ModalContent :render-content="tab.header" />
          </template>
        </ModalTabHeader>
      </div>
    </div>

    <div
      v-if="displayedTabs"
      :class="[
        'content',
        {
          fullscreen: fullscreen || $isMobile,
          'is-mobile': $isMobile,
        },
      ]"
    >
      <div
        v-for="(tab, index) in displayedTabs"
        v-show="index === selectedTab"
        :key="tab.key"
        :data-window="tab.key"
        :class="['tab-content', { 'is-mobile': $isMobile }]"
      >
        <ModalContent :render-content="tab.content" />
      </div>
    </div>
    <div
      v-else
      :data-window="uid"
      :class="[
        'content',
        {
          fullscreen: fullscreen || $isMobile,
          'is-mobile': $isMobile,
        },
      ]"
    >
      <slot />
    </div>
  </ModalDialog>
</template>

<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  onBeforeUnmount,
  ref,
  shallowRef,
  useId,
  watch,
} from 'vue'
import { useStore } from 'vuex'
import type { CurrentSettings } from '@/state/settings'
import type { IThemeRef } from '@/utils_colors'
import { isEditorialStudio } from '@/utils/glass2'
import ModalContent from './ModalContent'
import ModalDialog from './ModalDialog.vue'
import ModalTabHeader from './ModalTabHeader.vue'
import type { IModalTab } from './types'

const props = withDefaults(
  defineProps<{
    modalTabs?: IModalTab[]
    show?: boolean
    fullscreen?: boolean
    overlayBlurEnabled?: boolean
    width?: string
    minWidth?: number
    height?: string
  }>(),
  {
    show: true,
    overlayBlurEnabled: true,
    minWidth: 200,
  },
)

const emit = defineEmits<{
  close: []
  'tab-close': [index: number]
  'go-back': []
  opened: []
  closed: []
}>()

const uid = `tabbed-modal-${useId()}`
const instance = getCurrentInstance()
const store = useStore<{
  settings: { current: CurrentSettings; currentThemeRef: IThemeRef | null }
  windows: { stack: string[] }
}>()
const isMobile = computed(() => instance?.proxy?.$isMobile ?? false)
const displayedTabs = shallowRef(props.modalTabs)
const hasTabs = computed(() => displayedTabs.value !== undefined)
const selectedKey = ref(props.modalTabs?.[0]?.key)
const selectedTab = computed(() => {
  const index =
    displayedTabs.value?.findIndex((tab) => tab.key === selectedKey.value) ?? -1
  return Math.max(index, 0)
})
const activeTab = computed(() => displayedTabs.value?.[selectedTab.value])
// Reka switches content trees when modal mode changes. Keep the mode stable as the view loads.
const studioTabModal = computed(
  () =>
    hasTabs.value && isEditorialStudio(store.state.settings.currentThemeRef),
)
const studioDrawer = computed(
  () =>
    studioTabModal.value &&
    !props.fullscreen &&
    activeTab.value?.record === true,
)
const shouldBlurOverlay = computed(
  () => activeTab.value?.overlayBlurEnabled ?? props.overlayBlurEnabled,
)

watch(
  () => [props.show, props.modalTabs] as const,
  ([show, tabs]) => {
    if (!show) return
    const existingKeys = new Set(displayedTabs.value?.map((tab) => tab.key))
    const autofocus = tabs
      ?.filter((tab) => tab.autofocus && !existingKeys.has(tab.key))
      .at(-1)
    const existing = tabs?.find((tab) => tab.key === selectedKey.value)
    const fallback = tabs?.[Math.min(selectedTab.value, tabs.length - 1)]
    displayedTabs.value = tabs
    selectedKey.value = (autofocus ?? existing ?? fallback)?.key
  },
)
watch(
  activeTab,
  (tab) => {
    if (tab && store.state.windows.stack.includes(tab.key)) {
      store.commit('windows/activateWindow', tab.key)
    }
  },
  { flush: 'post' },
)

function switchTab(index: number) {
  selectedKey.value = displayedTabs.value?.[index]?.key
}

function beforeClose(event: { cancel(): void }) {
  if (!props.show) return
  event.cancel()
  emit('close')
}

const modalWidth = computed(() => {
  if (!isMobile.value) return props.fullscreen ? '100%' : props.width
  return props.fullscreen && window.innerWidth > 512 ? '512px' : '100%'
})
const modalHeight = computed(() =>
  props.fullscreen || isMobile.value ? '100%' : props.height,
)
const uiAnimationsEnabled = computed(() =>
  store.state.settings.current.getEntry('ui_animations_enabled', Boolean, true),
)
const modalTransition = computed(() =>
  uiAnimationsEnabled.value
    ? studioDrawer.value
      ? 'studio-record'
      : 'tabbed-modal-transition'
    : 'tabbed-modal-transition-noop',
)
const modalOverlayTransition = computed(() =>
  uiAnimationsEnabled.value
    ? 'tabbed-modal-overlay-transition'
    : 'tabbed-modal-overlay-transition-noop',
)
let windowCreated = false

function onOpened() {
  if (!hasTabs.value && !windowCreated) {
    store.commit('windows/createWindow', uid)
    windowCreated = true
  }
  emit('opened')
}

function destroyWindow() {
  if (!windowCreated) return
  store.commit('windows/destroyWindow', uid)
  windowCreated = false
}

function onClosed() {
  displayedTabs.value = props.modalTabs
  selectedKey.value = props.modalTabs?.[0]?.key
  destroyWindow()
  emit('closed')
}

onBeforeUnmount(destroyWindow)
</script>

<style lang="scss" scoped>
.mobile-close-button-wrapper {
  position: fixed;
  top: 0.25rem;
  right: 0.25rem;
  border: 0;
  border-radius: 10rem;
  background-color: var(--default-backgroundDarker1Color);
  padding: 0.15rem;
  line-height: 0;
}

.desktop-close-button-wrapper {
  cursor: pointer;
  margin: 0.5rem;
  border: 0;
  border-radius: 10rem;
  background-color: var(--default-backgroundDarker1Color);
  padding: 0.5rem;
  line-height: 0;
}

.header {
  border-bottom: 1px solid var(--userview-background-color);
  border-top-right-radius: inherit;
  border-top-left-radius: inherit;
  overflow: hidden;
}

.tab-headers {
  display: flex;
  flex-direction: row;
  width: 100%;
  overflow-x: hidden;
  user-select: none;

  &.is-mobile {
    overflow: auto;
  }
}

.content {
  height: 100%;
  overflow: auto;
}

.fullscreen {
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.tabbed-modal > :deep(.vm--modal) {
  display: flex;
  flex-grow: 1;
  flex-flow: column nowrap;
  backface-visibility: hidden;
  animation: none !important;
  will-change: opacity, transform;
  margin-top: 38px;
  box-shadow: 0 20px 60px -2px var(--default-shadowColor);
  border-radius: 1rem;
  background-color: var(--default-backgroundColor);
  max-height: calc(100% - 38px - 2rem);
  color: var(--MainTextColor);

  @include mobile {
    max-height: calc(100% - 38px);
  }
}

.tabbed-modal :deep(.input-modal-content) {
  animation: none !important;
}

.tab-content {
  height: 100%;

  &.is-mobile {
    height: 100%;
  }
}

.tabbed-modal {
  :deep(.tabbed-modal-overlay-transition-enter-active) {
    transition: opacity 0.22s ease-out;
  }

  :deep(.tabbed-modal-overlay-transition-leave-active) {
    transition: opacity 0.2s ease-in;
  }

  :deep(.tabbed-modal-overlay-transition-enter-from),
  :deep(.tabbed-modal-overlay-transition-leave-to) {
    opacity: 0;
  }

  :deep(.tabbed-modal-transition-enter-active) {
    transform-origin: center top;
    transition:
      opacity 0.24s ease,
      transform 0.24s cubic-bezier(0.16, 1, 0.3, 1);
  }

  :deep(.tabbed-modal-transition-leave-active) {
    transition: opacity 0.2s ease-in;
  }

  :deep(.tabbed-modal-transition-enter-from) {
    transform: translateY(0.5rem) scale(0.992);
    opacity: 0;
  }

  :deep(.tabbed-modal-transition-leave-to) {
    opacity: 0;
  }
}
</style>
