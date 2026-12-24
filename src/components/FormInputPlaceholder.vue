<template>
  <UiSkeleton class="placeholder" type="input" />
</template>

<script lang="ts">
import { toNative, Component, Vue } from 'vue-facing-decorator'

@Component
export class FormInputPlaceholder extends Vue {}

export default toNative(FormInputPlaceholder)
</script>

<style lang="scss" scoped>
.placeholder {
  border-color: var(--cell-borderColor);
  height: 100%;
  min-height: 30px;
}
</style>
