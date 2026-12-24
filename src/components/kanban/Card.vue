<template>
  <div
    :class="[
      variantClassName,
      'kanbanCard-variant',
      'kanbanCard-local-variant',
      'card-container',
    ]"
    :style="variantVariables"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { toNative, Vue, Component, Prop } from 'vue-facing-decorator'

import type { ColorVariantAttribute } from '@/utils_colors'
import {
  getColorVariantAttributeClassName,
  getColorVariantAttributeVariables,
} from '@/utils_colors'

@Component
export class KanbanCard extends Vue {
  // FIXME: Again, specific to our usage of kanban. Can we move this logic to a slot?
  @Prop({ type: String }) backgroundColor!: string | undefined
  @Prop({ type: Object }) colorVariantAttribute!: ColorVariantAttribute

  get cardStyle() {
    return {
      backgroundColor: this.backgroundColor,
    }
  }

  get variantClassName(): string | null {
    return getColorVariantAttributeClassName(this.colorVariantAttribute)
  }

  get variantVariables(): Record<string, string> | null {
    return getColorVariantAttributeVariables(this.colorVariantAttribute)
  }
}

export default toNative(KanbanCard)
</script>

<style lang="scss" scoped>
@include variant-to-local('kanbanCard');

.card-container {
  display: block;
  margin-bottom: 0.5rem;
  border-radius: 0.5rem;
  background-color: var(--kanbanCard-backgroundDarker1Color);
  min-height: 3.6rem;
  color: var(--kanbanCard-foregroundColor);
  user-select: none;
}

@media screen and (max-width: 700px) {
  .card-container {
    width: unset;
    max-width: 50vw;
    user-select: none;
  }
}

@media screen and (max-width: 490px) {
  .card-container {
    max-width: 80vw;
  }
}
</style>
