<i18n>
    {
        "en": {
            "scan": "Scan..."
        },
        "ru": {
            "scan": "Сканируйте..."
        },
        "es": {
            "scan": "Escanear..."
        }
    }
</i18n>

<template>
  <UiInput
    :value="currentCode"
    :placeholder="$t('scan')"
    @input="currentCode = $event"
    @change="onScanned"
  />
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'

@Component({ emits: ['scanned'] })
export class BarCode extends Vue {
  @Prop({ type: String, default: '' }) content!: string

  currentCode = ''

  private created() {
    this.currentCode = this.content
  }

  onScanned(code: string) {
    this.$emit('scanned', code)
    this.currentCode = ''
  }
}

export default toNative(BarCode)
</script>
