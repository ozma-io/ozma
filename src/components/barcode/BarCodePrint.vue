<template>
  <div class="barcode">
    <svg v-show="valid" ref="barcode" role="img" :aria-label="content" />
    <span v-if="!valid">Can not print Barcode!</span>
  </div>
</template>

<script setup lang="ts">
import { ref, watchPostEffect } from 'vue'
import JsBarcode from 'jsbarcode'

const props = withDefaults(
  defineProps<{ content?: string; format?: string }>(),
  { content: '', format: 'CODE128' },
)

const barcode = ref<SVGSVGElement | null>(null)
const valid = ref(false)

watchPostEffect(() => {
  if (!barcode.value || !props.content) {
    valid.value = false
    return
  }

  try {
    JsBarcode(barcode.value, props.content, { format: props.format })
    valid.value = true
  } catch {
    valid.value = false
  }
})
</script>

<style lang="scss" scoped>
.barcode {
  border: 1px solid var(--cell-borderColor);
  border-radius: 0.5rem;
  overflow: hidden;
}
</style>
