<i18n>
  {
    "en": {
        "scan_result": "Scan result",
        "clear": "Clear",
        "paste_data": "Paste data",
        "qrcode_from_different_entity" : "Error: QR code points to an inappropriate entity",
        "no_record_found":"No record found with this id",
        "unknown_code": "Unknown code",
        "error": "Error",
        "entity_not_initialized": "Entity not initialized",
        "camera_unavailable": "Could not start the camera. Check camera access."
    },
    "ru": {
        "scan_result": "Результат сканирования",
        "clear": "Очистить",
        "paste_data": "Вставить данные",
        "qrcode_from_different_entity" : "Ошибка: QR-код указывает на неподходящую сущность",
        "no_record_found":"Не найдена запись с данным id",
        "unknown_code": "Неизвестный код",
        "error": "Ошибка",
        "entity_not_initialized": "Сущность не задана",
        "camera_unavailable": "Не удалось запустить камеру. Проверьте разрешение на доступ."
    },
    "es": {
        "scan_result": "El resultado del escaneo",
        "clear": "Eliminar",
        "paste_data": "Pegar datos",
        "qrcode_from_different_entity" : "Error: el código QR apunta a una entidad inapropiada",
        "no_record_found": "No se encontró ningún registro con este ID",
        "unknown_code": "El código desconocido",
        "error": "El error",
        "entity_not_initialized": "La entidad no está inicializada",
        "camera_unavailable": "No se pudo iniciar la cámara. Compruebe el permiso de acceso."
    }
  }
</i18n>
<template>
  <span>
    <BarCode v-if="textInput" @scanned="onDecode" />
    <CameraBarcodeReader
      v-else
      @decode="onDecode"
      @error="makeToast($t('camera_unavailable'))"
    />

    <div v-if="result.length > 0" class="decode-result">
      <UiButton block variant="success" @click="sendList">
        {{ $t('paste_data') }}
      </UiButton>
      <strong>{{ $t('scan_result') }}:</strong>
      <ol reversed>
        <li v-for="(value, i) in result.slice().reverse()" :key="i">
          {{ value.value }}
        </li>
      </ol>
    </div>
  </span>
</template>

<script lang="ts">
import { defineAsyncComponent } from 'vue'
import { toNative, Component, Prop } from 'vue-facing-decorator'
import type { IEntity, IEntityRef } from '@ozma-io/ozmadb-js/client'

import { toast } from '@/components/ui/overlays/services'
import { namespace } from '@/state/decorators'
import type { Link } from '@/links'
import { linkHandler } from '@/links'
import { inheritedFromEntity } from '@/values'
import BaseEntriesView from '@/components/BaseEntriesView'
import { type IQRCode, parseQRCode } from '@/components/qrcode/QRCode.vue'
import type { EntriesRef } from '@/state/entries'

import beepSrc from '@/resources/beep.mp3'

export interface IQRResultContent extends IQRCode {
  value: string
}

const entities = namespace('entities')

@Component({
  components: {
    CameraBarcodeReader: defineAsyncComponent(
      () => import('./CameraBarcodeReader.vue'),
    ),
    BarCode: defineAsyncComponent(
      () => import('@/components/barcode/BarCode.vue'),
    ),
  },
  emits: ['select', 'before-handler'],
})
export class QRCodeScanner extends BaseEntriesView {
  @entities.Action('getEntity') getEntity!: (
    ref: IEntityRef,
  ) => Promise<IEntity>

  @Prop({ type: Boolean, default: false }) multiScan!: boolean
  @Prop({ type: Boolean, default: false }) textInput!: boolean
  @Prop({ type: Boolean, default: false }) raw!: boolean
  @Prop({ type: Object }) link!: Link | undefined
  @Prop({ type: Object }) entries!: EntriesRef | undefined
  @Prop({ type: Object }) referenceEntity!: IEntityRef | undefined

  private audio = new Audio(beepSrc)
  result: Array<IQRResultContent> = []

  private currentContent = ''
  private scannedAt = 0

  private clear() {
    this.result = []
    this.scannedAt = 0
    this.currentContent = ''
  }

  async onDecode(content: string) {
    if (this.isScanned(content)) return

    void this.audio.play().catch(() => {
      // Browser autoplay restrictions must not prevent processing a scan.
    })

    if (this.raw) {
      this.$emit('select', content)
      this.clear()
      return
    }

    const parsedContent = parseQRCode(content)
    let currentContent = null

    if (parsedContent) {
      currentContent = parsedContent
    } else if (!isNaN(Number(content))) {
      if (this.referenceEntity === undefined) {
        this.makeToast(this.$t('entity_not_initialized').toString())
        return
      }
      currentContent = {
        entity: this.referenceEntity,
        id: Number(content),
      }
    } else {
      this.makeToast(this.$t('unknown_code').toString())
      return
    }

    if (this.link) {
      await this.dispatchByContent(currentContent)
      return
    }

    let entry

    try {
      if (this.referenceEntity === undefined || this.entries === undefined) {
        this.makeToast(this.$t('entity_not_initialized').toString())
        return
      }
      const entries = await this.fetchEntriesByIds(this.entries, [
        currentContent.id,
      ])
      entry = entries[currentContent.id]
    } catch (e) {
      this.makeToast(this.$t('unknown_code').toString())
      return
    }

    if (entry === undefined) {
      this.makeToast(this.$t('no_record_found').toString())
      return
    }

    const currentEntity = await this.getEntity(this.referenceEntity)
    if (
      !inheritedFromEntity(
        this.referenceEntity,
        currentEntity,
        currentContent.entity,
      )
    ) {
      this.makeToast(this.$t('qrcode_from_different_entity').toString())
      return
    }

    if (this.multiScan) {
      const resultContent = { ...currentContent, value: entry }
      this.result.push(resultContent)
    } else {
      this.$emit('select', currentContent)
      this.clear()
    }
  }

  sendList() {
    this.$emit('select', this.result)
    this.clear()
  }

  private async dispatchByContent(currentContent: IQRCode) {
    if (!this.link) {
      throw new Error('Impossible')
    }

    let link: Link | undefined

    if ('links' in this.link) {
      link =
        this.link.links[currentContent.entity.schema]?.[
          currentContent.entity.name
        ]
      if (link === undefined) {
        const currentEntity = await this.getEntity(currentContent.entity)
        for (const parentRef of currentEntity.parents) {
          link = this.link.links[parentRef.schema]?.[parentRef.name]
          if (link !== undefined) {
            break
          }
        }
      }
    }

    if (!link) {
      this.makeToast(this.$t('qrcode_from_different_entity').toString())
      return
    }

    if ('query' in link && link.query.args.args) {
      link.query.args.args.id = currentContent.id
    }

    if ('action' in link) {
      link.args.id = currentContent.id
    }

    const { handler } = linkHandler(link)
    if (handler) {
      this.$emit('before-handler')
      void handler()
    }

    this.clear()
  }

  private isScanned(content: string) {
    const now = performance.now()
    if (this.currentContent === content && now - this.scannedAt < 3000) {
      return true
    }

    this.currentContent = content
    this.scannedAt = now
    return false
  }

  makeToast(message: string) {
    toast(message, {
      title: this.$t('error').toString(),
      variant: 'danger',
      solid: true,
    })
  }
}

export default toNative(QRCodeScanner)
</script>

<style scoped>
.decode-result {
  word-wrap: break-word;
  margin-top: 10px;
}
</style>
