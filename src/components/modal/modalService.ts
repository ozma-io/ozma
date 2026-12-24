import { type App } from 'vue'

type ModalVisibilityHandler = (visible: boolean) => void

const dialogs = new Map<string, ModalVisibilityHandler>()

export function registerNamedModal(
  name: string,
  setVisible: ModalVisibilityHandler,
): () => void {
  dialogs.set(name, setVisible)
  return () => {
    if (dialogs.get(name) === setVisible) dialogs.delete(name)
  }
}

const modal = {
  show(name: string) {
    dialogs.get(name)?.(true)
  },
  hide(name: string) {
    dialogs.get(name)?.(false)
  },
}

declare module 'vue' {
  interface ComponentCustomProperties {
    $modal: typeof modal
  }
}

export function installModal(app: App): void {
  app.config.globalProperties.$modal = modal
}
