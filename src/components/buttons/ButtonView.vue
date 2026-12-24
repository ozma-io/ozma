<template>
  <!-- Cathing `contextmenu` event there for context menu in tables, it doesn't work in other places, don't know why -->
  <UiListItem
    v-if="listItem"
    class="ui-list-item--action"
    :variant="listItemVariant"
    :disabled="button.disabled"
    @click="$emit('click')"
    @contextmenu.capture.stop.prevent
  >
    <ButtonContent :button="button" :phantom-icon="phantomIcon" list-item />
  </UiListItem>

  <UiButton
    v-else
    v-tooltip.hover.d1000.noninteractive.viewport
    :class="[
      variantClassName,
      'button-local-variant',
      alignRight ? '' : 'oz:flex! oz:justify-center!',
      buttonClass,
    ]"
    :style="variantVariables"
    variant="light"
    :title="
      button.tooltip !== undefined
        ? $ustOrEmpty(button.tooltip)
        : button.caption
          ? $ustOrEmpty(button.caption)
          : undefined
    "
    :disabled="button.disabled"
    :tabindex="tabindex"
    @click="$emit('click')"
  >
    <ButtonContent :button="button" />
  </UiButton>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'
import type { Button } from '@/components/buttons/buttons'
import ButtonContent from '@/components/buttons/ButtonContent.vue'
import {
  getColorVariantAttributeClassName,
  getColorVariantAttributeVariables,
} from '@/utils_colors'

@Component({
  emits: ['click'],
  components: {
    ButtonContent,
  },
})
export class ButtonView extends Vue {
  @Prop({ type: Object, required: true }) button!: Button
  @Prop({ type: Boolean, default: false }) listItem!: boolean
  @Prop({ type: Boolean, default: false }) phantomIcon!: boolean
  @Prop({ type: Boolean, default: false }) alignRight!: boolean
  @Prop({ type: Number }) tabindex!: number

  get buttonClass() {
    return !this.button.caption
      ? 'button-only-icon'
      : this.button.icon
        ? 'button-icon-caption'
        : 'button-only-caption'
  }

  get variantClassName(): string | null {
    return getColorVariantAttributeClassName(this.button.variant)
  }

  // TODO: support our variants for list item.
  get listItemVariant(): string {
    return this.button.variant.type === 'existing'
      ? this.button.variant.className
      : 'light'
  }

  get variantVariables(): Record<string, string> | null {
    return getColorVariantAttributeVariables(this.button.variant)
  }
}

export default toNative(ButtonView)
</script>

<style lang="scss" scoped>
@include variant-to-local('button');

.ui-list-item {
  cursor: pointer;
  text-align: left;
}
</style>
