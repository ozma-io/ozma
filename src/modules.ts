import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { createI18n } from 'vue-i18n'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'main',
    redirect: { name: 'view', params: { schema: 'user', name: 'main' } },
  },
  {
    path: '/views/:schema/:name',
    name: 'view',
    component: () => import('@/components/TopLevelUserView.vue'),
  },
  {
    path: '/views/:schema/:name/new',
    name: 'view_create',
    component: () => import('@/components/TopLevelUserView.vue'),
  },
  {
    path: '/auth_response',
    name: 'auth_response',
    component: () => import('@/components/AuthResponse.vue'),
  },
  {
    path: '/save_restore',
    name: 'save_restore',
    component: () => import('@/components/SaveRestoreSchema.vue'),
  },
  {
    path: '/explain',
    name: 'explain_view',
    component: () => import('@/components/ExplainQuery.vue'),
  },
  {
    path: '/explain_domains',
    name: 'explain_domains',
    component: () => import('@/components/ExplainDomains.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    component: () => import('@/components/NotFound.vue'),
  },
]

const globalMessages = {
  en: {
    studio_undo_saved: 'Changes saved',
    studio_undo_action: 'Undo',
    studio_undo_done: 'Changes undone',
    studio_undo_pending: 'Finish saving before undoing a previous change.',
    studio_undo_conflict: 'The record has changed or is no longer accessible.',
    studio_undo_failed: 'Could not undo the change. Try again.',
    question_title: 'Confirm action',
    question_yes: 'Yes',
    question_no: 'No',
    confirm_reset: 'You have unsaved changes, do you want to discard them?',
    no_generator: 'File generation is not available',
    generation_start_title: 'File generation is started',
    generation_start_description: 'It may take few seconds',
    generation_fail: 'Error occured while file generation. Try again.',
    ellipsis: '... (Open cell to view full)',
    exception_in_action: 'Exception in action',
    action_finish_success: 'Done',
    action_finish_warning: 'Warning',
    action_finish_error: 'Error',
    not_all_values_found_in_options:
      'Not all references were found in `options_view` or `referenced_entity`',
    not_found: 'Not found',
    error: 'Error',
    computed_attributes: 'Computed attributes',
  },
  ru: {
    studio_undo_saved: 'Изменения сохранены',
    studio_undo_action: 'Отменить',
    studio_undo_done: 'Изменения отменены',
    studio_undo_pending: 'Сначала завершите сохранение текущих изменений.',
    studio_undo_conflict: 'Запись изменилась или стала недоступна.',
    studio_undo_failed: 'Не удалось отменить изменение. Попробуйте ещё раз.',
    question_title: 'Подтвердите действие',
    question_yes: 'Да',
    question_no: 'Нет',
    confirm_reset: 'У вас есть несохранённые изменения, отбросить их?',
    no_generator: 'Создание файлов недоступно',
    generation_start_title: 'Началось создание файла',
    generation_start_description: 'Это займёт несколько секунд',
    generation_fail: 'Произошла ошибка при создании файла. Попробуйте снова.',
    ellipsis: '... (Откройте ячейку, чтобы читать дальше)',
    exception_in_action: 'Исключение в действии',
    action_finish_success: 'Готово',
    action_finish_warning: 'Предупреждение',
    action_finish_error: 'Ошибка',
    error: 'Ошибка',
    not_all_values_found_in_options:
      'Не все значения-отношения были найдены в `options_view` или `referenced_entity`',
    not_found: 'Не найдены',
    computed_attributes: 'Вычисленные атрибуты',
  },
  es: {
    studio_undo_saved: 'Cambios guardados',
    studio_undo_action: 'Deshacer',
    studio_undo_done: 'Cambios deshechos',
    studio_undo_pending: 'Termina de guardar los cambios actuales.',
    studio_undo_conflict: 'El registro ha cambiado o ya no está disponible.',
    studio_undo_failed: 'No se pudo deshacer el cambio. Inténtalo de nuevo.',
    question_title: 'Confirmar acción',
    question_yes: 'Sí',
    question_no: 'No',
    confirm_reset: 'Usted tiene los cambios sin guardar, ¿quiere cancelarlos?',
    generation_start_title: 'Se inicia la generación de archivos',
    generation_start_description: 'Puede tardar unos segundos',
    generation_fail:
      'Se produjo un error al generar el archivo. Intentarlo de nuevo.',
    ellipsis: '... (Abra la celda para verla completa)',
    exception_in_action: 'La excepción está en acción',
    action_finish_success: 'Listo',
    action_finish_warning: 'Advertencia',
    action_finish_error: 'Error',
    error: 'El error',
    not_all_values_found_in_options:
      'No se encontraron todas las referencias en `options_view` o `referenced_entity`',
    not_found: 'No está encontrado',
    computed_attributes: 'Los atributos calculados',
  },
}

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

/* Starting on 'en' regardless of the browser meant the app fetched the English
   translation set, then immediately fetched the real one once settings arrived —
   a wasted request and a wasted round trip on every load. Start where the settings
   getter would land by default. */
const browserLocale = navigator.languages?.[0]?.split('-')[0]
const initialLocale =
  browserLocale !== undefined && browserLocale in globalMessages
    ? browserLocale
    : 'en'

export const i18nPlugin = createI18n({
  legacy: true,
  fallbackLocale: 'en',
  locale: initialLocale,
  messages: globalMessages,
})

export const i18n = i18nPlugin.global

export type RouterQueryValues = string | null | (string | null)[]
export type RouterQuery = Record<string, RouterQueryValues>

export const routerQueryValue = (values: RouterQueryValues): string | null => {
  // Array is always non-empty
  return Array.isArray(values) ? values[values.length - 1] : values
}

export type RawLocation = Parameters<typeof router.push>[0]

export const getQueryValue = (name: string) => {
  const value = router.currentRoute.value.query[name]
  if (value === undefined) {
    return null
  } else {
    return routerQueryValue(value)
  }
}

export class CancelledError extends Error {
  constructor(message?: string) {
    super(message ?? 'Pending operation cancelled')
  }
}
