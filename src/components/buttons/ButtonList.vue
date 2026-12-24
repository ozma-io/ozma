<template>
  <UiList>
    <template v-for="(button, index) in buttons" :key="index">
      <div v-if="button.type === 'divider'" class="button-divider">
        <div class="divider-top" />
        <div class="divider-bottom" />
      </div>
      <ButtonGroup
        v-else-if="button.type === 'button-group'"
        :button="button"
        list-item
        @goto="$emit('goto', $event)"
        @button-click="onClick"
      />
      <ButtonItem
        v-else
        class="oz:flex! oz:no-underline!"
        :button="button"
        list-item
        :list-item-has-right-margin="someButtonHasIcon"
        @goto="$emit('goto', $event)"
        @button-click="onClick"
      />
    </template>
  </UiList>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'

import type { Button, IButton } from '@/components/buttons/buttons'
import ButtonItem from '@/components/buttons/ButtonItem.vue'

@Component({
  emits: ['button-click', 'goto'],
  components: {
    ButtonItem,
  },
})
export class ButtonList extends Vue {
  @Prop({ type: Array, required: true }) buttons!: Button[]
  @Prop({ type: Boolean, default: false }) listItem!: boolean

  onClick(button: IButton) {
    this.$emit('button-click', button)
  }

  get someButtonHasIcon() {
    return this.buttons.some((button) => button.icon)
  }
}

export default toNative(ButtonList)
</script>

<style lang="scss" scoped>
.ui-list {
  max-height: 60vh;
  overflow-y: auto;
}

/* A link wraps its item in an anchor, which would otherwise shrink to the text. */
:deep(.ozmalink-wrapper > a) {
  flex: 1;
  min-width: 0;
}

.divider-top {
  opacity: 0.1;
  border-bottom: 1px solid #565656;
  height: 0.75rem;
}
.divider-bottom {
  height: 0.75rem;
}
</style>
