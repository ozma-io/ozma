<i18n>
  {
    "en": {
        "qrcode_scanner": "Code scanner"
    },
    "ru": {
        "qrcode_scanner": "Сканер кодов"
    },
    "es": {
        "qrcode_scanner": "Al escanear el código"
    }
  }
</i18n>
<template>
  <UiDialog ref="modal" hide-footer :title="$t('qrcode_scanner')">
    <QRCodeScanner
      :multi-scan="multiScan"
      :text-input="textInput"
      :raw="raw"
      :link="link"
      :entries="entries"
      :reference-entity="referenceEntity"
      @select="onSelect"
      @before-handler="onBeforeHandler"
    />
  </UiDialog>
</template>

<script lang="ts">
import { defineAsyncComponent } from 'vue'
import { toNative, Component, Prop, Vue } from 'vue-facing-decorator'
import type { IEntityRef } from '@ozma-io/ozmadb-js/client'

import type { Link } from '@/links'
import type { IQRCode } from './QRCode.vue'
import type { IQRResultContent } from './QRCodeScanner.vue'
import type { EntriesRef } from '@/state/entries'

interface ScannerDialog {
  show(): void
  hide(): void
}

@Component({
  components: {
    QRCodeScanner: defineAsyncComponent(() => import('./QRCodeScanner.vue')),
  },
  emits: ['select', 'before-handler'],
})
export class QRCodeScannerModal extends Vue {
  @Prop({ type: Boolean, default: false }) multiScan!: boolean
  @Prop({ type: Boolean, default: false }) textInput!: boolean
  @Prop({ type: Boolean, default: false }) raw!: boolean
  @Prop({ type: Object }) link!: Link | undefined
  @Prop({ type: Object }) entries!: EntriesRef | undefined
  @Prop({ type: Object }) referenceEntity!: IEntityRef | undefined

  scan() {
    ;(this.$refs.modal as ScannerDialog).show()
  }

  onSelect(result: IQRCode | IQRResultContent[] | string) {
    ;(this.$refs.modal as ScannerDialog).hide()
    this.$emit('select', result)
  }

  onBeforeHandler() {
    ;(this.$refs.modal as ScannerDialog).hide()
    this.$emit('before-handler')
  }
}

export default toNative(QRCodeScannerModal)
</script>
