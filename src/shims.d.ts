/// <reference types="vite/client" />

declare module 'virtual:ozma-config' {
  export const __API_URL__: string
  export const __INSTANCE_NAME__: string
  export const __API_AUTH_URL__: string | undefined
  export const __AUTH_CLIENT_ID__: string | undefined
  export const __DISABLE_AUTH__: boolean | undefined
  export const __DEVELOPMENT_MODE__: boolean | undefined
  export const __DOCUMENT_GENERATOR_URL__: string | undefined
  export const __INVITES_SERVICE_URL__: string | undefined
}

interface Window {
  INSTANCE_NAME?: string
  API_URL?: string
  DOCUMENT_GENERATOR_URL?: string
  INVITES_SERVICE_URL?: string
  DEVELOPMENT_MODE?: boolean
  API_AUTH_URL?: string
  AUTH_CLIENT_ID?: string
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'

  const component: DefineComponent
  export default component
}
