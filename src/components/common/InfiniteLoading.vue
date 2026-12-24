<template>
  <div ref="sentinel" class="infinite-loading-container">
    <template v-if="status === 'loading'">
      <slot name="spinner">
        <span class="ui-spinner ui-spinner--sm" role="status" />
      </slot>
    </template>
    <slot v-else-if="status === 'error'" name="error" :retry="reset" />
    <slot v-else-if="status === 'complete' && !hasLoaded" name="no-results" />
    <slot v-else-if="status === 'complete'" name="no-more" />
  </div>
</template>

<script lang="ts">
export interface StateChanger {
  loaded(): void
  complete(): void
  error(): void
  reset(): void
}

export interface InfiniteLoader {
  stateChanger: StateChanger
}
</script>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    identifier?: unknown
    distance?: number
    forceUseInfiniteWrapper?: boolean
    spinner?: string
  }>(),
  { distance: 100 },
)
const emit = defineEmits<{ infinite: [state: StateChanger] }>()
const sentinel = ref<HTMLElement>()
const status = ref<'idle' | 'loading' | 'complete' | 'error'>('idle')
const hasLoaded = ref(false)
let generation = 0
let observer: IntersectionObserver | undefined
let scrollRoot: Element | null = null

function findRoot(element: HTMLElement) {
  if (props.forceUseInfiniteWrapper) {
    const wrapper = element.closest('[infinite-wrapper="true"]')
    if (wrapper) return wrapper
  }
  for (
    let parent = element.parentElement;
    parent;
    parent = parent.parentElement
  ) {
    if (/auto|scroll|overlay/.test(getComputedStyle(parent).overflowY))
      return parent
  }
  return null
}

function checkDistance() {
  const element = sentinel.value
  if (
    !element?.isConnected ||
    !element.getClientRects().length ||
    status.value !== 'idle'
  )
    return
  const target = element.getBoundingClientRect()
  const root = scrollRoot?.getBoundingClientRect()
  if (
    target.top > (root?.bottom ?? window.innerHeight) + props.distance ||
    target.bottom < (root?.top ?? 0)
  )
    return

  const current = ++generation
  status.value = 'loading'
  emit('infinite', {
    loaded() {
      if (current !== generation) return
      hasLoaded.value = true
      status.value = 'idle'
      void nextTick(checkDistance)
    },
    complete() {
      if (current === generation) status.value = 'complete'
    },
    error() {
      if (current === generation) status.value = 'error'
    },
    reset,
  })
}

function reset() {
  generation += 1
  status.value = 'idle'
  hasLoaded.value = false
  void nextTick(checkDistance)
}

const stateChanger: InfiniteLoader['stateChanger'] = {
  loaded() {
    hasLoaded.value = true
  },
  complete() {
    status.value = 'complete'
  },
  error() {
    status.value = 'error'
  },
  reset,
}

defineExpose({ stateChanger })
onMounted(() => {
  const element = sentinel.value
  if (!element) return
  scrollRoot = findRoot(element)
  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) checkDistance()
    },
    { root: scrollRoot, rootMargin: `0px 0px ${props.distance}px 0px` },
  )
  observer.observe(element)
})
onBeforeUnmount(() => {
  generation += 1
  observer?.disconnect()
})
watch(() => props.identifier, reset)
</script>
