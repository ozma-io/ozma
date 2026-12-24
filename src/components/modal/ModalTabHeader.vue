<template>
  <div
    :class="[
      'modal__tab_header oz:items-center!',
      {
        selected: isActive,
        only_tab: onlyTab,
        'is-mobile': $isMobile,
      },
    ]"
    :data-window="windowKey"
    @click="emit('tab-click')"
  >
    <slot name="header" />
    <ButtonItem v-if="!onlyTab" :button="closeButton" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useStore } from 'vuex'
import ButtonItem from '@/components/buttons/ButtonItem.vue'
import type { Button } from '@/components/buttons/buttons'
import { interfaceButtonVariant } from '@/utils_colors'
import type { WindowKey } from '@/state/windows'

const props = defineProps<{
  isActive?: boolean
  onlyTab?: boolean
  windowKey: WindowKey
}>()
const emit = defineEmits<{ 'tab-click': []; 'tab-close': [] }>()
const store = useStore()
const key = props.windowKey
store.commit('windows/createWindow', key)
onMounted(() => {
  if (props.isActive) store.commit('windows/activateWindow', key)
})
onUnmounted(() => store.commit('windows/destroyWindow', key))

const closeButton = computed<Button>(() => ({
  type: 'callback',
  icon: 'close',
  variant: interfaceButtonVariant,
  callback: () => emit('tab-close'),
}))
</script>

<style lang="scss" scoped>
.nested-menu {
  width: 100%;
}

.modal__tab_header {
  display: flex;
  flex: 1 1 auto;
  width: 100%;
  overflow-x: hidden;

  &.is-mobile {
    min-width: 80%;
  }
}

.modal__tab_header_title {
  margin-right: auto;
  overflow: hidden;
  font-weight: 600;
  font-size: 1.25em;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:focus {
    outline: none;
  }
}

.modal__tab_header.selected,
.modal__tab_header:hover {
  cursor: pointer;
  border-color: var(--MainBorderColor);
}

.modal__tab_header.only_tab {
  cursor: grab;
  border-color: transparent;
  background-color: var(--default-backgroundColor);
}

.modal__tab_header:not(.only_tab) {
  cursor: grab;

  &:not(.selected) {
    cursor: pointer;
    background-color: var(--default-backgroundDarker1Color, #eaeaea);

    :deep(.button-element),
    :deep(.filters-button),
    :deep(.search-wrapper) {
      display: none !important;
    }
  }

  &:not(:first-child):not(.selected) {
    border-left: 1px solid var(--MainBorderColor);
  }
}

.modal__tab_close_button {
  float: right;
  visibility: hidden;
  cursor: pointer;
  border: none;
  background: none;
  line-height: 1.25em;
}

.modal__tab_header.selected > .modal__tab_close_button,
.modal__tab_header:hover > .modal__tab_close_button {
  visibility: visible;
  cursor: pointer;
}

.modal__tab_header.only_tab > .modal__tab_close_button {
  display: none;
}
</style>
