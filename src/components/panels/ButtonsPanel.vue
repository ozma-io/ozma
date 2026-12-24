<template>
  <div class="buttons-panel">
    <!-- TODO: Make better keys for buttons -->
    <template
      v-for="(button, i) in buttons"
      :key="`${button.icon}-${button.caption}-${button.tooltip}-${i}`"
    >
      <ButtonGroup
        v-if="button.type === 'button-group' && button.buttons.length > 0"
        class="button-element"
        :button="button"
        @goto="$emit('goto', $event)"
      />
      <ButtonItem
        v-else
        :class="[
          'button-element oz:no-underline!',
          {
            'flex-grow': button.caption,
          },
        ]"
        :button="button"
        @goto="$emit('goto', $event)"
      />
    </template>
  </div>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'

import type { Button } from '@/components/buttons/buttons'
import ButtonItem from '@/components/buttons/ButtonItem.vue'
import ButtonGroup from '@/components/buttons/ButtonGroup.vue'

@Component({
  emits: ['goto'],
  components: {
    ButtonItem,
    ButtonGroup,
  },
})
export class ButtonsPanel extends Vue {
  @Prop({ type: Array, required: true }) buttons!: Button[]
}

export default toNative(ButtonsPanel)
</script>

<style lang="scss" scoped>
.buttons-panel {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.flex-grow {
  flex-grow: 1;
}
</style>
