<template>
  <div
    v-if="qrcodeContent !== null"
    class="qrcode-container oz:rounded-[.25rem]!"
  >
    <VueQrcode :value="qrcodeContent" :options="{ width: height ?? 200 }" />
  </div>
</template>

<script lang="ts">
import type { IEntityRef } from '@ozma-io/ozmadb-js/client'
import { goodName } from '@ozma-io/ozmadb-js/client'
import { toNative, Component, Prop, Vue } from 'vue-facing-decorator'

import VueQrcode from '@chenfengyuan/vue-qrcode'

export interface IQRCode {
  entity: IEntityRef
  id: number
}

const qrCodeVersion = 1

export const parseQRCode = (str: string): IQRCode | null => {
  const parts = str.split('/')
  if (parts.length !== 4) {
    return null
  }
  const version = Number(parts[0])
  if (Number.isNaN(version) || version > qrCodeVersion) {
    return null
  }

  const schema = parts[1]
  const entity = parts[2]
  const id = Number(parts[3])
  if (!goodName(schema) || !goodName(entity) || Number.isNaN(id)) {
    return null
  }
  return {
    entity: {
      schema,
      name: entity,
    },
    id,
  }
}

export const encodeQRCode = (qrCode: IQRCode): string => {
  return `${qrCodeVersion}/${qrCode.entity.schema}/${qrCode.entity.name}/${qrCode.id}`
}

@Component({
  components: {
    VueQrcode,
  },
})
export class QRCode extends Vue {
  @Prop({ type: Number }) id!: number | undefined
  @Prop({ type: Number, default: 200 }) height!: number | null
  @Prop({ type: Object, required: true }) entity!: IEntityRef

  get qrcodeContent(): string | null {
    if (this.id === undefined) {
      return null
    } else {
      return encodeQRCode({
        entity: this.entity,
        id: this.id,
      })
    }
  }
}

export default toNative(QRCode)
</script>

<style lang="scss" scoped>
.qrcode-container {
  border: 1px solid var(--cell-borderColor);
  overflow: hidden;
}
</style>
