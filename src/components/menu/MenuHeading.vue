<template>
  <component :is="`h${headingLevel}`">
    <slot />
  </component>
</template>

<script lang="ts">
import * as R from 'ramda'
import { toNative, Vue, Component, Prop } from 'vue-facing-decorator'

@Component
export class MenuHeading extends Vue {
  @Prop({ type: Number, default: 1 }) level!: number

  get headingLevel(): number {
    return R.clamp(1, 6, this.level + 1)
  }
}

export default toNative(MenuHeading)
</script>
