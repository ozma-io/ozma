<template>
  <div class="avatar-box" :style="{ width: circleSize, height: circleSize }">
    <div
      class="placeholder-avatar"
      :style="{
        backgroundColor: placeholderAvatarColor,
        borderRadius: round ? '50%' : '0.25rem',
      }"
    >
      <span
        v-if="placeholderAvatarText"
        class="letter"
        :style="{ fontSize: letterFontSize }"
      >
        {{ placeholderAvatarText }}
      </span>
      <AppIcon v-else name="person" />
    </div>
  </div>
</template>

<script lang="ts">
import { toNative, Vue, Component, Prop } from 'vue-facing-decorator'

const toColor = (str: string) => {
  let hash = 0
  if (!str) return 'black'
  for (const ch of str.split('')) {
    hash = (hash << (8 - hash)) + ch.charCodeAt(0)
  }
  return `hsl(${hash % 360}, 60%, 60%)`
}

@Component({ directives: {} })
export class Avatar extends Vue {
  @Prop({ required: true }) username!: string | null
  @Prop({ type: Boolean, default: false }) round!: boolean
  @Prop({ type: Number, default: 1.875 }) size!: number // in `rem`

  get placeholderAvatarColor(): string {
    return this.username ? toColor(this.username) : '#ccc'
  }

  get placeholderAvatarText(): string | null {
    return (
      this.username
        ?.split(' ', 2)
        .map((word) => word[0])
        .join('')
        .toUpperCase() ?? null
    )
  }

  get circleSize() {
    return `${this.size}rem`
  }
  get letterFontSize() {
    return `${this.size / 2}rem`
  }
}

export default toNative(Avatar)
</script>

<style lang="scss" scoped>
.avatar-box {
  overflow: hidden;

  .placeholder-avatar {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    color: white;
    font-weight: bold;
    user-select: none;
  }
}
</style>
