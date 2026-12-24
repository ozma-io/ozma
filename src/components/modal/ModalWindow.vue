<template>
  <ModalDialog
    v-bind="$attrs"
    :name="name"
    :data-window="key"
    @opened="onOpened"
    @closed="onClosed"
  >
    <template v-if="$slots['top-right']" #top-right>
      <slot name="top-right" />
    </template>
    <slot />
  </ModalDialog>
</template>

<script setup lang="ts">
import { onBeforeUnmount, useId } from 'vue'
import { useStore } from 'vuex'
import ModalDialog from './ModalDialog.vue'

defineOptions({ inheritAttrs: false })
defineProps<{ name: string }>()
const emit = defineEmits<{ opened: []; closed: [] }>()

const store = useStore()
const key = `modal-window-${useId()}`
let windowCreated = false

function onOpened() {
  if (!windowCreated) {
    store.commit('windows/createWindow', key)
    windowCreated = true
  }
  emit('opened')
}

function destroyWindow() {
  if (!windowCreated) return
  store.commit('windows/destroyWindow', key)
  windowCreated = false
}

function onClosed() {
  destroyWindow()
  emit('closed')
}

onBeforeUnmount(destroyWindow)
</script>
