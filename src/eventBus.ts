import mitt from 'mitt'
import type { IEmbeddedPageRef } from '@/api'
import type { Button, IButtonConfirm } from '@/components/buttons/buttons'
import type { IQRCodeLink } from '@/links'

export interface IShowHelpModalArgs {
  // `null` when we don't store "page is read" state.
  key: string | null
  skipIfShown?: boolean
  ref: IEmbeddedPageRef
}

export interface ISelectionPanelContent {
  label: string
  buttons: Button[]
  editorialTable?: boolean
}

export interface ISelectionPanelArgs extends ISelectionPanelContent {
  sourceId: symbol
}

export interface IConfirmSaveArgs {
  confirms: IButtonConfirm[]
  resolve: (confirmed: boolean) => void
}

export type Events = {
  'confirm-save': IConfirmSaveArgs
  copy: ClipboardEvent
  cut: ClipboardEvent
  paste: ClipboardEvent
  'cell-click': string
  'row-select': string
  'form-input-focused': undefined
  'open-qrcode-scanner': IQRCodeLink
  ['show-readonly-demo-modal']?: string
  ['show-invite-user-modal']?: string
  ['show-help-modal']: IShowHelpModalArgs
  ['close-all-toasts']?: string
  ['show-selection-panel']: ISelectionPanelArgs
  ['hide-selection-panel']: { sourceId: symbol }
}

export const eventBus = mitt<Events>()
