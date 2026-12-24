<template>
  <div
    class="checkbox"
    :style="color ? { '--checkbox-color': color } : {}"
    @click="toggle"
  >
    <svg
      v-if="indeterminate"
      class="checkbox-icon"
      viewBox="0 0 18 18"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        class="checkbox-rect checked"
        x="1"
        y="1"
        width="16"
        height="16"
        rx="4"
        ry="4"
      />
      <line
        x1="4"
        y1="9"
        x2="14"
        y2="9"
        class="checkbox-mark"
        stroke-width="2"
        stroke-linecap="round"
      />
    </svg>
    <svg
      v-else-if="checked"
      class="checkbox-icon"
      viewBox="0 0 18 18"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        class="checkbox-rect checked"
        x="1"
        y="1"
        width="16"
        height="16"
        rx="4"
        ry="4"
      />
      <polyline
        points="4,9 7.5,13 14,5"
        fill="none"
        class="checkbox-mark"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
    <svg
      v-else
      class="checkbox-icon"
      viewBox="0 0 18 18"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        class="checkbox-rect"
        x="1"
        y="1"
        width="16"
        height="16"
        rx="4"
        ry="4"
      />
    </svg>
    <span v-if="label" class="label">{{ label }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    checked?: boolean
    modelValue?: boolean
    indeterminate?: boolean
    label?: string
    color?: string
  }>(),
  {
    modelValue: undefined,
  },
)

const emit = defineEmits<{
  change: [checked: boolean]
  'update:modelValue': [checked: boolean]
}>()

const checked = computed(() => props.modelValue ?? props.checked)

function toggle() {
  const value = !checked.value
  emit('update:modelValue', value)
  emit('change', value)
}
</script>

<style lang="scss" scoped>
.checkbox {
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: center;
  cursor: pointer;
  padding-top: 1.25rem;
  width: 100%;
  height: 100%;
  color: #777c87;

  --checkbox-fill: var(
    --checkbox-background,
    var(--default-foregroundColor, #2c3038)
  );
  --checkbox-check: var(
    --checkbox-foreground,
    var(--default-backgroundColor, white)
  );

  &:active,
  &:hover {
    background-color: var(--default-backgroundDarker2Color, #efefef);
  }
}
.checkbox-icon {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
}
.checkbox-rect {
  fill: none;
  stroke: var(--default-borderColor, #b0b5bf);
  stroke-width: 1.5;

  &.checked {
    fill: var(--checkbox-fill);
    stroke: var(--checkbox-fill);
  }
}
.checkbox-mark {
  stroke: var(--checkbox-check);
}
.label {
  color: var(--MainTextColorLight);
}
</style>
