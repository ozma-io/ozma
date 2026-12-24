import type { Slot } from 'vue'

export interface IModalTab {
  key: string
  order: number
  autofocus: boolean
  overlayBlurEnabled: boolean
  record: boolean
  pending: boolean
  title?: string
  header: Slot
  content: Slot
  close(): void
  goBack(): void
}
