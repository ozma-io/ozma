<i18n>
{
  "en": {
    "close": "Close preview",
    "loading": "Loading preview…",
    "unavailable": "Preview unavailable",
    "open": "Open full record",
    "yes": "Yes",
    "no": "No"
  },
  "ru": {
    "close": "Закрыть предпросмотр",
    "loading": "Загрузка предпросмотра…",
    "unavailable": "Предпросмотр недоступен",
    "open": "Открыть запись полностью",
    "yes": "Да",
    "no": "Нет"
  },
  "es": {
    "close": "Cerrar vista previa",
    "loading": "Cargando vista previa…",
    "unavailable": "Vista previa no disponible",
    "open": "Abrir el registro completo",
    "yes": "Sí",
    "no": "No"
  }
}
</i18n>

<template>
  <component
    :is="presentation"
    v-if="trigger || modalMounted"
    v-bind="presentationProps"
    v-on="presentationEvents"
  >
    <div
      v-if="!hovering || record?.fields.length"
      :id="panelId"
      ref="card"
      class="studio-peek-card"
      :class="{
        'studio-peek-card--modal': usesModal,
        'studio-peek-card--hover': hovering,
      }"
      :role="hovering || usesModal ? undefined : 'dialog'"
      :aria-labelledby="hovering || usesModal ? undefined : `${panelId}-title`"
      :aria-hidden="hovering || undefined"
      @pointerenter="keepHover"
      @pointerleave="leaveHover"
      @focusout="onFocusOut"
      @keydown="onCardKeydown"
      @copy.stop
      @cut.stop
      @paste.stop
    >
      <header class="studio-peek-card__header">
        <h2 :id="`${panelId}-title`">
          {{ (record && $ustOrEmpty(record.title)) || label }}
        </h2>
        <button
          v-if="!hovering"
          class="studio-peek-card__close"
          type="button"
          :aria-label="t('close')"
          @click="close(true)"
        >
          <AppIcon name="close" aria-hidden="true" />
        </button>
      </header>
      <p v-if="loading" class="studio-peek-card__status" role="status">
        {{ t('loading') }}
      </p>
      <dl
        v-else-if="record?.fields.length"
        class="studio-peek-card__fields"
        :tabindex="hovering ? undefined : 0"
      >
        <div v-for="field in record.fields" :key="field.name">
          <dt>{{ $ustOrEmpty(field.caption) || field.name }}</dt>
          <dd>{{ field.text }}</dd>
        </div>
      </dl>
      <p v-else class="studio-peek-card__status" role="status">
        {{ t('unavailable') }}
      </p>
      <footer v-if="!hovering" class="studio-peek-card__footer">
        <OzmaLink
          ref="recordLink"
          class="studio-peek-card__open"
          :link="link"
          :intercept-click="interceptRecordClick"
          @click="close(true)"
          @goto="emit('goto', $event)"
        >
          {{ t('open') }}
          <AppIcon name="open_in_new" aria-hidden="true" />
        </OzmaLink>
      </footer>
    </div>
  </component>
</template>

<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  useId,
  useTemplateRef,
  watch,
} from 'vue'
import { useI18n } from 'vue-i18n'
import { useStore } from 'vuex'

import OzmaLink from '@/components/OzmaLink'
import OzmaPopper from '@/components/common/OzmaPopper.vue'
import ModalDialog from '@/components/modal/ModalDialog.vue'
import { overlayParent } from '@/components/modal/overlayLayers'
import {
  currentFormMode,
  formModeAttributes,
} from '@/components/views/form/form_modes'
import { attrToLink, type ILinkHandlerParams, type IQueryLink } from '@/links'
import { rawToUserString, type UserString } from '@/state/translations'
import type { ICombinedUserViewDataParams } from '@/user_views/combined'
import { fetchUserViewData } from '@/user_views/fetch'
import { formatValue } from '@/user_views/format'
import { tryDicts } from '@/utils'
import { deserializeValueFunction } from '@/values'

const props = defineProps<{
  link: IQueryLink
  label: string
  interceptRecordClick?: (event: MouseEvent, navigate: () => void) => void
}>()
const emit = defineEmits<{
  goto: [event: Parameters<NonNullable<ILinkHandlerParams['goto']>>[0]]
}>()

interface PeekField {
  name: string
  caption: UserString | null
  text: string
}

const { t } = useI18n({ useScope: 'local' })
const store = useStore()
const panelId = useId()
const inOverlay = Boolean(inject(overlayParent, undefined))
const card = useTemplateRef<HTMLElement>('card')
const recordLink = useTemplateRef<InstanceType<typeof OzmaLink>>('recordLink')
const trigger = shallowRef<HTMLElement>()
const hovering = ref(false)
const modalMounted = ref(false)
const loading = ref(false)
const record = shallowRef<{ title: UserString | null; fields: PeekField[] }>()
const previewOpen = computed(() => trigger.value !== undefined)
const usesModal = computed(() => inOverlay && !hovering.value)

const presentation = computed(() =>
  usesModal.value ? ModalDialog : OzmaPopper,
)
const presentationProps = computed(() =>
  usesModal.value
    ? {
        name: `studio-peek-${panelId}`,
        show: Boolean(trigger.value),
        label: props.label,
        width: 'min(22rem, calc(100% - 1rem))',
        height: 'auto',
        focusTrap: true,
        overlayBlurEnabled: false,
        classes: 'studio-peek-modal',
      }
    : {
        class: 'oz:contents',
        reference: trigger.value,
        trigger: null,
        forceShow: true,
        rootClass: hovering.value ? 'studio-peek-hover-positioner' : undefined,
        visibleArrow: false,
        options: {
          placement: 'bottom-start' as const,
          modifiers: {
            offset: { offset: '0, 6' },
            preventOverflow: { padding: 8 },
          },
        },
      },
)

let hoverTimer: ReturnType<typeof setTimeout> | undefined

const keepHover = () => {
  clearTimeout(hoverTimer)
}

const openFrom = (element: HTMLElement) => {
  keepHover()
  const wasHovering = hovering.value && previewOpen.value
  hovering.value = false
  if (inOverlay) {
    element.focus({ preventScroll: true })
    modalMounted.value = true
  }
  trigger.value = element
  if (wasHovering && !inOverlay) void focusRecordLink()
}

const close = (restoreFocus: boolean) => {
  keepHover()
  const origin = trigger.value
  trigger.value = undefined
  if (restoreFocus && !hovering.value && !usesModal.value)
    origin?.focus({ preventScroll: true })
}

const hoverFrom = (event: PointerEvent) => {
  const element = event.currentTarget
  if (
    event.pointerType !== 'mouse' ||
    event.buttons !== 0 ||
    !(element instanceof HTMLElement) ||
    modalMounted.value ||
    (trigger.value && !hovering.value)
  )
    return

  keepHover()
  if (trigger.value) return
  hoverTimer = setTimeout(() => {
    if (!element.isConnected || !element.matches(':hover')) return
    hovering.value = true
    trigger.value = element
  }, 400)
}

const leaveHover = () => {
  keepHover()
  if (hovering.value && trigger.value) {
    hoverTimer = setTimeout(() => close(false), 180)
  }
}

const cancelHover = () => {
  keepHover()
  if (hovering.value) close(false)
}

onBeforeUnmount(keepHover)

watch([previewOpen, hovering], ([open, hover], _, onCleanup) => {
  if (!open || !hover) return

  const onScroll = (event: Event) => {
    if (event.target instanceof Node && card.value?.contains(event.target))
      return
    cancelHover()
  }
  document.addEventListener('scroll', onScroll, true)
  onCleanup(() => document.removeEventListener('scroll', onScroll, true))
})

const focusRecordLink = async () => {
  await nextTick()
  if (hovering.value) return
  const link = recordLink.value?.$el as HTMLElement | undefined
  link?.focus({ preventScroll: true })
}

const presentationEvents = computed(() =>
  usesModal.value
    ? {
        'before-close': () => close(true),
        opened: focusRecordLink,
        closed: () => {
          modalMounted.value = false
        },
      }
    : {
        created: focusRecordLink,
        escape: () => close(true),
        'document-click': () => close(false),
      },
)

const onCardKeydown = (event: KeyboardEvent) => {
  if (usesModal.value && (event.key === 'Escape' || event.key === 'Tab')) return
  event.stopPropagation()
}

const onFocusOut = (event: FocusEvent) => {
  if (inOverlay || hovering.value) return
  const target = event.relatedTarget
  if (
    target instanceof Node &&
    !(event.currentTarget as HTMLElement).contains(target) &&
    target !== trigger.value
  ) {
    close(false)
  }
}

defineExpose({ openFrom, hoverFrom, leaveHover, cancelHover })

const readRecord = ({
  args,
  attributes,
  columnAttributes,
  info,
  rows,
}: ICombinedUserViewDataParams) => {
  if (attributes['type'] !== 'form' || rows?.length !== 1) return undefined
  const row = rows[0]
  if (row.mainId !== undefined && row.mainId !== args.args?.['id'])
    return undefined

  const mode = currentFormMode({
    args,
    attributes,
    argumentsMap: Object.fromEntries(
      info.arguments.map((arg) => [arg.name, arg]),
    ),
  })
  const viewAttributes = formModeAttributes(attributes, mode)
  const fields: PeekField[] = []
  for (const [index, column] of info.columns.entries()) {
    const value = row.values[index]
    const raw = value?.value
    if (raw == null || !['string', 'number', 'boolean'].includes(typeof raw))
      continue

    const columnAttrs = formModeAttributes(columnAttributes[index], mode)
    const getColumnAttr = (name: string) =>
      tryDicts(name, columnAttrs, viewAttributes)
    const scope = getColumnAttr('form_mode_scope')
    const gridVisible = getColumnAttr('visible')
    const getCellAttr = (name: string) =>
      tryDicts(
        name,
        value.attributes,
        columnAttrs,
        row.attributes,
        viewAttributes,
      )
    const control = getCellAttr('control')
    if (
      !(gridVisible ?? true) ||
      !(getCellAttr('visible') ?? true) ||
      (typeof scope === 'string' && scope !== mode) ||
      (control != null && control !== 'static_text') ||
      ['array', 'json'].includes(column.valueType.type)
    )
      continue

    const deserialize = deserializeValueFunction(column.valueType)
    const displayedValue = deserialize ? deserialize(raw) : raw
    const text =
      typeof raw === 'boolean'
        ? t(raw ? 'yes' : 'no')
        : formatValue(
            column.valueType,
            { ...value, value: displayedValue },
            { getCellAttr },
          ).trim()
    if (text && text !== props.label) {
      fields.push({
        name: column.name,
        caption: rawToUserString(getColumnAttr('caption')),
        text: text.length > 180 ? `${text.slice(0, 180)}…` : text,
      })
      if (fields.length === 6) break
    }
  }
  return { title: rawToUserString(attributes['title']), fields }
}

watch(
  [previewOpen, () => props.link.query.args],
  async ([open, args], _, onCleanup) => {
    record.value = undefined
    loading.value = open
    if (!open) return

    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })
    try {
      const opts = { chunk: { limit: 1 } }
      let data = await fetchUserViewData(store, args, opts)
      if (cancelled) return

      const type = data.attributes['type']
      if (type && typeof type === 'object' && 'link' in type) {
        const redirect = attrToLink(type.link, { defaultTarget: 'root' })
        if (
          redirect?.type === 'query' &&
          redirect.query.args.source.type === 'named' &&
          redirect.query.args.args?.['id'] === args.args?.['id']
        ) {
          data = await fetchUserViewData(store, redirect.query.args, opts)
        }
      }
      if (!cancelled) record.value = readRecord(data)
    } catch {
      // The regular link remains available if the record cannot be previewed.
    } finally {
      if (!cancelled) {
        loading.value = false
        if (hovering.value && !record.value?.fields.length) close(false)
      }
    }
  },
)
</script>

<style lang="scss" scoped>
.studio-peek-card__close {
  display: inline-grid;
  flex: 0 0 auto;
  place-items: center;
  border: 0;
  border-radius: var(--radius-button);
  background: transparent;
  padding: 0;
  width: 1.75rem;
  height: 1.75rem;
  color: var(--text-secondary);

  &:hover {
    background: var(--surface-hover);
    color: var(--studio-accent);
  }

  :deep(.material-icons) {
    font-size: 1.05rem;
  }
}

.studio-peek-card {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  box-shadow: var(--studio-panel-shadow);
  border: 1px solid var(--border-default);
  border-top: 2px solid var(--studio-accent);
  border-radius: var(--radius-card);
  background: var(--surface-card);
  width: min(22rem, calc(100vw - 1rem));
  max-height: min(25rem, calc(50dvh - 2rem));
  overflow: hidden;
  color: var(--text-primary);
  font-size: 0.875rem;
}

:global(.studio-peek-modal.vm--modal) {
  box-shadow: var(--studio-panel-shadow);
  border-radius: var(--radius-card);
}

.studio-peek-card--modal {
  box-shadow: none;
  border-radius: 0;
  width: 100%;
  max-height: min(32rem, calc(100dvh - 2rem));
}

:global(.studio-peek-hover-positioner) {
  pointer-events: auto;
}

.studio-peek-card--hover {
  grid-template-rows: auto minmax(0, 1fr);
}

.studio-peek-card__header,
.studio-peek-card__footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  padding: 0.625rem 0.875rem;
}

.studio-peek-card__header h2 {
  margin: 0;
  font: 700 1.1rem / 1.25 var(--studio-heading);
  overflow-wrap: anywhere;
}

.studio-peek-card__fields,
.studio-peek-card__status {
  margin: 0;
  border-top: 1px solid var(--border-subtle);
  padding: 0.625rem 0.875rem;
}

.studio-peek-card__fields {
  overflow: auto;
  overscroll-behavior: contain;
}

.studio-peek-card__fields > div {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  gap: 0.75rem;
  padding-block: 0.25rem;
  overflow-wrap: anywhere;
}

.studio-peek-card__fields dt,
.studio-peek-card__status {
  color: var(--text-secondary);
}

.studio-peek-card__fields dd {
  margin: 0;
}

.studio-peek-card__footer {
  justify-content: flex-end;
  border-top: 1px solid var(--border-subtle);
}

.studio-peek-card__open {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  border-radius: var(--radius-button);
  padding: 0.25rem;
  color: var(--studio-accent);
  font-weight: 600;
}

.studio-peek-card :is(button, a, dl):focus-visible {
  outline: 2px solid var(--border-focus);
  outline-offset: -2px;
}

@media (pointer: coarse) {
  .studio-peek-card__close {
    width: 2.25rem;
    height: 2rem;
  }
}
</style>
