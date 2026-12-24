<template>
  <!-- eslint-disable vue/multiline-html-element-content-newline -->
  <!-- eslint formatting messes with message formatting by `white-space: pre-wrap` -->
  <div class="errorbox-container">
    <UiAlert show class="errorbox oz:mb-0!" variant="danger">{{
      message
    }}</UiAlert>
    <!-- eslint-enable vue/multiline-html-element-content-newline -->
  </div>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'

@Component
export class Errorbox extends Vue {
  @Prop({ type: String, required: true }) message!: string
}

export default toNative(Errorbox)
</script>

<style scoped>
.errorbox {
  white-space: pre-wrap;
}
</style>
