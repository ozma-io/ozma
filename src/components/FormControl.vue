<i18n>
    {
        "en": {
            "yes": "Yes",
            "no": "No",
            "boolean_null": "Empty",
            "invalid_uv": "Nested user view rows should be JSON objects with 'ref' and 'args' defined",
            "iframe_no_markup": "Iframe requires `iframe_markup`, `iframe_src` or `iframe_srcdoc` attribute",
            "data_will_load_after_save": "Data will load after save",
            "select_view": "Add in modal window",
            "invalid_value": "Enter a valid value",
            "required_value": "Enter a value"
        },
        "ru": {
            "yes": "Да",
            "no": "Нет",
            "boolean_null": "Пусто",
            "invalid_uv": "Столбцы со вложенными представлениями должны быть JSON-объектами с заданными полями 'ref' и 'args'",
            "iframe_no_markup": "Для Iframe необходим атрибут `iframe_markup`, `iframe_src` или `iframe_srcdoc`",
            "data_will_load_after_save": "Данные загрузятся после сохранения",
            "select_view": "Создать во вложенном окне",
            "invalid_value": "Введите допустимое значение",
            "required_value": "Заполните поле"
        },
        "es": {
            "yes": "Sí",
            "no": "No",
            "boolean_null": "Vacio",
            "invalid_uv": "Las filas de vista de usuario añadidas deben ser objetos JSON con `ref`` y `args` definidos",
            "iframe_no_markup": "Iframe requiere el atributo `iframe_markup`, `iframe_src` o `iframe_srcdoc`",
            "data_will_load_after_save": "Los datos se cargarán después de guardar",
            "select_view": "Añadir la  ventana modal",
            "invalid_value": "Introduzca un valor válido",
            "required_value": "Introduzca un valor"
        }
    }
</i18n>

<template>
  <div
    :class="{
      'form-control--editorial-table-text': editorialTableText,
      'form-control--editorial-table-calendar': editorialTableCalendar,
    }"
    style="width: 100%"
  >
    <InputSlot
      v-if="
        inputType.name !== 'user_view' && inputType.name !== 'empty_user_view'
      "
      :modal-only="modalOnly"
      :is-cell-edit="isCellEdit"
      :label="usedCaption"
      :background-color="cellColor"
      :color-variant-attribute="colorVariantAttribute"
      :text-align="textAlign"
      :modal="
        $isMobile &&
        (forceModalOnMobile ||
          (isMultiline &&
            !(inlinePresentation && inputType.name === 'codeeditor')))
      "
      :required="!isNullable"
      :disabled="isDisabled"
      :hide-required-and-disabled-icons="hideRequiredAndDisabledIcons"
      :empty="valueIsNull"
      :inline="inlineField"
      @close-modal-input="$emit('close-modal-input')"
      @inline-open="openInline"
      @inline-accept="acceptInline"
      @inline-cancel="cancelInline"
      @update-boolean="updateInlineBoolean"
      @goto="$emit('goto', $event)"
      @focus="onFocus"
      @blur="onBlur"
    >
      <template #default="iSlot">
        <Errorbox v-if="inputType.name === 'error'" :message="inputType.text" />
        <Input
          v-else-if="inputType.name === 'text'"
          :value="textValue"
          :qrcode-input="isQRCodeInput"
          :is-cell-edit="isCellEdit"
          :editorial-cell="editorialTableText"
          :disabled="isDisabled"
          :required="!isNullable"
          :autofocus="autofocus || iSlot.autofocus"
          :text-align="textAlign"
          :background-color="cellColor"
          @input="updateValue"
          @focus="iSlot.onFocus"
          @blur="iSlot.onBlur"
          @enter-pressed="onControlEnter"
          @tab-pressed="$emit('close-modal-input', $event)"
        />
        <Textarea
          v-else-if="
            (inputType.name === 'textarea' && !inlineMarkdownVisual) ||
            (isInlineEditing &&
              inlineField &&
              inlineField.markdownHint &&
              iSlot.markdownRaw)
          "
          :value="isInlineEditing ? textValue : value"
          :is-cell-edit="isCellEdit"
          :inline-editor="isInlineEditing"
          :disabled="isDisabled"
          :height="isInlineEditing ? null : customHeight"
          :required="!isNullable"
          :autofocus="autofocus || iSlot.autofocus"
          :text-align="textAlign"
          :background-color="cellColor"
          @update:value="updateValue"
          @focus="iSlot.onFocus"
          @blur="iSlot.onBlur"
        />
        <Input
          v-else-if="inputType.name === 'array'"
          :value="textValue"
          :is-cell-edit="isCellEdit"
          :disabled="isDisabled"
          :required="!isNullable"
          :autofocus="autofocus || iSlot.autofocus"
          :background-color="cellColor"
          @input="updateValue"
          @focus="iSlot.onFocus"
          @blur="iSlot.onBlur"
          @enter-pressed="onControlEnter"
          @tab-pressed="$emit('close-modal-input', $event)"
        />
        <Calendar
          v-else-if="inputType.name === 'calendar'"
          ref="control"
          :value="editorValue"
          :autofocus="autofocus || iSlot.autofocus"
          :is-cell-edit="isCellEdit"
          :editorial-cell="editorialTableCalendar"
          :show-time="inputType.showTime"
          :time-step="inputType.timeStep ? inputType.timeStep : undefined"
          :time-default="
            inputType.timeDefault ? inputType.timeDefault : undefined
          "
          :format="inputType.format ? inputType.format : undefined"
          :required="!isNullable"
          :disabled="isDisabled"
          :background-color="cellColor"
          @focus="iSlot.onFocus"
          @blur="iSlot.onBlur"
          @enter-pressed="onControlEnter"
          @tab-pressed="$emit('close-modal-input', $event)"
          @update:value="updateValue"
        />
        <ValueSelect
          v-else-if="inputType.name === 'select'"
          ref="control"
          :single="inputType.single"
          :value="editorValue"
          :label="usedCaption"
          :options="inputType.options"
          :compact-choices="isInlineEditing && inlineSingleClick"
          :height="customHeight"
          :autofocus="selectAutofocus(iSlot.autofocus)"
          :required="!isNullable"
          :disabled="isDisabled"
          :is-cell-edit="isCellEdit"
          :background-color="cellColor"
          :option-color-variant-attribute="optionColorVariantAttribute"
          @update:value="updateValue"
          @focus="iSlot.onFocus"
          @blur="iSlot.onBlur"
          @escape="cancelInline"
        />
        <ArrayReferenceField
          v-else-if="inputType.name === 'array_select'"
          ref="control"
          :value="editorValue"
          :label="usedCaption"
          :options-view="inputType.optionsView"
          :reference-entity="inputType.entity"
          :link-attr="inputType.linkAttr"
          :height="customHeight"
          :autofocus="selectAutofocus(iSlot.autofocus)"
          :required="!isNullable"
          :disabled="isDisabled"
          :background-color="cellColor"
          :home-schema="homeSchema"
          :compact-mode="compactMode"
          :option-color-variant-attribute="optionColorVariantAttribute"
          :option-variant-mapping="attributeMappings['option_variant']"
          @update:value="updateValue"
          @popup-opened="iSlot.onFocus"
          @popup-closed="iSlot.onBlur"
          @escape="cancelInline"
        />
        <CodeEditor
          v-else-if="inputType.name === 'codeeditor'"
          ref="control"
          :language="inputType.language"
          :is-modal="iSlot.modal"
          :style="inputType.style"
          :content="textValue"
          :read-only="isDisabled"
          :autofocus="autofocus || iSlot.autofocus"
          :required="!isNullable"
          @update:content="updateValue"
          @focus="iSlot.onFocus"
          @blur="iSlot.onBlur"
        />
        <MarkdownEditor
          v-else-if="inputType.name === 'markdown' || inlineMarkdownVisual"
          ref="control"
          :height="customHeight"
          :edit-type="
            inlineMarkdownVisual
              ? 'wysiwyg'
              : inputType.name === 'markdown'
                ? inputType.editType
                : 'markdown'
          "
          :inline="inlineMarkdownVisual"
          :content="textValue"
          :read-only="isDisabled"
          :autofocus="autofocus || iSlot.autofocus"
          :required="!isNullable"
          @update:content="updateValue"
          @focus="iSlot.onFocus"
          @blur="iSlot.onBlur"
        />
        <input
          v-else-if="inputType.name === 'check'"
          ref="control"
          type="checkbox"
          :checked="value === true"
          :autofocus="autofocus || iSlot.autofocus"
          :class="[
            'form-control-panel_checkbox',
            { 'form-control-panel_checkbox_req': isAwaited && !disableColor },
          ]"
          :disabled="isDisabled"
          :required="!isNullable"
          @input="updateCheckbox"
          @focus="iSlot.onFocus"
          @blur="iSlot.onBlur"
        />
        <QRCode
          v-else-if="inputType.name === 'qrcode'"
          :id="typeof value === 'number' ? value : undefined"
          :entity="inputType.ref"
          :height="customHeight"
        />
        <BarCodePrint
          v-else-if="inputType.name === 'barcode'"
          ref="control"
          :content="textValue"
          :format="inputType.format"
        />
        <ButtonsPanel
          v-else-if="inputType.name === 'buttons'"
          :buttons="inputType.buttons"
          @goto="$emit('goto', $event)"
        />
        <IframeControl
          v-else-if="inputType.name === 'iframe'"
          :iframe-ref="'ref' in inputType ? inputType.ref : undefined"
          :src="'src' in inputType ? inputType.src : undefined"
          :srcdoc="'srcdoc' in inputType ? inputType.srcdoc : undefined"
          :value="value"
          :height="customHeight"
          @update:value="updateValue($event)"
          @goto="$emit('goto', $event)"
        />
        <div v-else-if="inputType.name === 'static_text'">
          {{ textValue }}
        </div>
        <img v-else-if="inputType.name === 'static_image'" :src="textValue" />
        <ReferenceField
          v-else-if="inputType.name === 'reference'"
          ref="control"
          :is-cell-edit="isCellEdit"
          :value="editorValue"
          :pun="inlineDraft ? undefined : pun"
          :referencing-field="fieldRef"
          :referencing-row-id="rowId"
          :label="usedCaption"
          :select-views="inputType.selectViews"
          :height="customHeight"
          :reference-entity="inputType.entity"
          :options-view="inputType.optionsView"
          :link-attr="inputType.linkAttr"
          :home-schema="homeSchema"
          :autofocus="selectAutofocus(iSlot.autofocus)"
          :nullable="isNullable"
          :disabled="isDisabled"
          :background-color="cellColor"
          :qrcode-input="isQRCodeInput"
          :scope="scope"
          :compact-mode="compactMode"
          :option-color-variant-attribute="optionColorVariantAttribute"
          :option-variant-mapping="attributeMappings['option_variant']"
          @update:buttons="buttons = $event"
          @popup-opened="iSlot.onFocus"
          @popup-closed="iSlot.onBlur"
          @escape="cancelInline"
          @update:value="updateValue($event)"
          @goto="$emit('goto', $event)"
        />
      </template>
    </InputSlot>
    <div
      v-else
      :class="[
        'nested-userview',
        {
          mobile: $isMobile,
          'fixed-height': customHeight !== null && !nestedContentFits,
        },
      ]"
      :style="nestedUserViewStyle"
    >
      <div v-if="inputType.name == 'empty_user_view'">
        <div class="nested-menu">
          <!-- `tabindex` is required for closing tooltip on blur -->
          <label
            v-tooltip.click.blur.bottom.noninteractive
            tabindex="0"
            class="input_label not-loaded"
            :title="$ustOrEmpty(usedCaption)"
          >
            {{ $ustOrEmpty(usedCaption) }}
          </label>
        </div>
        <div class="empty_userview_text">
          {{ $t('data_will_load_after_save') }}
        </div>
      </div>
      <HeaderPanel
        v-else-if="inputType.name === 'user_view'"
        ref="headerPanel"
        type="component"
        :title="usedCaption"
        :buttons="buttons"
        :is-enable-filter="enableFilter"
        :view="inputType"
        :filter-string="filterString"
        :record-count="nestedRowCount"
        :is-loading="isUserViewLoading"
        :argument-editor-props="argumentEditorProps"
        @update:filter-string="filterString = $event"
        @goto="$emit('goto', $event)"
      />
      <div
        v-if="inputType.name === 'user_view'"
        ref="nestedBox"
        :style="{
          backgroundColor: cellColor ?? undefined,
          height: `${customHeight}px`,
        }"
      >
        <NestedUserView
          ref="control"
          :args="inputType.args"
          :default-values="inputType.defaultValues"
          :scope="scope"
          :level="level + 1"
          :filter-string="filterString"
          :in-container="customHeight !== null"
          :argument-editor-props="argumentEditorProps"
          @update:buttons="buttons = $event"
          @update:enable-filter="enableFilter = $event"
          @update:is-loading="isUserViewLoading = $event"
          @update:row-count="nestedRowCount = $event"
          @update:title="title = $event"
          @goto="$emit('goto', $event)"
          @update:argument-editor-props="argumentEditorProps = $event"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineAsyncComponent, markRaw } from 'vue'
import { toNative, Component, Vue, Prop, Watch } from 'vue-facing-decorator'
import type {
  AttributesMap,
  FieldType,
  IFieldRef,
  RowId,
  ValueType,
} from '@ozma-io/ozmadb-js/client'
import { z } from 'zod'
import { IEntityRef } from '@ozma-io/ozmadb-js/client'
import { namespace } from '@/state/decorators'

import { eventBus } from '@/eventBus'
import { getFieldAttributes } from '@/field_attributes'
import { valueFromRaw, valueIsNull, valueToText } from '@/values'
import { IQuery, attrToQuerySelf, attrObjectToQuery } from '@/state/query'
import { ISelectOption } from '@/components/multiselect/MultiSelect.vue'
import { AutoSaveLock } from '@/state/staging_changes'
import { AutoSaveLockHolder } from '@/state/auto_save_lock'

import {
  colorVariantFromAttribute,
  colorVariantFromCellColor,
  extractOptionVariantCase,
} from '@/utils_colors'
import type { ColorVariantAttribute, IThemeRef } from '@/utils_colors'
import { isEditorialTheme } from '@/utils/glass2'
import type { Button } from '@/components/buttons/buttons'
import { attrToButtons } from '@/components/buttons/buttons'
import FormInputPlaceholder from '@/components/FormInputPlaceholder.vue'
import type { MarkdownEditType } from '@/components/editors/MarkdownEditor.vue'
import { IReferenceSelectAction } from '@/components/ReferenceMultiSelect.vue'
import { attrToLinkRef, EntityRef } from '@/links'
import { IIframeRef } from '@/api'
import { ITime } from '@/components/Calendar.vue'
import type { ConvertedBoundAttributesMap } from '@/user_views/combined'
import { formatRawValue, tryFormatRawValue } from '@/user_views/format'
import { UserString, isOptionalUserString } from '@/state/translations'
import { findLink } from '@/utils'
import type { IInlineField } from '@/components/form/InlineField.vue'
import { IArgumentEditorProps } from './ArgumentEditor.vue'

interface ITextType {
  name: 'text'
  type: 'text' | 'number'
  style: Record<string, unknown>
}

interface ITextAreaType {
  name: 'textarea'
  style: Record<string, unknown>
}

interface ICodeEditorType {
  name: 'codeeditor'
  language: string
  style: Record<string, unknown>
}

interface IQRCodeType {
  name: 'qrcode'
  ref: IEntityRef
}

interface IBarCodeType {
  name: 'barcode'
  format?: string
}

type IIframeType =
  | {
      name: 'iframe'
      src: string
    }
  | {
      name: 'iframe'
      srcdoc: string
    }
  | {
      name: 'iframe'
      ref: IIframeRef
    }

interface IMarkdownEditorType {
  name: 'markdown'
  editType: MarkdownEditType
  style: Record<string, unknown>
}

interface ISelectType {
  name: 'select'
  options: ISelectOption<unknown>[]
  single: boolean
}

interface IArrayType {
  name: 'array'
}

interface IArrayReferenceFieldType {
  name: 'array_select'
  optionsView: IQuery | null
  entity: IEntityRef
  linkAttr?: unknown
}

interface IReferenceType {
  name: 'reference'
  entity: IEntityRef
  optionsView: IQuery | null
  linkAttr?: unknown
  selectViews: IReferenceSelectAction[]
  style?: Record<string, unknown>
}

interface ICheckType {
  name: 'check'
}

export interface IUserViewType extends IQuery {
  name: 'user_view'
}

interface IEmptyUserViewType {
  name: 'empty_user_view'
}

interface IErrorType {
  name: 'error'
  text: string
}

interface ICalendarType {
  name: 'calendar'
  showTime: boolean
  timeStep: number | null
  timeDefault: ITime | null
  format: string | null
}

interface IStaticTextType {
  name: 'static_text'
}

interface IStaticImageType {
  name: 'static_image'
}

interface IButtonsType {
  name: 'buttons'
  buttons: Button[]
}

const staging = namespace('staging')
const settings = namespace('settings')

export type IType =
  | ITextType
  | ITextAreaType
  | IArrayType
  | ICodeEditorType
  | IMarkdownEditorType
  | ISelectType
  | IArrayReferenceFieldType
  | IReferenceType
  | ICheckType
  | IUserViewType
  | IEmptyUserViewType
  | IErrorType
  | ICalendarType
  | IStaticTextType
  | IStaticImageType
  | IQRCodeType
  | IIframeType
  | IBarCodeType
  | IButtonsType

const multilineTypes: Set<IType['name']> = new Set([
  'markdown',
  'codeeditor',
  'textarea',
  'user_view',
  'empty_user_view',
  'static_image',
  'iframe',
])
const closeAfterUpdateTypes: Set<IType['name']> = new Set([
  'select',
  'reference',
])
const inlineInputTypes: Set<IType['name']> = new Set([
  'text',
  'textarea',
  'array',
  'markdown',
  'select',
  'array_select',
  'reference',
  'calendar',
])
const inlinePopupTypes: Set<IType['name']> = new Set([
  'select',
  'array_select',
  'reference',
  'calendar',
])
const hideRequiredAndDisabledIconsTypes: Set<IType['name']> = new Set([
  'buttons',
  'user_view',
  'iframe',
])

const parseTime = (raw: string): ITime | null => {
  const [_, hours, mins] =
    /^([0-9]|0[0-9]|1[0-9]|2[0-3]):([0-9]|[0-5][0-9])$/.exec(raw) ?? []
  return hours !== undefined && mins !== undefined
    ? {
        hour: Number(hours),
        min: Number(mins),
      }
    : null
}

export const entityRefSchema = z.object({
  schema: z.string(),
  name: z.string(),
})

// Must be the same as `IEntityRef`!
// We can force it with TypeScript magic but it's very cumbersome and unnecessary.
type IEntityRefSchema = z.infer<typeof entityRefSchema>

@Component({
  emits: [
    'blur',
    'close-modal-input',
    'focus',
    'goto',
    'inline-cancel',
    'inline-close',
    'inline-open',
    'update',
  ],
  components: {
    CodeEditor: defineAsyncComponent({
      loader: () => import('@/components/editors/CodeEditor.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    MarkdownEditor: defineAsyncComponent({
      loader: () => import('@/components/editors/MarkdownEditor.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    ValueSelect: defineAsyncComponent({
      loader: () => import('@/components/ValueSelect.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    ArrayReferenceField: defineAsyncComponent({
      loader: () => import('@/components/ArrayReferenceField.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    Calendar: defineAsyncComponent({
      loader: () => import('@/components/Calendar.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    ReferenceField: defineAsyncComponent({
      loader: () => import('@/components/ReferenceField.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    InputSlot: defineAsyncComponent(
      () => import('@/components/form/InputSlot.vue'),
    ),
    Input: defineAsyncComponent({
      loader: () => import('@/components/form/Input.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    Textarea: defineAsyncComponent({
      loader: () => import('@/components/form/Textarea.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    NestedUserView: defineAsyncComponent({
      loader: () => import('@/components/NestedUserView.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    HeaderPanel: defineAsyncComponent({
      loader: () => import('@/components/panels/HeaderPanel.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    QRCode: defineAsyncComponent({
      loader: () => import('@/components/qrcode/QRCode.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    BarCode: defineAsyncComponent({
      loader: () => import('@/components/barcode/BarCode.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    BarCodePrint: defineAsyncComponent({
      loader: () => import('@/components/barcode/BarCodePrint.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    IframeControl: defineAsyncComponent({
      loader: () => import('@/components/IframeControl.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
    Errorbox: defineAsyncComponent({
      loader: () => import('@/components/Errorbox.vue'),
      loadingComponent: FormInputPlaceholder,
    }),
  },
})
export class FormControl extends Vue {
  @settings.State('currentThemeRef') currentThemeRef!: IThemeRef | null

  @staging.Action('addAutoSaveLock')
  addAutoSaveLock!: () => Promise<AutoSaveLock>
  @staging.Action('removeAutoSaveLock') removeAutoSaveLock!: (
    id: AutoSaveLock,
  ) => Promise<void>

  @Prop({ type: Object, required: true }) type!: ValueType // this.uv.info.columns[x].valueType
  @Prop() value!: unknown
  @Prop({ type: String }) pun!: string | undefined
  @Prop({ type: Boolean, default: false }) isNullable!: boolean
  @Prop({ type: Object }) fieldRef!: IFieldRef | undefined
  @Prop({ type: Object }) fieldType!: FieldType | undefined
  @Prop({ type: Number }) rowId!: RowId | undefined
  @Prop({ type: Object, default: () => ({}) }) attributes!: AttributesMap // {...this.uv.attributes, ...row.attributes, ...this.uv.columnAttributes[x], ...value.attributes}
  @Prop({ type: Object, default: () => ({}) })
  attributeMappings!: ConvertedBoundAttributesMap
  @Prop({ type: Boolean, default: false }) locked!: boolean
  @Prop({ type: String }) homeSchema!: string | undefined
  @Prop({ validator: isOptionalUserString }) caption!: UserString | undefined
  @Prop({ type: Boolean, default: false }) forceCaption!: boolean
  @Prop({ type: Boolean, default: false }) compactMode!: boolean
  @Prop({ type: Boolean, default: false }) disableColor!: boolean
  @Prop({ type: String }) scope!: string | undefined // this.scope
  @Prop({ type: Number, required: true }) level!: number // this.level
  @Prop({ type: Boolean, default: false }) autofocus!: boolean
  // Whether to only use modal, if applicable.
  @Prop({ type: Boolean, default: false }) modalOnly!: boolean
  // Is this FormControl used from a Table.
  // FIXME: maybe we can get rid of this?
  @Prop({ type: Boolean, default: false }) isCellEdit!: boolean
  @Prop({ type: Boolean, default: false }) forceModalOnMobile!: boolean
  @Prop({ type: Boolean }) inlinePresentation!: boolean
  @Prop({ type: Boolean }) inlineActive!: boolean
  @Prop({ type: Boolean }) inlineEditMode!: boolean
  @Prop({ type: Boolean }) inlineDoubleTap!: boolean
  @Prop({ type: Boolean }) inlineSingleClick!: boolean
  @Prop({ type: Boolean }) inlinePending!: boolean
  @Prop({ type: Boolean }) inlineSaving!: boolean
  @Prop({ type: Boolean }) inlineError!: boolean

  buttons: Button[] = []
  filterString = ''
  title: UserString | null = null
  enableFilter = false
  isUserViewLoading = false
  nestedRowCount: number | null = null
  // Height of the nested view's header panel, exposed to CSS so that the
  // table's sticky column headers can pin right below it.
  private nestedHeaderHeight: number | null = null
  private headerPanelResizeObserver: ResizeObserver | null = null
  private observedHeaderPanel: HTMLElement | null = null
  // A view with `control_height` that fits its box has nothing to scroll in
  // it, so it pins its headers to the page like any full-width view.
  nestedContentFits = false
  private nestedBoxResizeObserver: ResizeObserver | null = null
  private observedNestedBoxTargets: HTMLElement[] = []

  get nestedUserViewStyle(): Record<string, string> {
    return this.nestedHeaderHeight === null
      ? {}
      : { '--nested-header-height': `${this.nestedHeaderHeight}px` }
  }
  private autoSaveLock = markRaw(new AutoSaveLockHolder())

  argumentEditorProps: IArgumentEditorProps | null = null
  private enumFallbackVariantByValue: Record<string, unknown> = {}
  private enumFallbackVariantDefault: unknown = undefined
  inlineDraft: { value: unknown } | null = null
  private inlineValidationError: string | null = null
  private inlineClosing = false

  @Watch('fieldRef', { immediate: true, deep: true })
  onFieldRefChanged() {
    void this.loadEnumFallbackOptionVariants()
  }

  private parseEnumOptionVariants(attributesText: string): void {
    this.enumFallbackVariantByValue = {}
    this.enumFallbackVariantDefault = undefined

    const caseBody = extractOptionVariantCase(attributesText)
    if (caseBody === null) {
      const staticMatch = attributesText.match(
        /option_variant\s*=\s*'([^']+)'/im,
      )
      if (staticMatch) {
        this.enumFallbackVariantDefault = staticMatch[1]
      }
      return
    }

    const equalsMatches = caseBody.matchAll(
      /WHEN[\s\S]*?=\s*'([^']+)'\s*THEN\s*'([^']+)'/gim,
    )
    for (const match of equalsMatches) {
      this.enumFallbackVariantByValue[match[1]] = match[2]
    }

    const inMatches = caseBody.matchAll(
      /WHEN[\s\S]*?\bIN\s*\(([^)]*)\)\s*THEN\s*'([^']+)'/gim,
    )
    for (const match of inMatches) {
      const valuesRaw = match[1]
      const variant = match[2]
      const values = Array.from(valuesRaw.matchAll(/'([^']+)'/g)).map(
        (m) => m[1],
      )
      for (const value of values) {
        this.enumFallbackVariantByValue[value] = variant
      }
    }

    const elseMatch = caseBody.match(/ELSE\s*'([^']+)'/im)
    if (elseMatch) {
      this.enumFallbackVariantDefault = elseMatch[1]
    }
  }

  private async loadEnumFallbackOptionVariants() {
    if (!this.fieldRef) {
      this.enumFallbackVariantByValue = {}
      this.enumFallbackVariantDefault = undefined
      return
    }

    try {
      const attributesText = await getFieldAttributes(this.fieldRef)
      if (attributesText !== null) {
        this.parseEnumOptionVariants(attributesText)
      } else {
        this.enumFallbackVariantByValue = {}
        this.enumFallbackVariantDefault = undefined
      }
    } catch (e) {
      console.warn('Failed to load enum fallback option variants', e)
      this.enumFallbackVariantByValue = {}
      this.enumFallbackVariantDefault = undefined
    }
  }

  get valueIsNull() {
    return valueIsNull(this.value)
  }

  get isAwaited() {
    // We use `value.value` here to highlight unvalidated values.
    return !this.isNullable && valueIsNull(this.value)
  }

  get isDisabled() {
    const softDisabled = Boolean(this.attributes['soft_disabled'])
    return softDisabled || this.locked
  }

  get editorialTableText(): boolean {
    return (
      this.isEditorialCellEdit &&
      this.inputType.name === 'text' &&
      !this.isQRCodeInput
    )
  }

  get editorialTableCalendar(): boolean {
    return this.isEditorialCellEdit && this.inputType.name === 'calendar'
  }

  private get isEditorialCellEdit(): boolean {
    return this.isCellEdit && isEditorialTheme(this.currentThemeRef)
  }

  get hideRequiredAndDisabledIcons() {
    return hideRequiredAndDisabledIconsTypes.has(this.inputType.name)
  }

  private get usesInlinePresentation(): boolean {
    return this.inlinePresentation && inlineInputTypes.has(this.inputType.name)
  }

  get isInlineEditing(): boolean {
    return this.usesInlinePresentation && this.inlineActive && !this.isDisabled
  }

  get inlineMarkdownVisual(): boolean {
    return this.isInlineEditing && !!this.inlineField?.markdownHint
  }

  get editorValue() {
    return this.isInlineEditing && this.inlineDraft
      ? this.inlineDraft.value
      : this.value
  }

  get inlineField(): IInlineField | undefined {
    if (!this.usesInlinePresentation) return undefined

    const inputType = this.inputType
    const booleanValue = typeof this.value === 'boolean' ? this.value : null
    const isBoolean = (this.fieldType ?? this.type).type === 'bool'
    const formatted = tryFormatRawValue(this.type, this.value, {
      getCellAttr: (name) => this.attributes[name],
      columnAttributeMappings: this.attributeMappings,
    })
    const textLink =
      inputType.name === 'text' && typeof this.value === 'string'
        ? findLink(this.value)
        : null
    const link =
      inputType.name === 'reference' && !this.valueIsNull
        ? attrToLinkRef(inputType.linkAttr, this.value, {
            homeSchema: this.homeSchema,
          })
        : textLink
          ? {
              type: 'href' as const,
              href: textLink.href,
              target: 'blank' as const,
            }
          : null
    return {
      text:
        ((inputType.name === 'markdown' ||
          (inputType.name === 'textarea' && this.fieldRef?.name === 'notes')) &&
        typeof this.value === 'string'
          ? this.value
          : formatted) ??
        (isBoolean && booleanValue !== null
          ? this.$t(booleanValue ? 'yes' : 'no').toString()
          : (this.pun ?? valueToText(this.type, this.value))),
      link,
      active: this.isInlineEditing,
      editMode: this.inlineEditMode,
      doubleTap: this.inlineDoubleTap,
      singleClick: this.inlineSingleClick,
      editable: !this.isDisabled,
      pending: this.inlinePending,
      saving: this.inlineSaving,
      error: this.inlineError,
      validationError: this.inlineValidationError,
      longText: this.isMultiline,
      markdownHint:
        inputType.name === 'markdown' ||
        (inputType.name === 'textarea' && this.fieldRef?.name === 'notes'),
      booleanField: isBoolean,
      booleanValue,
      commitOnBlur:
        inputType.name === 'text' ||
        inputType.name === 'array' ||
        inputType.name === 'markdown' ||
        (inputType.name === 'textarea' && this.fieldRef?.name === 'notes'),
    }
  }

  // Textual representation of `value`.
  get textValue() {
    // Don't format if a value is editable.
    if (!this.isDisabled) {
      return valueToText(this.type, this.editorValue)
    } else {
      return formatRawValue(this.type, this.value, {
        getCellAttr: (name) => this.attributes[name],
        columnAttributeMappings: this.attributeMappings,
      })
    }
  }

  get isMultiline() {
    return multilineTypes.has(this.inputType.name)
  }

  // Priority of captions:
  // 1. "caption", if caption is forced;
  // 2. "title", if there is a title or we show static content. The latter has "no title", because most likely
  //    a user doesn't want to have a caption for these.
  // 3. "caption".
  get usedCaption(): UserString {
    if (this.forceCaption && this.caption) {
      return this.caption
    } else if (this.title) {
      return this.title
    } else if (
      !(
        this.inputType.name === 'buttons' ||
        this.inputType.name === 'static_text' ||
        this.inputType.name === 'static_image'
      ) &&
      this.caption
    ) {
      return this.caption
    } else {
      return ''
    }
  }

  get isQRCodeInput() {
    return Boolean(this.attributes['barcode_camera_input'])
  }

  get textAlign() {
    if ('text_align' in this.attributes) {
      return String(this.attributes['text_align'])
    } else if (
      this.inputType.name === 'text' &&
      this.inputType.type === 'number'
    ) {
      return 'right'
    } else {
      return 'left'
    }
  }

  get cellColor() {
    if (this.attributes['cell_color'])
      return String(this.attributes['cell_color'])
    else if (this.attributes['control'] === 'buttons') return 'transparent'
    else return null
  }

  get colorVariantAttribute(): ColorVariantAttribute {
    if (this.attributes['cell_variant']) {
      return colorVariantFromAttribute(this.attributes['cell_variant'])
    } else if (this.cellColor) {
      return colorVariantFromCellColor(this.cellColor)
    } else {
      return { type: 'existing', className: 'cell' }
    }
  }

  get optionColorVariantAttribute(): ColorVariantAttribute {
    // If `option_variant` has a bound mapping, per-option colors are provided
    // through `options[].colorVariant`. Using mapped `attributes['option_variant']`
    // here would apply current value color to all options in dropdown.
    if (this.attributeMappings['option_variant']) {
      return {
        type: 'existing',
        className: 'option',
      }
    }

    return colorVariantFromAttribute(this.attributes['option_variant'], {
      type: 'existing',
      className: 'option',
    })
  }

  get customHeight() {
    const heightAttr = this.attributes['control_height']
    if (heightAttr === undefined || heightAttr === null) return null
    const str = String(heightAttr)
    if (str.endsWith('%')) return str
    const num = Number(str)
    return Number.isNaN(num) ? null : num
  }

  get textType() {
    return String(this.attributes['text_type'])
  }

  private controlStyle(defaultHeight?: string): Record<string, unknown> {
    const height =
      this.customHeight !== null
        ? typeof this.customHeight === 'string'
          ? this.customHeight
          : `${this.customHeight}px`
        : defaultHeight
    return { height }
  }

  private getEnumOptions(values: string[]): ISelectOption<string>[] {
    const textMapping = this.attributeMappings['text']
    const variantMapping = this.attributeMappings['option_variant']
    return values.map((x, valueIndex) => {
      let label = x
      if (textMapping) {
        const mappedLabel = textMapping.entries[x]
        if (mappedLabel) {
          label = String(mappedLabel)
        } else if (textMapping.default) {
          label = String(textMapping.default)
        }
      }
      const rawVariantFromRawEntries = variantMapping?.rawEntries?.find(
        (entry) => {
          const when = entry.when
          if (
            when === x ||
            String(when) === x ||
            when === valueIndex ||
            String(when) === String(valueIndex)
          ) {
            return true
          }
          if (typeof when === 'object' && when !== null) {
            const whenObj = when as Record<string, unknown>
            if (
              whenObj['value'] === x ||
              String(whenObj['value']) === x ||
              whenObj['id'] === x ||
              String(whenObj['id']) === x ||
              whenObj['name'] === x ||
              String(whenObj['name']) === x ||
              whenObj['enum'] === x ||
              String(whenObj['enum']) === x ||
              whenObj['index'] === valueIndex ||
              String(whenObj['index']) === String(valueIndex)
            ) {
              return true
            }

            for (const v of Object.values(whenObj)) {
              if (typeof v === 'string' && v === x) {
                return true
              }
              if (
                (typeof v === 'number' || typeof v === 'string') &&
                String(v) === String(valueIndex)
              ) {
                return true
              }
            }

            return false
          }
          return false
        },
      )?.value

      const rawVariant =
        variantMapping?.entries[x] ??
        variantMapping?.entries[JSON.stringify(x)] ??
        variantMapping?.entries[`"${x}"`] ??
        variantMapping?.entries[valueIndex] ??
        variantMapping?.entries[String(valueIndex)] ??
        rawVariantFromRawEntries ??
        this.enumFallbackVariantByValue[x] ??
        this.enumFallbackVariantDefault ??
        variantMapping?.default
      const colorVariant =
        rawVariant !== undefined
          ? colorVariantFromAttribute(rawVariant)
          : undefined
      return { label, value: x, colorVariant }
    })
  }

  get inputType(): IType {
    const linkOpts = this.homeSchema
      ? { homeSchema: this.homeSchema }
      : undefined

    const idInfo = this.rowId ? { id: this.rowId } : undefined

    const controlAttr = String(this.attributes['control'])
    if (controlAttr === 'user_view') {
      if (valueIsNull(this.value)) {
        return { name: 'empty_user_view' }
      }

      const nestedRef = attrToQuerySelf(this.value, idInfo, linkOpts)

      if (nestedRef === null) {
        return { name: 'error', text: this.$t('invalid_uv').toString() }
      } else {
        return { name: 'user_view', ...nestedRef }
      }
    } else if (controlAttr === 'static_text') {
      return { name: 'static_text' }
    } else if (controlAttr === 'static_image') {
      return { name: 'static_image' }
    } else if (controlAttr === 'buttons') {
      const buttons = attrToButtons(this.value)
      return { name: 'buttons', buttons }
    }
    // `calc` is needed because sizes should be relative to base font size.
    const heightMultilineText = 'calc(4em + 12px)'
    const heightCodeEditor = 'var(--table-cell-edit-height, 10rem)'

    // FIXME: return proper type from backend instead.
    if (this.fieldRef?.name === 'id') {
      if (controlAttr === 'qrcode') {
        return { name: 'qrcode', ref: this.fieldRef.entity }
      }

      if (controlAttr === 'barcode') {
        return {
          name: 'barcode',
          format: this.attributes['format']
            ? String(this.attributes['format'])
            : undefined,
        }
      }
    }

    if (controlAttr === 'iframe') {
      const markupRef = EntityRef.safeParse(this.attributes['iframe_markup'])
      const oldMarkupName = this.attributes['iframe_markup_name']
      const srcdoc = this.attributes['iframe_srcdoc']
      const src = this.attributes['iframe_src']
      if (markupRef.success) {
        return { name: 'iframe', ref: markupRef.data }
      } else if (typeof oldMarkupName === 'string') {
        console.error(
          'Attribute iframe_markup_name is deprecated, use iframe_markup',
        )
        return { name: 'iframe', ref: { schema: 'user', name: oldMarkupName } }
      } else if (typeof srcdoc === 'string') {
        return { name: 'iframe', srcdoc }
      } else if (typeof src === 'string') {
        return { name: 'iframe', src }
      } else {
        return { name: 'error', text: this.$t('iframe_no_markup').toString() }
      }
    }

    const booleanOptions = [
      { label: this.$t('yes').toString(), value: true },
      { label: this.$t('no').toString(), value: false },
    ]
    const booleanNullableOptions = [
      ...booleanOptions,
      { label: this.$t('boolean_null').toString(), value: null },
    ]

    if (this.fieldType) {
      switch (this.fieldType.type) {
        case 'array': {
          switch (this.fieldType.subtype.type) {
            case 'reference': {
              const optionsView = attrObjectToQuery(
                this.attributes['options_view'],
              )
              return {
                name: 'array_select',
                optionsView,
                entity: this.fieldType.subtype.entity,
                // Ссылка на каждый элемент – как у одиночной ссылки: стрелка у чипа.
                linkAttr: this.attributes['link'],
              }
            }
            case 'enum': {
              const options = this.getEnumOptions(this.fieldType.subtype.values)
              return {
                name: 'select',
                single: false,
                options,
              }
            }
            default:
              return { name: 'array' }
          }
        }
        case 'reference': {
          if (controlAttr === 'qrcode') {
            return { name: 'qrcode', ref: this.fieldType.entity }
          }

          if (controlAttr === 'barcode') {
            return {
              name: 'barcode',
              format: this.attributes['format']
                ? String(this.attributes['format'])
                : undefined,
            }
          }

          // `constraint_view` and `entries_view` are deprecated and almost never used, delete it after some time.
          const optionsView =
            attrObjectToQuery(this.attributes['options_view']) ??
            attrObjectToQuery(this.attributes['entries_view']) ??
            attrObjectToQuery(this.attributes['constraint_view'])

          const refEntry: IReferenceType = {
            name: 'reference',
            entity: this.fieldType.entity,
            optionsView,
            selectViews: [],
          }
          refEntry.linkAttr = this.attributes['link']
          refEntry.style = this.controlStyle()

          const selectView = attrToQuerySelf(
            this.attributes['select_view'],
            idInfo,
            linkOpts,
          )
          if (selectView !== null) {
            refEntry.selectViews.push({
              name: this.$t('select_view').toString(),
              query: selectView,
            })
          }
          const extraActions = this.attributes['extra_select_views']
          if (Array.isArray(extraActions)) {
            extraActions.forEach((action) => {
              if (typeof action === 'object' && action.name) {
                const querySelf = attrToQuerySelf(action, idInfo, linkOpts)
                if (querySelf) {
                  refEntry.selectViews.push({
                    name: String(action.name),
                    query: querySelf,
                  })
                }
              }
            })
          }
          return refEntry
        }
        case 'enum': {
          const options = this.getEnumOptions(this.fieldType.values)
          return {
            name: 'select',
            single: true,
            options,
          }
        }
        case 'bool':
          return {
            name: 'select',
            single: true,
            options: this.isNullable ? booleanNullableOptions : booleanOptions,
          }
        case 'int':
          return { name: 'text', type: 'number', style: this.controlStyle() }
        // FIXME: Fix calendar field.
        case 'date':
          return {
            name: 'calendar',
            showTime: false,
            timeStep: null,
            timeDefault: null,
            format: null,
          }
        case 'datetime': {
          const timeStepRaw = Number(this.attributes['time_step'])
          const timeStep = Number.isNaN(timeStepRaw) ? null : timeStepRaw
          const timeDefaultRaw = this.attributes['time_default']
          const timeDefault =
            typeof timeDefaultRaw === 'string'
              ? parseTime(timeDefaultRaw)
              : null
          const showSecondsRaw = this.attributes['show_seconds']
          const format = showSecondsRaw ? 'L LTS' : null
          return {
            name: 'calendar',
            showTime: true,
            timeStep,
            timeDefault,
            format,
          }
        }
        case 'json':
          return {
            name: 'codeeditor',
            language: 'json',
            style: this.controlStyle(heightCodeEditor),
          }
      }
    } else {
      switch (this.type.type) {
        case 'array':
          return {
            name: 'array',
          }
        case 'bool':
          return {
            name: 'select',
            options: this.isNullable ? booleanNullableOptions : booleanOptions,
            single: true,
          }
        case 'int':
        case 'decimal':
          return { name: 'text', type: 'number', style: this.controlStyle() }
        case 'date':
          return {
            name: 'calendar',
            showTime: false,
            timeStep: null,
            timeDefault: null,
            format: null,
          }
        case 'localdatetime':
        case 'datetime': {
          const timeStepRaw = Number(this.attributes['time_step'])
          const timeStep = Number.isNaN(timeStepRaw) ? null : timeStepRaw
          const timeDefaultRaw = this.attributes['time_default']
          const timeDefault =
            typeof timeDefaultRaw === 'string'
              ? parseTime(timeDefaultRaw)
              : null
          const showSecondsRaw = this.attributes['show_seconds']
          const format = showSecondsRaw ? 'L LTS' : null
          return {
            name: 'calendar',
            showTime: true,
            timeStep,
            timeDefault,
            format,
          }
        }
        case 'json':
          return {
            name: 'codeeditor',
            language: 'json',
            style: this.controlStyle(heightCodeEditor),
          }
      }
    }

    // Plain text
    switch (this.textType) {
      case 'multiline':
        return {
          name: 'textarea',
          style: this.controlStyle(heightMultilineText),
        }
      case 'codeeditor':
        return {
          name: 'codeeditor',
          language: String(this.attributes['language'] || 'sql'),
          style: this.controlStyle(heightCodeEditor),
        }
      case 'markdown':
      case 'wysiwyg':
        return {
          name: 'markdown',
          editType: this.textType,
          style: this.controlStyle(heightMultilineText),
        }
      default:
        return { name: 'text', type: 'text', style: this.controlStyle() }
    }
  }

  @Watch('inputType.name')
  private watchInputType(newName: string, oldName: string) {
    // These state values are essentially "backward props", that is, are supposed to be set by child components
    // via `update:` events. This creates a problem: when do we clean these state values? For example, when
    // changing from "user_view" to "text", the new component does not emit `update:buttons`
    // to clear the buttons supplied by the previous one.
    //
    // To address this, we assume that every single component is capable of correctly reacting to update of its props
    // and issues `update:` events as needed. Therefore we only need to focus on switches between components.
    // If we detect a switch we clear all state values and expect the new component to emit `update:` events for
    // values it actually supports.

    if (newName === oldName) return

    this.buttons = []
    this.title = ''
    this.filterString = ''
    this.enableFilter = false
    this.isUserViewLoading = false
  }

  private mounted() {
    void this.loadEnumFallbackOptionVariants()
    if (this.autofocus) {
      const control = this.$refs['control'] as HTMLElement | undefined
      control?.focus?.()
    }
    this.observeHeaderPanelHeight()
    this.observeNestedBox()
  }

  // The header panel renders only once the nested view is resolved, which may
  // happen after mount, so the observer is (re)attached on every update.
  protected updated() {
    this.observeHeaderPanelHeight()
    this.observeNestedBox()
  }

  private observeNestedBox() {
    const box =
      this.customHeight === null
        ? null
        : ((this.$refs['nestedBox'] as HTMLElement | undefined) ?? null)
    const wrapper = box?.firstElementChild ?? null
    const overlay = box?.querySelector('.userview-overlay') ?? null
    // The view's root inside the overlay grows with its content whether the
    // box scrolls or not; the overlay notices the root being swapped on reload.
    const targets = [box, overlay, overlay?.firstElementChild].filter(
      (el): el is HTMLElement => el instanceof HTMLElement,
    )
    const observed = this.observedNestedBoxTargets
    const sameTargets =
      targets.length === observed.length &&
      targets.every((el, i) => el === observed[i])
    if (!sameTargets) {
      this.nestedBoxResizeObserver?.disconnect()
      this.observedNestedBoxTargets = targets
      if (targets.length > 0 && typeof ResizeObserver !== 'undefined') {
        this.nestedBoxResizeObserver ??= new ResizeObserver(() =>
          this.observeNestedBox(),
        )
        const resizeObserver = this.nestedBoxResizeObserver
        targets.forEach((el) => resizeObserver.observe(el))
      }
    }

    // While the box is fixed, the wrapper or the overlay scrolls; once it's
    // not, the content overflows the box and the wrapper visibly.
    this.nestedContentFits =
      box !== null &&
      ![box, wrapper, overlay].some(
        (el) =>
          el instanceof HTMLElement && el.scrollHeight - el.clientHeight > 1,
      )
  }

  private observeHeaderPanelHeight() {
    const panel = (
      this.$refs['headerPanel'] as InstanceType<typeof Vue> | undefined
    )?.$el
    const target = panel instanceof HTMLElement ? panel : null
    if (target === this.observedHeaderPanel) return

    this.headerPanelResizeObserver?.disconnect()
    this.headerPanelResizeObserver = null
    this.observedHeaderPanel = target
    if (target === null) {
      this.nestedHeaderHeight = null
      return
    }
    if (typeof ResizeObserver === 'undefined') {
      this.nestedHeaderHeight = target.offsetHeight
      return
    }
    this.headerPanelResizeObserver = new ResizeObserver(() => {
      this.nestedHeaderHeight = target.offsetHeight
    })
    this.headerPanelResizeObserver.observe(target)
  }

  updateCheckbox(event: Event) {
    if (event.currentTarget instanceof HTMLInputElement) {
      this.updateValue(event.currentTarget.checked)
    }
  }

  updateValue(newValue: unknown) {
    if (this.usesInlinePresentation) {
      if (!this.isInlineEditing || this.inlineClosing) return

      this.inlineDraft = { value: newValue }
      this.inlineValidationError = null
      if (
        !this.$isMobile &&
        (this.inputType.name === 'reference' ||
          (this.inputType.name === 'select' && this.inputType.single))
      ) {
        this.acceptInline()
      }
      return
    }

    if (this.value !== newValue) {
      this.$emit('update', newValue)
    }

    if (closeAfterUpdateTypes.has(this.inputType.name)) {
      this.$emit('close-modal-input')
    }
  }

  @Watch('isInlineEditing')
  private resetInlineDraft() {
    this.inlineDraft = null
    this.inlineValidationError = null
    this.inlineClosing = false
  }

  selectAutofocus(autofocus = false): boolean {
    return this.isInlineEditing && this.$isMobile
      ? false
      : this.autofocus || autofocus
  }

  onControlEnter(event: KeyboardEvent) {
    if (this.isInlineEditing) {
      this.acceptInline()
    } else {
      this.$emit('close-modal-input', event)
    }
  }

  openInline() {
    if (!this.isDisabled && !this.isInlineEditing) {
      this.$emit('inline-open', () => this.acceptInline())
    }
  }

  acceptInline(): boolean {
    if (!this.isInlineEditing || this.inlineClosing) return true

    const draft = this.inlineDraft
    if (draft && draft.value !== this.value && this.fieldType) {
      const field = { fieldType: this.fieldType, isNullable: this.isNullable }
      const allowSignedGroupedNumber =
        this.attributes['allow_signed_grouped_number'] === true
      if (
        valueFromRaw(field, draft.value, allowSignedGroupedNumber) === undefined
      ) {
        const key = valueIsNull(draft.value)
          ? 'required_value'
          : 'invalid_value'
        this.inlineValidationError = this.$t(key).toString()
        return false
      }
    }

    this.inlineClosing = true
    if (draft && draft.value !== this.value) {
      this.$emit('update', draft.value)
    }
    this.$emit('inline-close')
    return true
  }

  cancelInline() {
    if (!this.isInlineEditing || this.inlineClosing) return

    this.inlineClosing = true
    this.$emit('inline-cancel')
  }

  updateInlineBoolean(value: boolean | null) {
    if (!this.isDisabled && value !== this.value) {
      this.$emit('update', value)
    }
  }

  private removeAutoSaveLockFormControl() {
    this.autoSaveLock.release((lock) => this.removeAutoSaveLock(lock))
  }

  async onFocus() {
    if (!this.isCellEdit) {
      eventBus.emit('form-input-focused')
    }

    if (!this.usesInlinePresentation) {
      await this.autoSaveLock.acquire(() => this.addAutoSaveLock())
    }

    this.$emit('focus')
  }

  onBlur() {
    if (
      this.isInlineEditing &&
      !this.$isMobile &&
      inlinePopupTypes.has(this.inputType.name)
    ) {
      // ValueSelect buffers the final selection until the next Vue tick.
      void this.$nextTick(() => this.acceptInline())
    }
    this.removeAutoSaveLockFormControl()
    this.$emit('blur')
  }

  protected beforeUnmount() {
    this.headerPanelResizeObserver?.disconnect()
    this.nestedBoxResizeObserver?.disconnect()
    this.removeAutoSaveLockFormControl()
    if (this.isInlineEditing && !this.inlineClosing) {
      this.$emit('inline-cancel')
    }
    this.$emit('blur')
  }
}

export default toNative(FormControl)
</script>

<style lang="scss" scoped>
.input_label__container {
  display: flex;
  padding: 0;
  height: 100%;
}

.input_label {
  align-self: center;
  margin-right: 5px;
  margin-bottom: 3px;
  overflow: hidden;
  color: var(--MainTextColor);
  font-weight: 600;
  font-weight: 600;
  font-size: 1rem;
  text-overflow: ellipsis;
  white-space: pre;

  &.not-loaded {
    margin-left: 0.5rem;
    color: var(--MainTextColorLight);
  }
}

.empty_userview_text {
  opacity: 0.7;
  margin: 0.5rem;
  border: 1px dashed var(--MainBorderColor);
  border-radius: 0.5rem;
  padding: 0.25rem 0.5rem;
  color: var(--MainTextColorLight);
}

.nested-userview {
  margin-bottom: 0.25rem;
  border-radius: 0.5rem;
  overflow: hidden;

  /* With `control_height` the view scrolls inside its box, in the overlay of
     the nested UserView. The table wrapper's `overflow-x: auto` would make it
     a scroll container too, so the sticky column headers would pin to it and
     scroll away; the overlay scrolls sideways instead. */
  &.fixed-height
    > :deep(div > .userview-wrapper > .userview-overlay > .table-wrapper) {
    overflow: visible;
  }

  &:not(.mobile):not(:hover) {
    :deep(.header-panel .button-element),
    :deep(.button-container),
    :deep(.filters-button),
    :deep(.search-wrapper) {
      opacity: 0.1;
    }
  }
}

.nested-menu {
  display: flex;
  align-items: center;
  margin-top: 5px;
  height: 30px;
  color: var(--MainTextColor) !important;

  .input_label {
    margin-right: auto;

    &:focus {
      outline: none;
    }
  }
}

.form-control-panel_checkbox {
  -webkit-appearance: none;
  box-shadow: none;
  border-color: var(--NavigationBackColor);
  border-radius: 0;
  background: white;
}

.form-control-panel_checkbox_req {
  background-color: var(--WarningColor);
}

.form-control-panel_checkbox_error {
  background-color: var(--FailColor) !important;
}

.form-control-panel_checkbox:focus {
  box-shadow: 0 0 0 white;
  border-color: var(--NavigationBackColor);
}

.form-control-panel_checkbox:disabled {
  background-color: var(--ControlDisableColor);
}

@media screen and (max-aspect-ratio: 13/9) {
  @media screen and (max-device-width: 480px) {
    .nested-menu {
      position: sticky;
      z-index: 0; /* чтобы при нажатии на "действия" в подтаблице остальные аналогичные кнопки других подтаблиц были ниже темного блока */
    }

    .nested-menu:hover {
      z-index: 1200; /* меню действий для подтаблиц поверх темного фона */
    }

    .form-control-panel_checkbox {
      display: block;
      position: -webkit-sticky;
      position: sticky;
      left: 1px;
    }

    td > div.form-control-panel > pre {
      min-width: 0 !important;
    }
  }
}

*:focus {
  box-shadow: none !important;
  border: 0 !important;
}

:deep(.button-element > button) {
  width: 100%;
}
</style>
