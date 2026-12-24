import { shallowReactive } from 'vue'
import type { IPopup } from '@/popup'

export interface DialogOptions {
  title?: string
  okTitle?: string
  cancelTitle?: string
  okVariant?: string
  cancelVariant?: string
  centered?: boolean
  frameClass?: string
  shellClass?: string
  contentClass?: string
  bodyClass?: string
  footerClass?: string
}

export interface ToastOptions {
  id?: string
  title?: string
  variant?: string
  solid?: boolean
  noAutoHide?: boolean
  autoHideDelay?: number
  toastClass?: string
  action?: { label: string; handler: () => void }
}

type DialogResult = true | false | null

interface MessageBox {
  id: number
  message: string
  options: DialogOptions
  confirm: boolean
  resolve: (result: DialogResult) => void
}

interface Toast {
  key: number
  message: string
  options: ToastOptions
}

interface DialogHandle {
  show: () => void
  hide: () => void
}

export interface PopupBox {
  id: number
  popup: IPopup<unknown>
  resolve: (link: unknown) => void
}

const dialogs = new Map<string, DialogHandle>()
export const messageBoxes = shallowReactive<MessageBox[]>([])
export const popupBoxes = shallowReactive<PopupBox[]>([])
export const toasts = shallowReactive<Toast[]>([])

let nextKey = 0

export function registerDialog(id: string, dialog: DialogHandle) {
  dialogs.set(id, dialog)
  return () => {
    if (dialogs.get(id) === dialog) dialogs.delete(id)
  }
}

function queueMessage(
  message: string,
  options: DialogOptions,
  needsConfirmation: boolean,
) {
  return new Promise<DialogResult>((resolve) => {
    messageBoxes.push({
      id: ++nextKey,
      message,
      options,
      confirm: needsConfirmation,
      resolve,
    })
  })
}

export function finishMessageBox(box: MessageBox, result: DialogResult) {
  const index = messageBoxes.indexOf(box)
  if (index === -1) return

  messageBoxes.splice(index, 1)
  box.resolve(result)
}

// Resolves with the chosen choice's link, or null when the popup is closed.
export function openPopup<L>(popup: IPopup<L>) {
  return new Promise<L | null>((resolve) => {
    popupBoxes.push({
      id: ++nextKey,
      popup,
      resolve: resolve as (link: unknown) => void,
    })
  })
}

export function finishPopup(box: PopupBox, link: unknown) {
  const index = popupBoxes.indexOf(box)
  if (index === -1) return

  popupBoxes.splice(index, 1)
  box.resolve(link)
}

export function dismissToast(key: number) {
  const index = toasts.findIndex((item) => item.key === key)
  if (index !== -1) toasts.splice(index, 1)
}

export function showDialog(id: string): void {
  dialogs.get(id)?.show()
}

export function hideDialog(id: string): void {
  dialogs.get(id)?.hide()
}

export function alert(message: string, options: DialogOptions = {}) {
  return queueMessage(message, options, false)
}

export function confirm(message: string, options: DialogOptions = {}) {
  return queueMessage(message, options, true)
}

export function toast(message: string, options: ToastOptions = {}): void {
  if (options.id !== undefined) hideToast(options.id)
  toasts.unshift({ key: ++nextKey, message, options })
}

export function hideToast(id?: string): void {
  if (id === undefined) {
    toasts.splice(0)
  } else {
    const match = toasts.find((item) => item.options.id === id)
    if (match) dismissToast(match.key)
  }
}
