<template>
  <video ref="preview" class="barcode-preview" autoplay muted playsinline />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser'

const emit = defineEmits<{
  decode: [content: string]
  error: []
}>()

const preview = ref<HTMLVideoElement | null>(null)
let stream: MediaStream | undefined
let controls: IScannerControls | undefined
let unmounted = false

function stop() {
  controls?.stop()
  stream?.getTracks().forEach((track) => track.stop())
  controls = undefined
  stream = undefined
}

onMounted(async () => {
  const video = preview.value
  if (!video) return

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    })
    if (unmounted) {
      stop()
      return
    }

    const reader = new BrowserMultiFormatReader()
    controls = await reader.decodeFromStream(stream, video, (result) => {
      if (result && !unmounted) {
        emit('decode', result.getText())
      }
    })

    if (unmounted) stop()
  } catch {
    stop()
    if (!unmounted) emit('error')
  }
})

onBeforeUnmount(() => {
  unmounted = true
  stop()
})
</script>

<style scoped>
.barcode-preview {
  display: block;
  margin-inline: auto;
  max-width: 100%;
}
</style>
