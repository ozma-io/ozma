<i18n>
    {
        "en": {
            "item_not_found": "Record not found",
            "delete": "Delete record",
            "delete_confirmation": "Are you sure want to delete this record?",
            "ok": "OK",
            "cancel": "Cancel",
            "yes": "Yes",
            "no": "No",
            "all_changes_saved": "All changes saved",
            "inline_edit_hint": "Double-click a value to edit it",
            "inline_single_click_hint": "Select a value to edit it",
            "inline_edit_touch_hint": "Double-tap a value to edit it",
            "unsaved_changes": "Unsaved changes",
            "saving_changes": "Saving changes",
            "save_failed": "Changes could not be saved",
            "resize_form_error": "Could not save the form width",
            "student_passport_no": "Series and number",
            "student_bonus": "Accumulated 5% bonus",
            "student_last_tg_touch": "Last Telegram contact",
            "student_archive": "Archive – fields no longer shown"
        },
        "ru": {
            "item_not_found": "Запись не найдена",
            "delete": "Удалить запись",
            "delete_confirmation": "Вы действительно хотите удалить эту запись?",
            "ok": "ОК",
            "cancel": "Отмена",
            "yes": "Да",
            "no": "Нет",
            "all_changes_saved": "Все изменения сохранены",
            "inline_edit_hint": "Двойной клик по значению – изменить его",
            "inline_single_click_hint": "Нажмите на значение, чтобы изменить его",
            "inline_edit_touch_hint": "Двойной тап по значению – изменить его",
            "unsaved_changes": "Есть несохранённые изменения",
            "saving_changes": "Сохранение изменений",
            "save_failed": "Не удалось сохранить изменения",
            "resize_form_error": "Не удалось сохранить ширину формы",
            "student_passport_no": "Серия и номер",
            "student_bonus": "Накопленный бонус 5 %",
            "student_last_tg_touch": "Последнее касание в тг",
            "student_archive": "Архив – поля, которые больше не видим"
        },
        "es": {
            "item_not_found": "El registro no está encontrado",
            "delete": "Eliminar el registro",
            "delete_confirmation": "¿Está seguro de que desea eliminar este registro?",
            "ok": "OK",
            "cancel": "Cancelar",
            "yes": "Sí",
            "no": "No",
            "all_changes_saved": "Todos los cambios guardados",
            "inline_edit_hint": "Haz doble clic en un valor para editarlo",
            "inline_single_click_hint": "Selecciona un valor para editarlo",
            "inline_edit_touch_hint": "Toca dos veces un valor para editarlo",
            "unsaved_changes": "Cambios sin guardar",
            "saving_changes": "Guardando cambios",
            "save_failed": "No se pudieron guardar los cambios",
            "resize_form_error": "No se pudo guardar el ancho del formulario",
            "student_passport_no": "Serie y número",
            "student_bonus": "Bono acumulado del 5 %",
            "student_last_tg_touch": "Último contacto por Telegram",
            "student_archive": "Archivo – campos que ya no se muestran"
        }
    }
</i18n>

<template>
  <div
    :class="[
      'view-form',
      { 'contains-only-one-iframe': containsOnlyOneIframe },
      { 'animations-disabled': !uiAnimationsEnabled },
      { 'has-full-width-nested-userview': hasFullWidthNestedUserView },
      { 'view-form--editorial-record': inlinePresentation && isRoot },
      {
        'view-form--editorial-create':
          inlinePresentation && isRoot && uv.args.args === null,
      },
      { 'editorial-record-wide': editorialStudentV2 },
      { 'editorial-record-compact': editorialStudentMarketing },
    ]"
    :style="recordWidthStyle"
  >
    <Errorbox
      v-if="rowPositions.length === 0 && firstRow === null"
      :message="$t('item_not_found')"
    />
    <template v-else>
      <UiDialog
        :id="$id('confirmDelete')"
        centered
        ok-variant="danger"
        :ok-title="$t('ok')"
        :cancel-title="$t('cancel')"
        @ok="deleteRowAndSignal"
        @hidden="toBeDeletedRef = null"
      >
        {{ $t('delete_confirmation') }}
      </UiDialog>

      <Teleport
        v-if="showSaveStatus || outlineSections.length"
        defer
        :to="`#${inlineFormHeaderTarget(scope)}`"
        :disabled="!isRoot"
      >
        <div class="inline-form-toolbar">
          <span
            v-if="showSaveStatus"
            :class="['inline-form-status', 'inline-form-status--' + saveStatus]"
            role="status"
          >
            <span class="inline-form-status-dot" aria-hidden="true" />
            {{ $t(saveStatus) }}
          </span>
          <span
            v-if="showSaveStatus && usesStudentGestures"
            class="inline-form-hint"
          >
            {{
              $t(
                inlineSingleClick
                  ? 'inline_single_click_hint'
                  : $isMobile
                    ? 'inline_edit_touch_hint'
                    : 'inline_edit_hint',
              )
            }}
          </span>
          <StudioFormOutline
            v-if="outlineSections.length"
            :sections="outlineSections"
            @jump="jumpToOutlineSection"
          />
        </div>
      </Teleport>

      <div v-if="showPagination" class="pagination-wrapper">
        <div class="pagination">
          <UiSpinner
            v-if="
              uv.extra.lazyLoad.type === 'pagination' &&
              uv.extra.lazyLoad.pagination.loading
            "
            class="oz:mr-1!"
            small
            label="Next page is loading"
          />
          <ButtonItem :button="firstPageButton" />
          <ButtonItem :button="prevPageButton" />
          <div class="current-page-wrapper">
            <div class="current-page">
              {{ currentVisualPage
              }}<span v-if="pagesCount !== null" class="pages-count">{{
                '/' + pagesCount
              }}</span>
            </div>
          </div>
          <ButtonItem :button="nextPageButton" />
        </div>
      </div>

      <!-- The first form control is special, it points either to the empty row or to the first added row
           dynamically_. This is as to not lose focus when user starts editing empty row. -->
      <FormEntry
        v-if="firstRow !== null"
        ref="firstFormEntry"
        :uv="uv"
        :blocks="gridBlocks"
        :row="firstRow.row"
        entry-key="first"
        :row-ref="firstRow.ref"
        :locked="addedLocked"
        :scope="scope"
        :level="level"
        :is-top-level="isTopLevel"
        :show-delete="useDeleteAction.type === 'show'"
        @update="updateFirstRow"
        @delete="confirmDelete(firstRow.ref)"
        @goto="$emit('goto', $event)"
      />
      <FormEntry
        v-for="rowId in newRowsPositions"
        :key="`added-${rowId}`"
        :uv="uv"
        :blocks="gridBlocks"
        :row="uv.newRows[rowId]"
        :entry-key="`added-${rowId}`"
        :row-ref="{ type: 'added', id: rowId }"
        :locked="addedLocked"
        :scope="scope"
        :level="level"
        :is-top-level="isTopLevel"
        :show-delete="useDeleteAction.type === 'show'"
        @update="
          (column: number, value: unknown) =>
            updateValue({ type: 'added', id: rowId, column }, value)
        "
        @delete="confirmDelete({ type: 'added', id: rowId })"
        @goto="$emit('goto', $event)"
      />
      <template v-if="uv.rows">
        <FormEntry
          v-for="rowI in shownRowPositions"
          :key="rowI"
          :class="
            shownRowPositions.length > 1
              ? 'oz:[border-bottom:1px_solid_var(--MainBorderColor)]! oz:p-4!'
              : ''
          "
          :uv="uv"
          :blocks="gridBlocks"
          :row="uv.rows[rowI]"
          :entry-key="`existing-${rowI}`"
          :row-ref="{ type: 'existing', position: rowI }"
          :scope="scope"
          :level="level"
          :is-top-level="isTopLevel"
          :selection-mode="selectionMode"
          :show-delete="useDeleteAction.type === 'show'"
          @update="
            (column: number, value: unknown) =>
              updateValue({ type: 'existing', position: rowI, column }, value)
          "
          @delete="confirmDelete({ type: 'existing', position: rowI })"
          @goto="$emit('goto', $event)"
          @select="$emit('select', $event)"
        />
      </template>

      <infinite-loading
        v-if="useInfiniteScrolling"
        force-use-infinite-wrapper
        spinner="spiral"
        @infinite="infiniteHandler"
      >
        <template #no-results>
          <span />
        </template>
        <template #no-more>
          <span />
        </template>
        <template #error>
          <span />
        </template>
      </infinite-loading>
    </template>
  </div>
</template>

<script lang="ts">
import { toNative, Component, Prop, Watch } from 'vue-facing-decorator'
import { IResultColumnInfo, ValueType } from '@ozma-io/ozmadb-js/client'
import { showDialog, toast } from '@/components/ui/overlays/services'
import { namespace } from '@/state/decorators'
import InfiniteLoading, {
  type StateChanger,
} from '@/components/common/InfiniteLoading.vue'

import { deepEquals, tryDicts, mapMaybe, safeJsonParse } from '@/utils'
import { interfaceButtonVariant, themeVariantAttribute } from '@/utils_colors'
import type { IThemeRef } from '@/utils_colors'
import { isEditorialStudio, isEditorialTheme } from '@/utils/glass2'
import type { CurrentChanges } from '@/state/staging_changes'
import { UserView } from '@/components'
import Errorbox from '@/components/Errorbox.vue'
import BaseUserView, {
  baseUserViewHandler,
  IBaseRowExtra,
  IBaseValueExtra,
  IBaseViewExtra,
} from '@/components/BaseUserView'
import FormEntry from '@/components/views/form/FormEntry.vue'
import StudioFormOutline from '@/components/form/StudioFormOutline.vue'
import type { IInlineForm } from '@/components/views/form/inline_form'
import {
  inlineFormHeaderTarget,
  inlineFormKey,
  editorialRecordLayout,
} from '@/components/views/form/inline_form'
import {
  currentFormMode,
  formModeAttributes,
} from '@/components/views/form/form_modes'
import { pairedSubBlocks } from '@/components/views/form/editorial_form_layout'
import { formResizeKey } from '@/components/views/form/form_resize'
import type { FormResize } from '@/components/views/form/form_resize'
import { attrToLink, Link } from '@/links'
import { ICurrentQueryHistory } from '@/state/query'
import {
  ICombinedUserView,
  IExtendedRowCommon,
  IExtendedRowInfo,
  IUserViewHandler,
  RowRef,
} from '@/user_views/combined'
import {
  GridElement,
  IGridInput,
  IGridSubBlock,
} from '@/components/form/FormGrid.vue'
import type { Button } from '@/components/buttons/buttons'
import ButtonItem from '@/components/buttons/ButtonItem.vue'
import { ITableLazyLoad, TableLazyLoad } from './Table.vue'
import { UserString, rawToUserString } from '@/state/translations'

export interface IButtonAction {
  name: UserString
  variant: string
  link: Link
}

export interface IElementField {
  type: 'field'
  index: number
  columnInfo: IResultColumnInfo
  caption: UserString
  forceCaption: boolean
  autofocus: boolean
}

export interface IElementButtons {
  type: 'buttons'
  actions: IButtonAction[]
}

export type FormElement = IElementField | IElementButtons

export type FormGridElement = GridElement<FormElement>

const gridFieldName = (item: FormGridElement): string | undefined =>
  item.type === 'element' && item.element.type === 'field'
    ? item.element.columnInfo.name
    : undefined

export interface IFormValueExtra extends IBaseValueExtra {
  valueFormatted?: string // Used at least for read-only number inputs.
}

export type IFormRowExtra = IBaseRowExtra

export const FormLazyLoad = TableLazyLoad
type IFormLazyLoad = ITableLazyLoad

const showStep = 3

export interface IFormViewExtra extends IBaseViewExtra {
  lazyLoad: IFormLazyLoad
}

export type IFormCombinedUserView = ICombinedUserView<
  IFormValueExtra,
  IFormRowExtra,
  IFormViewExtra
>
export type IFormExtendedRowInfo = IExtendedRowInfo<IFormRowExtra>
export type IFormExtendedRowCommon = IExtendedRowCommon<
  IFormValueExtra,
  IFormRowExtra
>
export const numberTypes: ValueType['type'][] = ['int', 'decimal']

export const formUserViewHandler: IUserViewHandler<
  IFormValueExtra,
  IFormRowExtra,
  IFormViewExtra
> = {
  ...baseUserViewHandler,

  createLocalUserView(uv: IFormCombinedUserView, oldView?: IFormViewExtra) {
    const baseExtra = baseUserViewHandler.createLocalUserView(uv, oldView)

    const lazyLoad =
      oldView?.lazyLoad ?? FormLazyLoad.parse(uv.attributes['lazy_load'])

    return {
      ...baseExtra,
      lazyLoad,
    }
  },
}

const query = namespace('query')
const settings = namespace('settings')

@UserView({
  handler: formUserViewHandler,
  useLazyLoad: true,
})
@Component({
  emits: [
    'goto',
    'goto-previous',
    'load-entries',
    'load-next-chunk',
    'select',
    'update:body-style',
    'update:buttons',
    'update:current-page',
  ],
  provide(this: UserViewForm) {
    return {
      [inlineFormKey]: this.inlineForm,
      [formResizeKey]: this.formResize,
    }
  },
  components: {
    FormEntry,
    StudioFormOutline,
    Errorbox,
    ButtonItem,
    InfiniteLoading,
  },
})
export class UserViewForm extends BaseUserView<
  IFormValueExtra,
  IFormRowExtra,
  IFormViewExtra
> {
  @query.State('current') query!: ICurrentQueryHistory | null
  @settings.Getter('businessModeEnabled') businessModeEnabled!: boolean
  @settings.State('currentThemeRef') currentThemeRef!: IThemeRef | null
  @settings.Action('writeEditorialRecordWidth') writeEditorialRecordWidth!: (
    value: string,
  ) => Promise<void>
  @settings.Action('writeEditorialCardWidths') writeEditorialCardWidths!: (
    value: string,
  ) => Promise<void>
  @Prop({ type: Boolean, default: false }) switchingFormMode!: boolean
  private resizing: {
    pointer: number
    startX: number
    width: number
    containerWidth: number
  } | null = null
  private draftRecordWidth: number | null = null
  private activeField: { key: string; finalize: () => boolean } | null = null
  readonly inlineFormHeaderTarget = inlineFormHeaderTarget

  private get cardWidthViewKey(): string {
    const source = this.uv.args.source
    if (source.type === 'named')
      return JSON.stringify([source.ref.schema, source.ref.name, this.formMode])
    const text = JSON.stringify(source)
    let hash = 2166136261
    for (let i = 0; i < text.length; i++)
      hash = Math.imul(hash ^ text.charCodeAt(i), 16777619)
    return JSON.stringify(['anonymous', text.length, hash >>> 0, this.formMode])
  }

  private get savedCardWidths(): Record<string, Record<string, number>> {
    const value = safeJsonParse(
      this.$store.state.settings.current.settings['editorial_card_widths'],
    )
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, Record<string, number>>)
      : {}
  }

  private get formResize(): FormResize {
    return {
      enabled: () => this.inlinePresentation && this.isRoot && !this.$isMobile,
      span: (key, original) => {
        const value = this.savedCardWidths[this.cardWidthViewKey]?.[String(key)]
        return Number.isFinite(value) && value >= 1 && value <= 24
          ? value
          : original
      },
      saveSpan: (key, span) => {
        const viewKey = this.cardWidthViewKey
        const widths = { ...this.savedCardWidths }
        const viewWidths = { ...widths[viewKey] }
        if (span === null) delete viewWidths[String(key)]
        else viewWidths[String(key)] = span
        if (Object.keys(viewWidths).length) widths[viewKey] = viewWidths
        else delete widths[viewKey]
        void this.writeEditorialCardWidths(JSON.stringify(widths)).catch(() => {
          toast(String(this.$t('resize_form_error')), {
            variant: 'danger',
          })
        })
      },
      startGlobal: (event) => this.startResize(event),
      moveGlobal: (event) => this.moveResize(event),
      finishGlobal: (event) => this.finishResize(event),
      cancelGlobal: (event) => this.cancelResize(event),
      adjustGlobal: (delta) => this.adjustWidth(delta),
      resetGlobal: () => this.resetRecordWidth(),
    }
  }

  private get savedRecordWidth(): number | null {
    const width = this.$store.state.settings.current.getEntry(
      'editorial_record_width',
      Number,
      0,
    )
    return Number.isFinite(width) && width >= 640 && width <= 4000
      ? width
      : null
  }

  get recordWidthStyle(): Record<string, string> {
    const width = this.draftRecordWidth ?? this.savedRecordWidth
    return this.inlinePresentation &&
      this.isRoot &&
      !this.$isMobile &&
      width !== null
      ? this.isTopLevel
        ? {
            width: `${width}px`,
            maxWidth: isEditorialStudio(this.currentThemeRef) ? '100%' : 'none',
          }
        : { maxWidth: `${width}px` }
      : {}
  }

  private startResize(event: PointerEvent) {
    if (event.button !== 0 || this.resizing !== null) return
    event.preventDefault()
    const element = this.$el as HTMLElement
    this.resizing = {
      pointer: event.pointerId,
      startX: event.clientX,
      width: element.offsetWidth,
      containerWidth: element.parentElement?.clientWidth ?? element.offsetWidth,
    }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }

  private moveResize(event: PointerEvent) {
    if (this.resizing?.pointer !== event.pointerId) return
    const { width, containerWidth, startX } = this.resizing
    const initialEdge =
      width < containerWidth ? (containerWidth + width) / 2 : width
    const edge = initialEdge + event.clientX - startX
    const nextWidth = edge < containerWidth ? 2 * edge - containerWidth : edge
    this.draftRecordWidth = Math.round(Math.max(640, Math.min(4000, nextWidth)))
  }

  private finishResize(event: PointerEvent) {
    if (this.resizing?.pointer !== event.pointerId) return
    this.resizing = null
    if (this.draftRecordWidth !== null)
      this.saveRecordWidth(this.draftRecordWidth)
  }

  private cancelResize(event: PointerEvent) {
    if (this.resizing?.pointer !== event.pointerId) return
    this.resizing = null
    this.draftRecordWidth = null
  }

  private adjustWidth(delta: number) {
    const current = (this.$el as HTMLElement).offsetWidth
    this.saveRecordWidth(Math.max(640, Math.min(4000, current + delta)))
  }

  private saveRecordWidth(width: number) {
    this.draftRecordWidth = null
    void this.writeEditorialRecordWidth(String(width)).catch(() => {
      toast(String(this.$t('resize_form_error')), {
        variant: 'danger',
      })
    })
  }

  private resetRecordWidth() {
    this.draftRecordWidth = null
    void this.writeEditorialRecordWidth('').catch(() => {
      toast(String(this.$t('resize_form_error')), {
        variant: 'danger',
      })
    })
  }

  finishFieldEditing(): boolean {
    return this.activeField?.finalize() ?? true
  }

  get inlineForm(): IInlineForm {
    return {
      enabled: () => this.inlinePresentation,
      editing: () => this.forceInlineEditing,
      doubleTap: () => this.usesStudentGestures,
      singleClick: () => this.inlineSingleClick,
      isActive: (field) => this.activeField?.key === field,
      open: (field, finalize) => {
        if (this.switchingFormMode || this.activeField?.key === field) return
        if (!this.finishFieldEditing()) return
        this.activeField = { key: field, finalize }
      },
      close: (field) => {
        if (this.activeField?.key === field) this.activeField = null
      },
    }
  }

  get inlinePresentation(): boolean {
    return (
      isEditorialTheme(this.currentThemeRef) &&
      !this.selectionMode &&
      !this.containsOnlyOneIframe
    )
  }

  private get forceInlineEditing(): boolean {
    return (
      this.uv.args.args === null || this.uv.attributes['edit_mode'] === 'always'
    )
  }

  get inlineSingleClick(): boolean {
    return isEditorialStudio(this.currentThemeRef)
  }

  get usesStudentGestures(): boolean {
    return (
      !this.forceInlineEditing &&
      this.uv.attributes['editorial_edit_gesture'] === 'double'
    )
  }

  get showSaveStatus(): boolean {
    if (!this.inlinePresentation || !this.isRoot) return false
    const isEditable = (row: IFormExtendedRowCommon | undefined) =>
      row?.values.some((value) => Boolean(value.info?.field))
    return Boolean(
      isEditable(this.firstRow?.row) ||
        this.newRowsPositions.some((id) => isEditable(this.uv.newRows[id])) ||
        this.shownRowPositions.some((position) =>
          isEditable(this.uv.rows?.[position]),
        ),
    )
  }

  get saveStatus(): string {
    const changes: CurrentChanges = this.$store.state.staging.current
    if (changes.isScopeEmpty(this.scope)) return 'all_changes_saved'
    if (this.currentSubmit !== null) return 'saving_changes'
    if (this.$store.state.errors.errors.staging?.length) return 'save_failed'
    return 'unsaved_changes'
  }

  get outlineSections(): { key: string; title: string }[] {
    if (
      !this.isRoot ||
      !this.inlinePresentation ||
      !isEditorialStudio(this.currentThemeRef)
    )
      return []

    const rows = [
      this.firstRow?.row,
      ...this.newRowsPositions.map((id) => this.uv.newRows[id]),
      ...this.shownRowPositions.map((position) => this.uv.rows?.[position]),
    ].filter((row) => row !== undefined)
    if (rows.length !== 1) return []
    const [row] = rows
    const visible = (element: FormGridElement): boolean => {
      if (element.type === 'section') return element.content.some(visible)
      if (element.type === 'section_with_sub_blocks')
        return element.subBlocks.some((block) => block.content.some(visible))
      if (element.element.type !== 'field') return true
      const index = element.element.index
      return Boolean(
        tryDicts<string, unknown>(
          'visible',
          row.values[index]?.attributes,
          this.formColumnAttributes(index),
          row.attributes,
          this.formAttributes,
        ) ?? true,
      )
    }
    const sections = this.gridBlocks.flatMap((block, blockIndex) => {
      if (block.type === 'element' || block.hasNoContent) return []
      if (block.type === 'section')
        return block.outlineTitle && visible(block)
          ? [{ key: String(blockIndex), title: block.outlineTitle }]
          : []
      return block.subBlocks.flatMap((section, index) =>
        section.outlineTitle && section.content.some(visible)
          ? [{ key: `${blockIndex}:${index}`, title: section.outlineTitle }]
          : [],
      )
    })
    return sections.length >= 4 ? sections : []
  }

  jumpToOutlineSection(key: string) {
    const form = this.$el as HTMLElement
    const targets = form.querySelectorAll<HTMLElement>(
      `[data-studio-form-section="${CSS.escape(key)}"]`,
    )
    const target = Array.from(targets).find(
      (section) => section.closest('.view-form') === form,
    )
    if (!target) return

    for (
      let element: HTMLElement | null = target;
      element && element !== form;
      element = element.parentElement
    ) {
      if (element instanceof HTMLDetailsElement) element.open = true
    }
    const heading =
      target.querySelector<HTMLElement>(':scope > .form_sub_block__title') ??
      target
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({
      block: 'start',
      inline: 'nearest',
      behavior: 'instant',
    })
  }

  @Watch('inlinePresentation')
  private resetInlineEditing() {
    this.activeField = null
  }

  private deletedOne = false
  toBeDeletedRef: RowRef | null = null

  private autoscrollTimer: number | null = null
  private autoscrollForward = true

  get showPagination() {
    return (
      this.uv.extra.lazyLoad.type === 'pagination' &&
      this.uv.rowLoadState.fetchedRowCount >=
        this.uv.extra.lazyLoad.pagination.perPage
    )
  }

  get useInfiniteScrolling() {
    return (
      this.uv.extra.lazyLoad.type === 'infinite_scroll' &&
      (!this.uv.rowLoadState.complete ||
        this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength <
          this.uv.rowLoadState.fetchedRowCount)
    )
  }

  get nextPageButton(): Button | null {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return null

    return {
      type: 'callback',
      icon: 'navigate_next',
      variant: interfaceButtonVariant,
      disabled:
        (this.uv.rowLoadState.complete && this.onLastPage) ||
        (this.uv.extra.lazyLoad.type === 'pagination' &&
          this.uv.extra.lazyLoad.pagination.loading),
      callback: () => this.goToNextPage(),
    }
  }

  get prevPageButton(): Button | null {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return null

    return {
      type: 'callback',
      icon: 'navigate_before',
      variant: interfaceButtonVariant,
      disabled: this.uv.extra.lazyLoad.pagination.currentPage === 0,
      callback: () => this.goToPrevPage(),
    }
  }

  get firstPageButton(): Button | null {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return null
    return {
      type: 'callback',
      icon: 'first_page',
      variant: interfaceButtonVariant,
      disabled: this.uv.extra.lazyLoad.pagination.currentPage === 0,
      callback: () => this.goToPage(0),
    }
  }

  private goToPrevPage() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return

    if (this.uv.extra.lazyLoad.pagination.currentPage > 0) {
      this.uv.extra.lazyLoad.pagination.currentPage--
    }
  }

  private goToNextPage() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return

    if (this.nextPageRequiresLoading) {
      this.uv.extra.lazyLoad.pagination.loading = true
      this.$emit('load-next-chunk', () => {
        if (this.uv.extra.lazyLoad.type !== 'pagination') return

        this.uv.extra.lazyLoad.pagination.loading = false
        this.uv.extra.lazyLoad.pagination.currentPage++
      })
    } else {
      this.uv.extra.lazyLoad.pagination.currentPage++
    }
  }

  private goToPage(page: number) {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return
    const { pagination } = this.uv.extra.lazyLoad
    const { rowLoadState } = this.uv

    const requiredRowNumber = (page + 1) * pagination.perPage

    if (requiredRowNumber <= rowLoadState.fetchedRowCount) {
      pagination.currentPage = page
    } else if (this.uv.rowLoadState.complete) {
      pagination.currentPage =
        Math.floor(rowLoadState.fetchedRowCount / pagination.perPage) - 1
    } else {
      pagination.loading = true
      this.$emit('load-entries', requiredRowNumber, () => {
        void this.$nextTick(() => {
          if (requiredRowNumber <= this.uv.rowLoadState.fetchedRowCount) {
            pagination.currentPage = page
          } else {
            // Not sure why do we need `- 1` here but doesn't need it in tables.
            pagination.currentPage =
              Math.floor(
                this.uv.rowLoadState.fetchedRowCount / pagination.perPage,
              ) - 1
          }
          pagination.loading = false
        })
      })
    }
  }

  private navigateToPage(page: number) {
    const params = new URLSearchParams(window.location.search)
    params.set('__p', String(page + 1))
    const url = `${window.location.pathname}?${params.toString()}`
    window.location.replace(url)
  }

  private handleAutoscroll() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return
    const pagination = this.uv.extra.lazyLoad.pagination
    const isComplete = this.uv.rowLoadState.complete
    const fetchedRowCount = this.uv.rowLoadState.fetchedRowCount
    const knownPages = this.pagesCount
    const effectivePages =
      knownPages !== null
        ? knownPages
        : isComplete
          ? Math.max(Math.ceil(fetchedRowCount / pagination.perPage), 0)
          : null
    const hasKnownPages = effectivePages !== null
    const lastPageIndex =
      hasKnownPages && effectivePages! > 0 ? effectivePages! - 1 : 0
    const canStepForward =
      !isComplete || !hasKnownPages || pagination.currentPage < lastPageIndex
    const hasMultiplePages = hasKnownPages && effectivePages! > 1
    const hasLastPage = hasKnownPages && effectivePages! > 0

    switch (pagination.autoscrollDirection) {
      case 'backward':
        if (pagination.currentPage > 0) {
          this.goToPrevPage()
        } else if (hasLastPage) {
          if (pagination.autoscrollRefresh) this.navigateToPage(lastPageIndex)
          else this.goToPage(lastPageIndex)
        } else if (pagination.autoscrollRefresh) {
          this.navigateToPage(0)
        }
        break

      case 'alternate':
        if (this.autoscrollForward) {
          if (!canStepForward) {
            this.autoscrollForward = false
            if (pagination.autoscrollRefresh) this.navigateToPage(0)
            else if (hasMultiplePages) this.goToPrevPage()
          } else {
            this.goToNextPage()
          }
        } else if (pagination.currentPage <= 0) {
          this.autoscrollForward = true
          if (pagination.autoscrollRefresh) {
            if (hasLastPage) this.navigateToPage(lastPageIndex)
            else this.navigateToPage(0)
          } else if (hasMultiplePages) {
            this.goToNextPage()
          }
        } else {
          this.goToPrevPage()
        }
        break

      default:
        if (!canStepForward) {
          if (pagination.autoscrollRefresh) this.navigateToPage(0)
          else this.goToPage(0)
        } else {
          this.goToNextPage()
        }
    }
  }

  private setupAutoscroll() {
    if (this.autoscrollTimer !== null) {
      clearInterval(this.autoscrollTimer)
      this.autoscrollTimer = null
    }
    if (this.uv.extra.lazyLoad.type !== 'pagination') return
    const seconds = this.uv.extra.lazyLoad.pagination.autoscrollSeconds
    if (!seconds || seconds <= 0) return
    this.autoscrollForward =
      this.uv.extra.lazyLoad.pagination.autoscrollDirection !== 'backward'
    this.autoscrollTimer = window.setInterval(
      () => this.handleAutoscroll(),
      seconds * 1000,
    )
  }

  get currentVisualPage() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return '0'

    return String((this.uv.extra.lazyLoad.pagination?.currentPage ?? 0) + 1)
  }

  @Watch('currentVisualPage')
  private updateCurrentPageToParent() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return
    if (!this.isTopLevel) return

    this.$emit(
      'update:current-page',
      this.uv.extra.lazyLoad.pagination.currentPage,
    )
  }

  private get onLastPage() {
    if (!this.uv.rows || this.uv.extra.lazyLoad.type !== 'pagination')
      return false

    const shownRowCount =
      this.uv.extra.lazyLoad.pagination.perPage *
      (this.uv.extra.lazyLoad.pagination.currentPage + 1)
    return this.uv.rowLoadState.fetchedRowCount <= shownRowCount
  }

  private pageRequiresLoading(page: number) {
    if (
      !this.uv.rows ||
      this.uv.rowLoadState.complete ||
      this.uv.extra.lazyLoad.type !== 'pagination'
    )
      return false

    const shownRowCount = this.uv.extra.lazyLoad.pagination.perPage * (page + 2)
    return this.uv.rowLoadState.fetchedRowCount < shownRowCount
  }

  private get nextPageRequiresLoading() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return false
    return this.pageRequiresLoading(
      this.uv.extra.lazyLoad.pagination.currentPage + 1,
    )
  }

  get pagesCount(): number | null {
    if (
      this.uv.extra.lazyLoad.type !== 'pagination' ||
      !this.uv.rowLoadState.complete
    )
      return null

    return Math.ceil(
      this.uv.rowLoadState.fetchedRowCount /
        this.uv.extra.lazyLoad.pagination.perPage,
    )
  }

  infiniteHandler(ev: StateChanger) {
    if (this.uv.extra.lazyLoad.type !== 'infinite_scroll') return

    this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength += showStep

    if (
      !this.uv.rowLoadState.complete &&
      this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength >
        this.uv.rowLoadState.fetchedRowCount
    ) {
      this.$emit('load-next-chunk', (result: boolean) => {
        if (this.uv.rowLoadState.complete) {
          if (this.uv.rowLoadState.fetchedRowCount !== 0) {
            ev.loaded()
          }
          ev.complete()
        } else {
          ev.loaded()
        }

        if (this.uv.extra.lazyLoad.type !== 'infinite_scroll') return
        this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength =
          this.uv.rowLoadState.fetchedRowCount
      })
    } else if (
      this.uv.rowLoadState.complete &&
      this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength >=
        this.uv.rowLoadState.fetchedRowCount
    ) {
      if (this.uv.rowLoadState.fetchedRowCount !== 0) {
        ev.loaded()
      }
      ev.complete()

      this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength =
        this.uv.rowLoadState.fetchedRowCount
    } else {
      ev.loaded()
    }
  }

  get firstRow(): { row: IFormExtendedRowCommon; ref: RowRef } | null {
    if (
      this.uv.newRowsOrder.length === 0 &&
      !this.uv.rows &&
      this.uv.emptyRow
    ) {
      return {
        row: this.uv.emptyRow,
        ref: { type: 'new' },
      }
    } else if (this.uv.newRowsOrder.length > 0) {
      return {
        row: this.uv.newRows[this.uv.newRowsOrder[0]],
        ref: { type: 'added', id: this.uv.newRowsOrder[0] },
      }
    } else {
      return null
    }
  }

  updateFirstRow(column: number, value: unknown) {
    const firstRow = this.firstRow
    if (firstRow) {
      return this.updateValue({ ...firstRow.ref, column }, value)
    }
    return undefined
  }

  // Because we treat the first added row specially we use only second+ new rows here.
  get newRowsPositions() {
    return this.uv.newRowsOrder.slice(1)
  }

  // When we only have one record displayed, we hide "Delete" button and add is an an action to menu instead.
  get useDeleteAction():
    | { type: 'show_with_ref'; ref: RowRef }
    | { type: 'show' }
    | { type: 'hide' } {
    if (
      this.businessModeEnabled &&
      this.uv.attributes['business_mode_disable_delete']
    ) {
      return { type: 'hide' }
    } else if (
      this.rowPositions.length === 0 &&
      this.newRowsPositions.length === 1
    ) {
      return {
        type: 'show_with_ref',
        ref: { type: 'added', id: this.newRowsPositions[0] },
      }
    } else if (
      this.rowPositions.length === 1 &&
      this.newRowsPositions.length === 0
    ) {
      return {
        type: 'show_with_ref',
        ref: { type: 'existing', position: this.rowPositions[0] },
      }
    } else {
      return { type: 'show' }
    }
  }

  get blockSizes(): number[] | null {
    const rawBlockSizes = this.formAttributes['block_sizes']
    if (!(rawBlockSizes instanceof Array)) {
      return null
    }
    const blockSizes = rawBlockSizes.map((x) => {
      const n = Math.round(Number(x))
      return Number.isInteger(n) ? Math.max(0, Math.min(n, 12)) : undefined
    })
    return blockSizes.every((x) => x !== undefined)
      ? (blockSizes as number[])
      : null
  }

  private get formMode(): string | null {
    return currentFormMode(this.uv)
  }

  get editorialStudentV2(): boolean {
    return (
      this.inlinePresentation &&
      editorialRecordLayout(this.uv.attributes) === 'wide'
    )
  }

  get editorialStudentMarketing(): boolean {
    return (
      this.inlinePresentation &&
      editorialRecordLayout(this.uv.attributes) === 'compact'
    )
  }

  private get formAttributes() {
    return (
      formModeAttributes(this.uv.attributes, this.formMode) ??
      this.uv.attributes
    )
  }

  private formColumnAttributes(index: number) {
    return formModeAttributes(this.uv.columnAttributes[index], this.formMode)
  }

  // Whether some nested user view is stretched across the whole form width.
  // Such views get a sticky header, which only works when no ancestor between
  // them and the page scroll container is a scroll container itself.
  get hasFullWidthNestedUserView(): boolean {
    const blockSizes = this.blockSizes
    // Without `block_sizes` the form is two-column, so nothing is full-width.
    if (blockSizes === null) return false

    const viewAttrs = this.formAttributes
    return this.uv.info.columns.some((_column, i) => {
      const columnAttrs = this.formColumnAttributes(i)
      const getColumnAttr = (name: string) =>
        tryDicts(name, columnAttrs, viewAttrs)
      if (getColumnAttr('control') !== 'user_view') return false
      if (!(getColumnAttr('visible') ?? true)) return false
      if (!this.columnInFormMode(getColumnAttr('form_mode_scope'))) return false

      const blockAttr = Number(getColumnAttr('form_block'))
      const blockNumber = Number.isNaN(blockAttr) ? 0 : blockAttr
      const block = Math.max(0, Math.min(blockNumber, blockSizes.length - 1))
      return blockSizes[block] === 12
    })
  }

  get gridBlocks(): FormGridElement[] {
    const viewAttrs = this.formAttributes
    const outlineEnabled =
      this.isRoot &&
      this.inlinePresentation &&
      isEditorialStudio(this.currentThemeRef)

    // Intermediate structure to collect elements per block, with sub-block info
    interface BlockCollector {
      size: number
      elements: {
        element: IGridInput<FormElement>
        subBlock?: number
        order?: number
        isUserView: boolean
      }[]
      hasSubBlocks: boolean
    }

    const blockSizes = this.blockSizes ?? [12]
    const collectors: BlockCollector[] = blockSizes.map((size) => ({
      size,
      elements: [],
      hasSubBlocks: false,
    }))

    // If 'block_sizes' attribute is not used or invalid,
    // then two-column layout is used.
    const inputWidth = this.blockSizes === null ? 6 : 12

    // Add columns to blocks
    this.uv.info.columns.forEach((columnInfo, i) => {
      const columnAttrs = this.formColumnAttributes(i)
      const getColumnAttr = (name: string) =>
        tryDicts(name, columnAttrs, viewAttrs)
      const isUserView =
        Boolean(getColumnAttr('control') === 'user_view') ?? false

      const visible = Boolean(getColumnAttr('visible') ?? true)
      if (
        !visible ||
        !this.columnInFormMode(getColumnAttr('form_mode_scope'))
      ) {
        return
      }

      const blockAttr = Number(getColumnAttr('form_block'))
      const blockNumber = Number.isNaN(blockAttr) ? 0 : blockAttr
      const block = Math.max(0, Math.min(blockNumber, blockSizes.length - 1))

      const subBlockAttr = getColumnAttr('form_sub_block')
      const subBlockNumber =
        subBlockAttr !== undefined && subBlockAttr !== null
          ? Number(subBlockAttr)
          : undefined
      const subBlock =
        subBlockNumber !== undefined && !Number.isNaN(subBlockNumber)
          ? subBlockNumber
          : undefined
      if (subBlock !== undefined) {
        collectors[block].hasSubBlocks = true
      }

      const captionAttr = rawToUserString(getColumnAttr('caption'))
      const caption = captionAttr ?? columnInfo.name

      const autofocus = columnInfo?.name === this.autofocusElementName

      const element: IGridInput<IElementField> = {
        type: 'element',
        size: inputWidth,
        isUserView,
        element: {
          type: 'field',
          index: i,
          columnInfo,
          caption,
          forceCaption: Boolean(captionAttr),
          autofocus,
        },
      }
      const rawOrder = getColumnAttr('form_order')
      const order =
        typeof rawOrder === 'number' && Number.isFinite(rawOrder)
          ? rawOrder
          : undefined
      collectors[block].elements.push({ element, subBlock, order, isUserView })
    })

    for (const [block, { elements }] of collectors.entries()) {
      const sectionOrders = viewAttrs['form_sub_block_order'] as
        | Record<string, unknown>
        | undefined
      const sectionOrder = sectionOrders?.[String(block)]
      if (
        Array.isArray(sectionOrder) ||
        elements.some(({ order }) => order !== undefined)
      ) {
        const sectionIndex = (section: number | undefined) => {
          const index = Array.isArray(sectionOrder)
            ? sectionOrder.indexOf(section)
            : -1
          return index < 0 ? Number.MAX_SAFE_INTEGER : index
        }
        elements.sort(
          (a, b) =>
            sectionIndex(a.subBlock) - sectionIndex(b.subBlock) ||
            (a.order ?? Number.MAX_SAFE_INTEGER) -
              (b.order ?? Number.MAX_SAFE_INTEGER),
        )
      }
    }

    // Handle deprecated form_buttons
    const formButtons = viewAttrs['form_buttons']
    if (formButtons !== undefined && Array.isArray(formButtons)) {
      console.warn(
        '@form_buttons attribute deprecated,  will be deleted future.',
      )

      formButtons.forEach((buttons, i) => {
        const blockAttr = Number(buttons['form_block'])
        const blockNumber = Number.isNaN(blockAttr) ? 0 : blockAttr
        const block = Math.max(0, Math.min(blockNumber, blockSizes.length - 1))

        const actions: IButtonAction[] = []
        if (Array.isArray(buttons['actions'])) {
          buttons['actions'].forEach((action) => {
            const name = rawToUserString(action.name)
            if (name === null) {
              return
            }
            if (typeof action.variant !== 'string') {
              return
            }
            const link = attrToLink(action)
            if (link === null) {
              return
            }
            actions.push({ name: action.name, variant: action.variant, link })
          })
        }

        if (actions.length > 0) {
          const element: IGridInput<IElementButtons> = {
            type: 'element',
            size: 12,
            element: {
              type: 'buttons',
              actions,
            },
          }
          collectors[block].elements.push({ element, isUserView: false })
        }
      })
    }

    // Parse sub_block_titles: { "0": { "0": "Title", "1": "Title2" }, ... }
    const subBlockTitlesAttr = viewAttrs['sub_block_titles']
    const getSubBlockTitle = (
      blockIdx: number,
      subBlockIdx: number,
    ): string | undefined => {
      if (subBlockTitlesAttr && typeof subBlockTitlesAttr === 'object') {
        const blockTitles = (subBlockTitlesAttr as Record<string, any>)[
          String(blockIdx)
        ]
        if (blockTitles && typeof blockTitles === 'object') {
          const title = (blockTitles as Record<string, any>)[
            String(subBlockIdx)
          ]
          return typeof title === 'string' ? title : undefined
        }
      }
      return undefined
    }

    const sectionAttribute = (
      name: string,
      block: number,
      section: number,
    ): unknown => {
      const blocks = viewAttrs[name]
      if (!blocks || typeof blocks !== 'object') return undefined
      const sections = (blocks as Record<string, unknown>)[String(block)]
      if (!sections || typeof sections !== 'object') return undefined
      return (sections as Record<string, unknown>)[String(section)]
    }

    // Parse sub_block_colors: { "0": { "0": "#e74c3c", "1": "#3498db" }, ... }
    const subBlockColorsAttr = viewAttrs['sub_block_colors']
    const getSubBlockColor = (
      blockIdx: number,
      subBlockIdx: number,
    ): string | undefined => {
      if (this.formSubBlockMonochromeEnabled) return undefined
      if (subBlockColorsAttr && typeof subBlockColorsAttr === 'object') {
        const blockColors = (subBlockColorsAttr as Record<string, any>)[
          String(blockIdx)
        ]
        if (blockColors && typeof blockColors === 'object') {
          const color = (blockColors as Record<string, any>)[
            String(subBlockIdx)
          ]
          return typeof color === 'string' ? color : undefined
        }
      }
      return undefined
    }

    const blockAnchors = new Map<number, string>()
    const shortcutsAttr = viewAttrs['form_sub_block_shortcuts']
    const getShortcuts = (block: number, section: number) => {
      if (!shortcutsAttr || typeof shortcutsAttr !== 'object') return undefined
      const sections = (shortcutsAttr as Record<string, any>)[String(block)]
      const targets = sections?.[String(section)]
      if (!Array.isArray(targets)) return undefined
      return targets.flatMap((targetBlock) => {
        if (!Number.isInteger(targetBlock) || !collectors[targetBlock])
          return []
        const entry = collectors[targetBlock].elements[0]?.element.element
        if (entry?.type !== 'field') return []
        const target = this.$id(`form-block-${targetBlock}`)
        blockAnchors.set(targetBlock, target)
        return [{ title: this.$ustOrEmpty(entry.caption), target }]
      })
    }
    collectors.forEach(({ elements }, block) => {
      for (const { subBlock } of elements) {
        if (subBlock !== undefined) getShortcuts(block, subBlock)
      }
    })

    const buildSubBlock = (
      block: number,
      section: number,
      fields: IGridInput<FormElement>[],
    ): IGridSubBlock<FormElement> => {
      const hasCard = section >= 0
      const configuredTitle = hasCard
        ? getSubBlockTitle(block, section)
        : undefined
      const collapsible =
        Boolean(configuredTitle) &&
        sectionAttribute('form_sub_block_collapsible', block, section) === true
      const [first] = fields
      const usesNestedTitle =
        this.inlinePresentation &&
        !collapsible &&
        fields.length === 1 &&
        first.isUserView &&
        first.element.type === 'field' &&
        configuredTitle === this.$ustOrEmpty(first.element.caption)
      const title = usesNestedTitle ? undefined : configuredTitle
      let content: FormGridElement[] = fields
      let splitColumns = false

      const insetFields = sectionAttribute(
        'form_sub_block_inset_fields',
        block,
        section,
      )
      const splitFields = sectionAttribute(
        'form_sub_block_split_fields',
        block,
        section,
      )
      if (Array.isArray(insetFields)) {
        const isInsetField = (field: FormGridElement) =>
          insetFields.includes(gridFieldName(field))
        const inset = fields.filter(isInsetField)
        if (inset.length > 0) {
          content = [
            ...fields.filter((field) => !isInsetField(field)),
            { type: 'section', size: 12, inset: true, content: inset },
          ]
        }
      } else if (Array.isArray(splitFields)) {
        const isLeftField = (field: FormGridElement) =>
          splitFields.includes(gridFieldName(field))
        const left = fields.filter(isLeftField)
        const right = fields.filter((field) => !isLeftField(field))
        if (left.length > 0 && right.length > 0) {
          content = [
            { type: 'section', size: 6, content: left },
            { type: 'section', size: 6, content: right },
          ]
          splitColumns = true
        }
      }

      return {
        hasCard,
        resizeKey: `sub:${block}:${section}:${gridFieldName(first) ?? ''}`,
        title,
        outlineTitle: outlineEnabled
          ? configuredTitle?.trim() ||
            (hasCard ? nestedOutlineTitle(fields) : undefined)
          : undefined,
        shared:
          sectionAttribute('form_sub_block_shared', block, section) === true,
        collapsible,
        color: hasCard ? getSubBlockColor(block, section) : undefined,
        splitColumns,
        shortcuts: getShortcuts(block, section),
        content,
      }
    }

    const nestedOutlineTitle = (
      fields: FormGridElement[],
    ): string | undefined => {
      const [first] = fields
      return fields.length === 1 &&
        first.type === 'element' &&
        first.isUserView &&
        first.element.type === 'field' &&
        first.element.forceCaption
        ? this.$ustOrEmpty(first.element.caption).trim() || undefined
        : undefined
    }

    // Build final grid blocks
    const result: FormGridElement[] = collectors.map((collector, blockIdx) => {
      if (!collector.hasSubBlocks) {
        // Legacy path: this block has no sub-blocks, return a plain section
        const content = collector.elements.map((e) => e.element)
        const singleUserViewSection =
          content.length === 1 && collector.elements[0]?.isUserView
        return {
          type: 'section' as const,
          size: collector.size,
          content,
          outlineTitle: outlineEnabled
            ? nestedOutlineTitle(content)
            : undefined,
          singleUserViewSection,
          hasNoContent: content.length === 0,
          anchor: blockAnchors.get(blockIdx),
          resizeKey: blockIdx,
          resizeGlobal:
            collector.size === 12 &&
            collector.elements.some((entry) => entry.isUserView),
        }
      }

      // Sub-block path: process elements in sequential order to preserve visual positions.
      // Consecutive elements sharing the same form_sub_block key are grouped into one subBlock.
      // Elements without form_sub_block (key = -1) form their own inline subBlock at their position.
      const subBlocks: IGridSubBlock<FormElement>[] = []
      const subBlockKeys: number[] = []
      let currentKey = -2 // sentinel: no active group
      let currentElements: IGridInput<FormElement>[] = []
      for (const entry of collector.elements) {
        const key = entry.subBlock ?? -1
        if (key !== currentKey) {
          if (currentElements.length > 0) {
            subBlocks.push(buildSubBlock(blockIdx, currentKey, currentElements))
            subBlockKeys.push(currentKey)
          }
          currentKey = key
          currentElements = []
        }
        currentElements.push(entry.element)
      }
      if (currentElements.length > 0) {
        subBlocks.push(buildSubBlock(blockIdx, currentKey, currentElements))
        subBlockKeys.push(currentKey)
      }

      const pairs = viewAttrs['form_sub_block_pair'] as
        | Record<string, unknown>
        | undefined
      const paired = pairedSubBlocks(subBlockKeys, pairs?.[String(blockIdx)])
      subBlocks.forEach((subBlock, index) => {
        subBlock.paired = paired.includes(subBlockKeys[index])
      })

      const totalElements = collector.elements.length
      return {
        type: 'section_with_sub_blocks' as const,
        size: collector.size,
        subBlocks,
        hasNoContent: totalElements === 0,
        stack:
          Array.isArray(viewAttrs['form_stack_blocks']) &&
          viewAttrs['form_stack_blocks'].includes(blockIdx),
        anchor: blockAnchors.get(blockIdx),
        resizeKey: blockIdx,
        resizeGlobal:
          collector.size === 12 &&
          collector.elements.some((entry) => entry.isUserView),
      }
    })

    return result
  }

  private columnInFormMode(scope: unknown): boolean {
    return (
      this.formMode === null ||
      typeof scope !== 'string' ||
      scope === this.formMode
    )
  }

  private async init() {
    if (this.isTopLevel) {
      this.$emit(
        'update:body-style',
        `
        @media print {
            @page {
                size: portrait;
            }
        }
      `,
      )
    }

    // Almost dirty hack for saving forms for new entries which has no (required && empty) fields.
    if (this.firstRow) {
      const isNewEntry = this.uv.args.args === null
      if (isNewEntry) {
        const columnNotRequired = (column: IResultColumnInfo) =>
          !column.mainField ||
          column.mainField.field.isNullable ||
          column.mainField.field.defaultValue !== undefined
        const canBeSavedImmediately =
          this.uv.info.columns.every(columnNotRequired)
        if (canBeSavedImmediately) {
          const firstColumnIndex = this.uv.info.columns.findIndex(
            (c) => c.mainField,
          )
          if (firstColumnIndex !== -1) {
            await this.updateValue(
              { ...this.firstRow.ref, column: firstColumnIndex },
              this.firstRow.row.values[firstColumnIndex].value ?? '',
            )
          }
        }
      }
    }
  }

  private get autofocusElementName(): string | null {
    if (!this.firstRow) return null
    const isNewEntry = this.uv.args.args === null
    if (!isNewEntry) return null

    const columnRequiredAndEmpty = (column: IResultColumnInfo) =>
      column.mainField &&
      !column.mainField.field.isNullable &&
      column.mainField.field.defaultValue === undefined &&
      !(column.name in this.defaultValues)
    const columnNotRequiredAndEmpty = (column: IResultColumnInfo) =>
      column.mainField &&
      column.mainField.field.defaultValue === undefined &&
      !(column.name in this.defaultValues)
    const firstRequiredColumn = this.uv.info.columns.find(
      columnRequiredAndEmpty,
    )
    const columnToFocus =
      firstRequiredColumn ??
      this.uv.info.columns.find(columnNotRequiredAndEmpty)
    return columnToFocus?.name ?? null
  }

  get buttons() {
    const buttons: Button[] = []
    const deleteRef = this.useDeleteAction
    if (deleteRef.type === 'show_with_ref') {
      buttons.push({
        icon: 'delete_outline',
        caption: this.$t('delete').toString(),
        callback: () => this.confirmDelete(deleteRef.ref),
        variant: themeVariantAttribute('danger'),
        type: 'callback',
      })
    }
    return buttons
  }

  confirmDelete(ref: RowRef) {
    this.toBeDeletedRef = ref
    showDialog(this.$id('confirmDelete'))
  }

  deleteRowAndSignal() {
    this.deleteRow(this.toBeDeletedRef!)
    this.deletedOne = true
  }

  @Watch('buttons', { deep: true, immediate: true })
  private updateButtons() {
    this.$emit('update:buttons', this.buttons)
  }

  private created() {
    void this.init()
  }

  @Watch('uv')
  private uvChanged(uv: IFormCombinedUserView, oldUv: IFormCombinedUserView) {
    if (this.inlinePresentation && !deepEquals(uv.args, oldUv.args)) {
      this.resetInlineEditing()
    }
    void this.init()

    // Select row automatically if saved with a button.
    if (this.selectionMode && !this.autoSaved && this.uv.rows?.length === 1) {
      const row = this.uv.rows[0]
      if (row.oldAddedId !== undefined) {
        this.$emit('select', this.uv.rows[0].extra.selectionEntry)
      }
    }
  }

  private get initialPage() {
    return !this.isRoot ||
      this.query === null ||
      this.query.root.page === null ||
      this.query.root.page < 1
      ? null
      : this.query.root.page
  }

  @Watch('uv', { immediate: true })
  private uvInit(newUv: any, oldUv: any) {
    if (oldUv) return // Fire method once.

    if (
      this.initialPage !== null &&
      this.uv.extra.lazyLoad.type === 'pagination'
    ) {
      this.goToPage(this.initialPage)
    }
  }

  @Watch('rowPositions')
  private returnIfEmpty() {
    // Go back if we removed all entries.
    if (
      this.isRoot &&
      this.deletedOne &&
      this.rowPositions.length === 0 &&
      this.uv.newRowsOrder.length === 0
    ) {
      this.deletedOne = false // In case we end up in the same uv.
      this.$emit('goto-previous')
    }
  }

  protected mounted() {
    this.setupAutoscroll()
  }

  protected beforeUnmount() {
    if (this.autoscrollTimer !== null) {
      clearInterval(this.autoscrollTimer)
    }
  }

  get rowPositions() {
    if (this.uv.rows === null) {
      return []
    } else {
      return mapMaybe(
        (row, rowI) => (row.deleted ? undefined : rowI),
        this.uv.rows,
      )
    }
  }

  get shownRowPositions() {
    if (this.uv.extra.lazyLoad.type === 'pagination') {
      const start =
        this.uv.extra.lazyLoad.pagination.currentPage *
        this.uv.extra.lazyLoad.pagination.perPage
      const end = start + this.uv.extra.lazyLoad.pagination.perPage
      return this.rowPositions.slice(start, end)
    } else if (this.uv.extra.lazyLoad.type === 'infinite_scroll') {
      return this.rowPositions.slice(
        0,
        this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength,
      )
    } else {
      throw new Error('Wrong lazyLoad type')
    }
  }

  get containsOnlyOneIframe() {
    return (
      this.uv.columnAttributes.length === 1 &&
      this.uv.columnAttributes[0].control === 'iframe'
    )
  }

  get uiAnimationsEnabled(): boolean {
    return this.$store.state.settings.current.getEntry(
      'ui_animations_enabled',
      Boolean,
      true,
    )
  }

  private get formSubBlockMonochromeEnabled(): boolean {
    return this.$store.state.settings.current.getEntry(
      'form_sub_block_monochrome',
      Boolean,
      false,
    )
  }
}

export default toNative(UserViewForm)
</script>

<style lang="scss" scoped>
.view-form {
  transform-origin: center top;
  animation: form-screen-enter 0.34s cubic-bezier(0.16, 1, 0.3, 1);
  background-color: var(--userview-background-color);
  /* Don't use `height: 100%` here! It breaks table lazy-loading */
  padding: 1.875rem 2.25rem !important;
  overflow-x: hidden;
  overflow-y: auto;
  color: var(--form-foregroundColor);

  @include mobile {
    padding: 1rem !important;
  }

  /* `overflow-y: auto` here never actually scrolls (the height follows the
     content), but it still makes a scroll container, and sticky headers of
     nested user views would resolve against it and never move. Glass themes
     already drop the overflow globally; do it for the rest when needed. */
  &.has-full-width-nested-userview:not(.contains-only-one-iframe) {
    overflow: visible;
  }

  &.contains-only-one-iframe {
    flex: 1;
    padding: 0 !important;
    height: 100%;
    min-height: 0;
    overflow: hidden;

    :deep(.first_level_grid_block),
    :deep(.first_level_grid_block > .layout-row),
    :deep(.first_level_grid_block > .layout-row > .layout-col),
    :deep(.element-block),
    :deep(.element-block) > div,
    :deep(.element-block) > div > span,
    :deep(.element-block) > div > span > div,
    :deep(.row-override),
    :deep(.input_container),
    :deep(.input-slot),
    :deep(.iframe-container) {
      margin-bottom: 0 !important;
      height: 100%;
    }

    :deep(.border-label) {
      display: none;
    }

    :deep(.layout-container--fluid),
    :deep(.form_container),
    :deep(.form-entry),
    :deep(.layout-row--flush),
    :deep(.layout-row--flush > .layout-col--grow),
    :deep(.form_container > .layout-row),
    :deep(.form_container > .layout-row > .layout-col) {
      height: 100%;
    }
  }
}

.view-form.animations-disabled {
  animation: none !important;
}

@keyframes form-screen-enter {
  from {
    transform: translateY(0.75rem);
    opacity: 0;
  }

  to {
    transform: translateY(0);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .view-form {
    animation: none;
  }
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 0.7rem;

  .pagination {
    display: flex;
    justify-content: center;
    align-items: center;

    .current-page-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      min-width: 3rem; /* To fit at least `99/99` without changing width */
    }

    .pages-count {
      color: var(--default-foregroundDarkerColor);
    }
  }
}

@media print {
  .view-form {
    background-color: white;
  }
}
</style>
