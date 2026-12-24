<i18n>
    {
        "en": {
            "add_child_tooplip": "Add child row",
            "yes": "Yes",
            "no": "No"
        },
        "ru": {
            "add_child_tooplip": "Добавить подстроку",
            "yes": "Да",
            "no": "Нет"
        },
        "es": {
            "add_child_tooplip": "Agregar la  fila secundaria",
            "yes": "Sí",
            "no": "No"
        }
    }
</i18n>

<template>
  <!-- FIXME: Pls solve these classes -->
  <!-- `.stop` in `@click` fixes calendar popup hiding -->
  <!-- TODO: `@contextmenu` doesn't work on IOS --->
  <td
    ref="cell"
    :data-realtime-change="value.realtimeChange"
    :style="style"
    :class="[
      'table-td',
      cellVariantClassName,
      'cell-local-variant',
      {
        'has-cell-variant': cellVariantClassName !== null,
        'cell-alpha-blur': cellHasAlphaColor,
        'table-multiline-cell': getCellAttr('editorial_wrap_cells') === true,
        'table-plain-cell': getCellAttr('editorial_plain_cells') === true,
        'table-status-cell': statusTone !== null,
        'editorial-cell': editorial,
        'table-fit-content-cell': fitsSingleLine,
        'editorial-editable-cell': isEditorialEditable,
        'fixed-cell': column.fixed,
        'last-fixed-cell': lastFixed,
        select_fixed: value.extra.selected && column.fixed,
        selected: value.extra.selected && !value.extra.cursor,
        cursor: value.extra.cursor,
        'required-cell': requiredButEmpty,
        'disabled-cell': value.info === undefined && from !== 'existing',
      },
    ]"
    :data-editorial-cell-style="editorialCellStyle"
    :data-payment-direction="paymentDirection"
    :data-amount-sign="amountSign"
    :data-signed-number="hasExplicitNumberSign ? '' : undefined"
    @pointerenter="getReferencePeek()?.hoverFrom($event)"
    @pointerleave="getReferencePeek()?.leaveHover()"
    @pointerdown="getReferencePeek()?.cancelHover()"
    @click="$emit('cell-click', $refs.cell, $event)"
    @mousedown="$emit('cell-mousedown', $refs.cell, $event)"
    @mouseover="$emit('cell-mouseover', $refs.cell, $event)"
    @mouseup="$emit('cell-mouseup', $refs.cell, $event)"
    @contextmenu.prevent="$emit('cell-contextmenu', $refs.cell, $event)"
  >
    <div v-if="!editorial && value.extra.selected" class="selection-overlay" />
    <div class="default-variant td-content">
      <template v-if="studentsSurnameLink">
        <OzmaLink
          class="students-person-link"
          :link="studentsSurnameLink"
          :intercept-click="openStudentRecord"
          :aria-keyshortcuts="referencePeekLink ? 'Space' : undefined"
          @keydown="onReferenceKeydown"
          @click="getReferencePeek()?.cancelHover()"
          @goto="$emit('goto', $event)"
        >
          <span
            class="students-person-avatar"
            :data-tone="studentsAvatarTone"
            aria-hidden="true"
          >
            {{ studentsInitials }}
          </span>
          <span class="students-person-name">{{ studentsSurname }}</span>
          <AppIcon class="students-person-open" name="north_east" />
        </OzmaLink>
        <StudioReferencePeek
          v-if="referencePeekLink"
          ref="referencePeek"
          :link="referencePeekLink"
          :label="studentsSurname"
          :intercept-record-click="openStudentRecord"
          @goto="$emit('goto', $event)"
        />
      </template>
      <template v-else-if="showEditorialBoolean">
        <span
          v-if="value.value === true"
          class="editorial-boolean-check"
          :class="{ 'students-client-check': isStudentClient }"
          role="img"
          :aria-label="$t('yes').toString()"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m5 12 5 5 9-10" />
          </svg>
        </span>
        <span v-else-if="!isStudentClient && !isNull">{{ $t('no') }}</span>
      </template>
      <template
        v-else-if="
          studentsList &&
          statusTone === null &&
          link !== null &&
          valueHtml.length > 0
        "
      >
        <OzmaLink
          class="students-cell-link"
          :link="link"
          :intercept-click="navigateStudentsLink"
          :aria-keyshortcuts="referencePeekLink ? 'Space' : undefined"
          @keydown="onReferenceKeydown"
          @click="getReferencePeek()?.cancelHover()"
          @goto="$emit('goto', $event)"
        >
          <span>{{ formattedValue }}</span>
        </OzmaLink>
        <StudioReferencePeek
          v-if="referencePeekLink"
          ref="referencePeek"
          :link="referencePeekLink"
          :label="formattedValue"
          @goto="$emit('goto', $event)"
        />
      </template>
      <template v-else-if="column.type == 'buttons'">
        <ButtonsPanel
          class="cell-buttons-panel"
          :buttons="buttons"
          @goto="$emit('goto', $event)"
        />
      </template>
      <template v-else-if="link !== null && valueHtml.length > 0">
        <div
          :class="[
            'option',
            'reference-option',
            optionVariantClassName,
            'option-local-variant',
            { 'table-status-pill': statusTone !== null },
          ]"
          :style="optionVariantVariables"
          :data-status-tone="statusTone"
        >
          <OzmaLink
            class="option-link oz:rounded-[50%]!"
            :link="link"
            :aria-keyshortcuts="referencePeekLink ? 'Space' : undefined"
            @keydown="onReferenceKeydown"
            @click="getReferencePeek()?.cancelHover()"
            @goto="$emit('goto', $event)"
          >
            <AppIcon
              class="md-14 reference-open-modal oz:rounded-[50%]!"
              name="open_in_new"
            />
          </OzmaLink>
          <!-- eslint-disable vue/no-v-html -->
          <span
            class="reference-text"
            :title="editorial ? formattedValue : undefined"
            v-html="valueHtml || '&nbsp;'"
          />
          <!-- eslint-enable -->
          <StudioReferencePeek
            v-if="referencePeekLink"
            ref="referencePeek"
            :link="referencePeekLink"
            :label="formattedValue"
            @goto="$emit('goto', $event)"
          />
        </div>
      </template>
      <template v-else>
        <template v-if="valueType.type === 'bool'">
          <Checkbox
            v-if="!isNull"
            class="checkbox_click-none"
            :checked="value.value"
          />
        </template>
        <div
          v-else
          :class="[
            'cell-text',
            optionVariantClassName,
            'option-local-variant',
            {
              option:
                (fieldTypeName == 'enum' ||
                  fieldTypeName == 'reference' ||
                  optionColorVariantAttribute.type === 'inline' ||
                  (optionColorVariantAttribute.type === 'existing' &&
                    optionColorVariantAttribute.className !== 'option')) &&
                valueHtml.length > 0,
              tree: showTree && column.treeUnfoldColumn,
              'date-time': valueType.type === 'datetime',
              'table-status-pill': statusTone !== null,
            },
          ]"
          :style="optionVariantVariables"
          :data-status-tone="statusTone"
        >
          <ButtonItem
            v-if="addChildButton"
            class="add-child"
            :button="addChildButton"
          />

          <div v-if="isTreeCell" class="tree-level-circles">
            <div
              v-for="index in treeLevel + (treeHasChildren ? 0 : 1)"
              :key="index"
              class="tree-level-circle"
            >
              <div class="tree-level-circle-inner"></div>
            </div>

            <div
              v-if="treeHasChildren"
              :class="['tree-toggle-expand', { down: tree?.arrowDown }]"
              @click.stop="toggleChildren"
              @dblclick.stop
            >
              <AppIcon name="arrow_forward_ios" />
            </div>
          </div>

          <ArrayReferenceText
            v-if="arrayReference"
            class="text"
            :ids="arrayReference.ids"
            :reference-entity="arrayReference.entity"
            :options-view="arrayReference.optionsView"
          />
          <!-- eslint-disable vue/no-v-html -->
          <span v-else class="text" v-html="valueHtml || '&nbsp;'" />
          <!-- eslint-enable -->
        </div>
      </template>
    </div>
  </td>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'
import { ValueType } from '@ozma-io/ozmadb-js/client'
import { parseToHsla, parseToRgba } from 'color2k'

import { valueIsNull } from '@/values'
import { getNumberFormatter } from '@/utils'
import { isEditorialStudio } from '@/utils/glass2'
import Checkbox from '@/components/checkbox/Checkbox.vue'
import { attrToButtons, Button } from '@/components/buttons/buttons'
import ButtonItem from '@/components/buttons/ButtonItem.vue'
import ArrayReferenceText from '@/components/ArrayReferenceText.vue'
import { attrObjectToQuery } from '@/state/query'
import type {
  IColumn,
  ITableCombinedUserView,
  ITableExtendedRow,
  ITableExtendedValue,
  ITableRowTree,
} from '@/components/views/Table.vue'
import {
  ColorVariantAttribute,
  colorVariantFromAttribute,
  colorVariantFromCellColor,
  defaultVariantAttribute,
  getColorVariantAttributeClassName,
  getColorVariantAttributeVariables,
  interfaceButtonVariant,
  type IThemeRef,
} from '@/utils_colors'
import { currentValue } from '@/user_views/combined'
import { attrToLinkRef, type IQueryLink } from '@/links'
import { formatValue, formatValueToHtml } from '@/user_views/format'
import { isSingleLineCellText, tableCellAttr } from './cell_attributes'
import { editorialSignedAmount } from './editorial_cell_options'

import { statusToneFromAttribute, StatusTone } from './status_tone'
import StudioReferencePeek from './StudioReferencePeek.vue'

const statusVariantTones = new Map<string, StatusTone>([
  ['success', 'success'],
  ['green', 'success'],
  ['lime', 'success'],
  ['teal', 'teal'],
  ['warning', 'warning'],
  ['yellow', 'warning'],
  ['amber', 'warning'],
  ['orange', 'warning'],
  ['clay', 'clay'],
  ['danger', 'danger'],
  ['red', 'danger'],
  ['rose', 'danger'],
  ['info', 'info'],
  ['primary', 'info'],
  ['blue', 'info'],
  ['sky', 'info'],
  ['indigo', 'info'],
  ['purple', 'violet'],
  ['violet', 'violet'],
  ['gray', 'neutral'],
  ['grey', 'neutral'],
  ['secondary', 'neutral'],
])

const incomingPayments = new Set([
  'incoming',
  'in',
  'income',
  'credit',
  'входящее',
  'приход',
  'поступление',
])
const outgoingPayments = new Set([
  'outgoing',
  'out',
  'outcome',
  'expense',
  'debit',
  'исходящее',
  'расход',
  'списание',
])

const normalizeSemanticValue = (value: unknown) =>
  typeof value === 'string' ? value.trim().toLowerCase() : ''

const amountFormatter = new Intl.NumberFormat('ru-RU', {
  maximumSignificantDigits: 21,
  useGrouping: true,
})

const toneFromVariant = (variant: ColorVariantAttribute): StatusTone | null => {
  if (variant.type === 'existing') {
    const className = variant.className.toLowerCase()
    const configuredTone = statusVariantTones.get(className)
    if (configuredTone) return configuredTone

    for (const name of className.split(/[-_\s]+/u)) {
      const tone = statusVariantTones.get(name)
      if (tone) return tone
    }
    return null
  }

  const background = variant.variables['--backgroundColor']
  if (!background) return null
  try {
    const [hue, saturation, , alpha] = parseToHsla(background)
    if (saturation < 0.2 || alpha === 0) return null
    if (hue < 16 || hue >= 330) return 'danger'
    if (hue < 65) return 'warning'
    if (hue < 155) return 'success'
    if (hue < 192) return 'teal'
    if (hue < 253) return 'info'
    return 'violet'
  } catch (_) {
    return null
  }
}

@Component({
  emits: [
    'cell-click',
    'cell-mousedown',
    'cell-mouseover',
    'cell-mouseup',
    'cell-contextmenu',
    'toggle-children',
    'add-child',
    'open-record',
    'goto',
  ],
  components: {
    Checkbox,
    ButtonItem,
    StudioReferencePeek,
    ArrayReferenceText,
  },
})
export class TableCell extends Vue {
  private cellHasAlphaColorByComputedStyle = false

  // We don't bother to set types here properly, they matter no more than for TableRow.
  // The reason this is not a functional component is because of performance.
  // See https://forum.vuejs.org/t/performance-for-large-numbers-of-components/13545/10
  @Prop({ type: Object, required: true }) uv!: ITableCombinedUserView
  @Prop({ type: Object, required: true }) row!: ITableExtendedRow
  @Prop({ type: Boolean, default: false }) studentsList!: boolean
  @Prop({ type: Boolean, default: false }) editorial!: boolean
  @Prop({ type: Object, required: true }) value!: ITableExtendedValue
  @Prop({ type: Object, required: true }) column!: IColumn
  @Prop({ type: Number, required: true }) columnIndex!: number
  @Prop({ type: String, default: 'existing' }) from!: string
  @Prop({ type: Boolean, default: false }) lastFixed!: boolean
  @Prop({ type: Number }) fixedLeft!: number | undefined
  @Prop({ type: Object }) tree!: ITableRowTree | undefined
  @Prop({ type: Boolean, required: true }) showTree!: boolean
  @Prop({ type: Boolean, required: true }) showAddChild!: boolean
  @Prop({ type: Boolean, default: false }) notExisting!: boolean
  @Prop({ type: Number }) height!: number | undefined
  @Prop({ type: Number }) verticalPadding!: number | undefined
  @Prop({ type: Number }) minHeight!: number | undefined
  @Prop({ type: String }) verticalAlignment!: string | undefined

  get valueType(): ValueType {
    return this.uv.info.columns[this.columnIndex].valueType
  }

  // Массив ссылок: сервер присылает только id, названия подгружает ArrayReferenceText.
  get arrayReference() {
    const fieldType = this.value.info?.field?.fieldType
    if (fieldType?.type !== 'array' || fieldType.subtype.type !== 'reference')
      return null
    const ids = currentValue(this.value)
    if (!Array.isArray(ids) || ids.length === 0) return null
    return {
      ids: ids.filter((id): id is number => typeof id === 'number'),
      entity: fieldType.subtype.entity,
      optionsView: attrObjectToQuery(this.getCellAttr('options_view')) ?? null,
    }
  }

  get fieldTypeName(): string | null {
    return this.value.info?.field?.fieldType?.type ?? null
  }

  get isEditorialEditable(): boolean {
    if (
      !this.editorial ||
      this.column.type === 'buttons' ||
      !this.value.info?.field ||
      this.getCellAttr('soft_disabled')
    ) {
      return false
    }

    const control = this.getCellAttr('control')
    return !(
      control === 'user_view' ||
      control === 'static_text' ||
      control === 'static_image' ||
      control === 'buttons' ||
      control === 'iframe' ||
      control === 'barcode' ||
      control === 'qrcode'
    )
  }

  get requiredButEmpty() {
    return this.isNull && this.value.info?.field?.isNullable === false
  }

  get cellVariantClassName(): string | null {
    return getColorVariantAttributeClassName(this.cellColorVariantAttribute)
  }

  get cellColorVariantAttribute(): ColorVariantAttribute {
    const cellColorVariantAttribute = this.getCellAttr('cell_variant')
    const cellColor = this.getCellAttr('cell_color')
    const background = this.getCellAttr('background')
    const backgroundColor = this.getCellAttr('background_color')
    if (cellColorVariantAttribute) {
      return colorVariantFromAttribute(cellColorVariantAttribute)
    } else if (typeof cellColor === 'string') {
      return colorVariantFromCellColor(cellColor)
    } else if (typeof backgroundColor === 'string') {
      return colorVariantFromCellColor(backgroundColor)
    } else if (
      typeof backgroundColor === 'object' &&
      backgroundColor !== null
    ) {
      return colorVariantFromAttribute(backgroundColor)
    } else if (typeof background === 'string') {
      return colorVariantFromCellColor(background)
    } else if (typeof background === 'object' && background !== null) {
      return colorVariantFromAttribute(background)
    } else {
      return defaultVariantAttribute
    }
  }

  get optionVariantClassName() {
    return getColorVariantAttributeClassName(this.optionColorVariantAttribute)
  }

  get optionVariantVariables() {
    return getColorVariantAttributeVariables(this.optionColorVariantAttribute)
  }

  get optionColorVariantAttribute(): ColorVariantAttribute {
    return colorVariantFromAttribute(this.getCellAttr('option_variant'), {
      type: 'existing',
      className: 'option',
    })
  }

  get paymentDirection(): 'incoming' | 'outgoing' | null {
    const columns = this.uv.attributes['editorial_direction_columns']
    if (
      !Array.isArray(columns) ||
      !columns.includes(this.column.columnInfo.name)
    ) {
      return null
    }
    for (const value of [
      currentValue(this.value),
      this.value.pun,
      this.valueHtml,
    ]) {
      const direction = normalizeSemanticValue(value)
      if (incomingPayments.has(direction)) return 'incoming'
      if (outgoingPayments.has(direction)) return 'outgoing'
    }
    return null
  }

  get statusTone(): StatusTone | null {
    if (!this.editorial) return null

    const statusDot = this.getCellAttr('status_dot')
    if (
      statusDot === false ||
      this.column.type === 'buttons' ||
      this.valueType.type === 'bool' ||
      this.isNull ||
      this.valueHtml.trim() === ''
    ) {
      return null
    }

    const name = this.column.columnInfo.name
    const caption = this.$ustOrEmpty(this.column.caption).trim()
    const isStage =
      /(?:^|_)(?:stage|warmup|warming)(?:_|$)/iu.test(name) ||
      /^(?:прогрев|warmup|warming)(?:\s|$)/iu.test(caption)
    const isStatus =
      isStage ||
      /(?:^|_)status(?:_|$)/iu.test(name) ||
      /^(?:статус|status)(?:\s|$)/iu.test(caption)
    const configuredTone = statusToneFromAttribute(
      this.getCellAttr('status_tone'),
    )
    const option = this.optionColorVariantAttribute
    const optionTone = toneFromVariant(option)
    if (statusDot !== true && !isStatus && configuredTone === null) {
      const valueType = this.valueType.type
      const numeric = valueType === 'decimal' || valueType === 'int'
      if (numeric && this.fieldTypeName !== 'reference' && this.link === null)
        return null

      const hasCustomOption =
        option.type === 'inline' ||
        !['', 'option', 'default', 'transparent'].includes(option.className)
      return hasCustomOption ? (optionTone ?? 'neutral') : null
    }

    return (
      configuredTone ??
      optionTone ??
      toneFromVariant(this.cellColorVariantAttribute) ??
      'neutral'
    )
  }

  get isStudentClient(): boolean {
    const columns = this.uv.attributes['editorial_compact_boolean_columns']
    return (
      this.studentsList &&
      Array.isArray(columns) &&
      columns.includes(this.column.columnInfo.name)
    )
  }

  get showEditorialBoolean(): boolean {
    return (
      this.isStudentClient ||
      (this.editorial &&
        this.column.type !== 'buttons' &&
        this.valueType.type === 'bool' &&
        this.link === null)
    )
  }

  private get signedAmount(): number | null {
    const amount = this.value.value
    const type = this.valueType.type
    if (
      !this.editorial ||
      (type !== 'int' && type !== 'decimal') ||
      typeof amount !== 'number' ||
      !Number.isFinite(amount)
    ) {
      return null
    }

    return editorialSignedAmount(
      amount,
      this.getCellAttr('editorial_amount_sign'),
      this.hasExplicitNumberSign,
    )
  }

  get amountSign(): 'negative' | 'positive' | 'zero' | null {
    const amount = this.signedAmount
    if (amount === null) return null
    if (amount === 0) return 'zero'
    return amount < 0 ? 'negative' : 'positive'
  }

  get hasExplicitNumberSign(): boolean {
    return (
      (this.valueType.type === 'int' || this.valueType.type === 'decimal') &&
      this.getCellAttr('number_sign') === 'except_zero'
    )
  }

  private get signedAmountText(): string | null {
    const amount = this.signedAmount
    if (amount === null) return null
    if (amount === 0) return '0'
    const sign = amount < 0 ? '−' : '+'
    const fractionDigits = this.getCellAttr('fraction_digits')
    const formatter =
      typeof fractionDigits === 'number' &&
      Number.isInteger(fractionDigits) &&
      fractionDigits >= 0 &&
      fractionDigits <= 20
        ? getNumberFormatter('ru', fractionDigits)
        : amountFormatter
    const grouped = formatter.format(Math.abs(amount))
    return `${sign}${grouped}`
  }

  get valueHtml() {
    return (
      this.signedAmountText ??
      formatValueToHtml(this.valueType, this.value, {
        getCellAttr: (name) => this.getCellAttr(name),
        columnAttributeMappings:
          this.uv.columnAttributeMappings[this.columnIndex],
      })
    )
  }

  get studentsSurnameLink() {
    return this.studentsList &&
      this.column.columnInfo.name ===
        this.uv.attributes['editorial_avatar_column']
      ? this.row.extra.link
      : null
  }

  get editorialCellStyle(): string | undefined {
    const styles = this.uv.attributes['editorial_column_styles']
    if (!this.studentsList || !styles || typeof styles !== 'object')
      return undefined
    const style = (styles as Record<string, unknown>)[
      this.column.columnInfo.name
    ]
    return typeof style === 'string' ? style : undefined
  }

  navigateStudentsLink(event: MouseEvent, navigate: () => void) {
    event.stopPropagation()
    if (
      this.fieldTypeName === 'reference' &&
      this.isEditorialEditable &&
      event.detail > 0 &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey
    ) {
      this.$emit('cell-click', this.$refs.cell, event, navigate)
    } else {
      navigate()
    }
  }

  openStudentRecord(event: MouseEvent, navigate: () => void) {
    event.stopPropagation()
    this.$emit('open-record', navigate)
  }

  get studentsSurname(): string {
    const surname = currentValue(this.value)
    return typeof surname === 'string' ? surname.trim() : ''
  }

  get formattedValue(): string {
    return formatValue(this.valueType, this.value, {
      getCellAttr: (name) => this.getCellAttr(name),
      columnAttributeMappings:
        this.uv.columnAttributeMappings[this.columnIndex],
    })
  }

  get fitsSingleLine(): boolean {
    return this.column.fitContent && isSingleLineCellText(this.formattedValue)
  }

  get studentsInitials(): string {
    const columns = this.uv.attributes['editorial_avatar_initial_columns']
    if (!Array.isArray(columns))
      return this.studentsSurname.charAt(0).toLocaleUpperCase()
    return columns
      .map((column) => {
        const index = this.uv.info.columns.findIndex(
          ({ name }) => name === column,
        )
        const value = index < 0 ? null : currentValue(this.row.values[index])
        return typeof value === 'string' ? value.trim().charAt(0) : ''
      })
      .join('')
      .toLocaleUpperCase()
  }

  get studentsAvatarTone(): number {
    const name = this.studentsSurname
    let hash = 0
    for (const letter of name) {
      hash = (hash * 31 + letter.charCodeAt(0)) % 97
    }
    return hash % 8
  }

  get link() {
    const rawLink = this.getCellAttr('link')
    if (!rawLink) {
      return null
    }

    return attrToLinkRef(
      rawLink,
      currentValue(this.value),
      this.uv.extra.linkOpts,
    )
  }

  get referencePeekLink(): IQueryLink | null {
    const theme = this.$store.state.settings.currentThemeRef as IThemeRef | null
    if (
      !this.editorial ||
      !isEditorialStudio(theme) ||
      this.notExisting ||
      this.isNull
    ) {
      return null
    }

    const link = this.studentsSurnameLink ?? this.link
    if (link?.type !== 'query' || link.query.args.source.type !== 'named')
      return null

    const id = link.query.args.args?.['id']
    return typeof id === 'number' && Number.isSafeInteger(id) ? link : null
  }

  getReferencePeek() {
    return this.$refs.referencePeek as
      | InstanceType<typeof StudioReferencePeek>
      | undefined
  }

  onReferenceKeydown(event: KeyboardEvent) {
    if (event.key !== ' ' && event.key !== 'Enter') return
    const peek = this.getReferencePeek()
    if (
      !peek ||
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey ||
      !(event.currentTarget instanceof HTMLElement)
    )
      return

    event.stopPropagation()
    if (event.key === 'Enter') return

    event.preventDefault()
    if (!event.repeat) peek.openFrom(event.currentTarget)
  }

  get treeLevel() {
    if (this.column.treeUnfoldColumn) {
      return this.tree!.level ?? 0
    } else {
      return 0
    }
  }

  get isTreeCell() {
    return this.showTree && this.column.treeUnfoldColumn
  }

  get treeHasChildren() {
    return (
      this.isTreeCell &&
      this.tree?.children !== undefined &&
      this.tree.children.length > 0
    )
  }

  get buttons() {
    if (this.column.type === 'buttons') {
      return attrToButtons(this.value.value)
    } else {
      return []
    }
  }

  get addChildButton(): Button | null {
    if (!this.isTreeCell || !this.showAddChild || this.notExisting) {
      return null
    } else {
      return {
        type: 'callback',
        icon: 'add',
        tooltip: this.$t('add_child_tooplip').toString(),
        variant: interfaceButtonVariant,
        callback: () => this.$emit('add-child'),
      }
    }
  }

  get isNull() {
    // We use `value.value` here to highlight unvalidated values.
    return valueIsNull(this.value.value)
  }

  toggleChildren() {
    this.$emit('toggle-children', !this.tree!.arrowDown)
  }

  getCellAttr(name: string) {
    return tableCellAttr(this.uv, this.row, this.columnIndex, name)
  }

  get style() {
    const style = { ...this.column.style }

    if (this.height) {
      style['height'] = `${this.height}px`
    }

    if (this.verticalPadding != null) {
      style['--td-vertical-padding'] = `${this.verticalPadding}px`
    }

    if (this.minHeight != null) {
      const padding = this.verticalPadding ?? 16
      const contentMinHeight = Math.max(0, this.minHeight - padding * 2)
      style['--td-content-min-height'] = `${contentMinHeight}px`
    }

    if (this.verticalAlignment != null) {
      style['vertical-align'] =
        this.verticalAlignment === 'center' ? 'middle' : this.verticalAlignment
    }

    if (this.fixedLeft !== undefined) {
      style['left'] = `${this.fixedLeft}px`
    }

    if (this.getCellAttr('text_type') === 'codeeditor') {
      style['font-family'] = 'monospace'
    }

    const variantAttrs = getColorVariantAttributeVariables(
      this.cellColorVariantAttribute,
    )
    if (variantAttrs !== null) {
      Object.assign(style, variantAttrs)
    }

    return style
  }

  get cellHasAlphaColor(): boolean {
    const colorCandidates = [
      this.getCellAttr('cell_color'),
      this.getCellAttr('background_color'),
      this.getCellAttr('background'),
      getColorVariantAttributeVariables(this.cellColorVariantAttribute)?.[
        '--backgroundColor'
      ],
    ]
    const hasAlphaFromAttrs = colorCandidates.some(
      (color): color is string =>
        typeof color === 'string' && this.hasAlphaChannel(color),
    )
    return hasAlphaFromAttrs || this.cellHasAlphaColorByComputedStyle
  }

  private parseAlphaValue(rawAlpha: string): number | null {
    const normalized = rawAlpha.trim()
    if (!normalized) {
      return null
    }
    if (normalized.endsWith('%')) {
      const percent = Number(normalized.slice(0, -1))
      return Number.isFinite(percent)
        ? Math.max(0, Math.min(1, percent / 100))
        : null
    }
    const value = Number(normalized)
    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : null
  }

  private getColorAlpha(color: string): number | null {
    const normalizedColor = color.trim()
    if (!normalizedColor) {
      return null
    }

    try {
      const rgba = parseToRgba(normalizedColor)
      return rgba[3]
    } catch {
      // Fallbacks for notations not fully supported by parser.
    }

    if (/^#[\da-f]{4}$/i.test(normalizedColor)) {
      return parseInt(normalizedColor[4], 16) / 15
    }

    if (/^#[\da-f]{8}$/i.test(normalizedColor)) {
      return parseInt(normalizedColor.slice(7), 16) / 255
    }

    const fnMatch = normalizedColor.match(/^(rgba?|hsla?)\((.+)\)$/i)
    if (fnMatch) {
      const fnName = fnMatch[1].toLowerCase()
      const fnArgs = fnMatch[2].trim()
      const slashIndex = fnArgs.lastIndexOf('/')
      if (slashIndex >= 0) {
        return this.parseAlphaValue(fnArgs.slice(slashIndex + 1))
      }
      const parts = fnArgs.split(',').map((part) => part.trim())
      if ((fnName === 'rgba' || fnName === 'hsla') && parts.length >= 4) {
        return this.parseAlphaValue(parts[3])
      }
      return 1
    }

    return null
  }

  private hasAlphaChannel(color: string): boolean {
    const alpha = this.getColorAlpha(color)
    return alpha !== null && alpha < 1
  }

  private isCssColor(color: string): boolean {
    return this.getColorAlpha(color) !== null
  }

  private resolveCssColor(
    value: string,
    computedStyle: CSSStyleDeclaration,
    depth = 0,
  ): string | null {
    const trimmed = value.trim()
    if (!trimmed) {
      return null
    }
    if (this.isCssColor(trimmed)) {
      return trimmed
    }
    if (depth > 8 || !trimmed.startsWith('var(') || !trimmed.endsWith(')')) {
      return null
    }

    const inside = trimmed.slice(4, -1)
    const commaIndex = inside.indexOf(',')
    const varName =
      commaIndex >= 0 ? inside.slice(0, commaIndex).trim() : inside.trim()
    const fallback =
      commaIndex >= 0 ? inside.slice(commaIndex + 1).trim() : null

    if (!varName.startsWith('--')) {
      return null
    }

    const varValue = computedStyle.getPropertyValue(varName).trim()
    const resolvedVar = this.resolveCssColor(varValue, computedStyle, depth + 1)
    if (resolvedVar !== null) {
      return resolvedVar
    }

    if (fallback) {
      return this.resolveCssColor(fallback, computedStyle, depth + 1)
    }
    return null
  }

  mounted() {
    this.updateComputedBackgroundAlphaFlag()
  }

  updated() {
    this.updateComputedBackgroundAlphaFlag()
  }

  private updateComputedBackgroundAlphaFlag() {
    const cell = this.$refs.cell as HTMLElement | undefined
    if (!cell) {
      return
    }
    const computedStyle = getComputedStyle(cell)
    const hasAlpha = [
      computedStyle.backgroundColor,
      computedStyle.getPropertyValue('--backgroundColor'),
      computedStyle.getPropertyValue('--cell-backgroundColor'),
    ]
      .map(
        (color) => this.resolveCssColor(color, computedStyle) ?? color.trim(),
      )
      .some((color) => this.hasAlphaChannel(color))
    if (hasAlpha !== this.cellHasAlphaColorByComputedStyle) {
      this.cellHasAlphaColorByComputedStyle = hasAlpha
    }
  }
}

export default toNative(TableCell)
</script>

<style lang="scss" scoped>
@include variant-to-local('cell');
@include variant-to-local('option');

.option {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--option-borderColor);
  border-radius: 0.5rem;
  background-color: var(--option-backgroundColor);
  padding: 0.35rem 0.6rem;
  max-width: 100%;
  max-height: 100%;
  color: var(--option-foregroundColor);

  .option-link {
    @include material-button('reference');

    & {
      display: flex;
      flex-shrink: 0;
      opacity: 0.5;
      border: none;
      overflow: visible;
    }
  }

  .option-link:hover {
    opacity: 1;
    text-decoration: none;
  }

  .text {
    color: var(--option-foregroundColor);
  }
}

.reference-option {
  padding: 0.24rem 0.55rem;
}

.add-child {
  position: absolute;
  right: 0;
  bottom: 0;
}

.tree-level-circles {
  display: flex;
  flex: 0 0 auto;
  justify-content: flex-start;
  align-items: center;
  gap: 0.3rem;
  padding-right: 0.5rem;
  height: 1rem;
}

.tree-level-circle {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 1rem;
  height: 1rem;
  font-size: icon-size();
}

.tree-level-circle-inner {
  border-radius: 50%;
  background-color: var(--icon-color);
  width: 0.1875rem;
  height: 0.1875rem;
}

.tree-toggle-expand {
  transform-origin: center;
  transition: transform 0.2s;
  cursor: pointer;
  width: 1rem;
  height: 1rem;
  pointer-events: auto !important;
  color: var(--icon-color);
  .material-icons {
    font-size: 1rem;
  }
  &:hover {
    color: #000;
  }
  &.down {
    transform: rotate(90deg);
  }
}

.table-td {
  position: relative;
  padding-top: var(--td-vertical-padding, 1rem);
  padding-right: 0.5rem;
  padding-bottom: var(--td-vertical-padding, 1rem);
  padding-left: 0.5rem;
  touch-action: manipulation;
  font-size: 0.875rem;
  user-select: none;

  &.cursor:not(.editorial-cell) {
    box-shadow:
      inset 2px 2px 0 var(--FocusBorderColor),
      inset -2px -2px 0 var(--FocusBorderColor);
  }
  &:is(.cursor, .selected):not(.editorial-cell) {
    border-bottom-color: var(--FocusBorderColor);
  }
}

.table-td.cell-alpha-blur::before,
.table-td.fixed-cell::before {
  position: absolute;
  z-index: 0;
  inset: 0;
  background-color: var(--cell-backgroundColor, var(--table-backgroundColor));
  pointer-events: none;
  content: '';
}

.table-td.cell-alpha-blur,
.table-td.fixed-cell {
  isolation: isolate;
}

/* Only sticky cells need to blur what scrolls under them. Safari also blurs
   the content of a non-sticky cell with backdrop-filter (reference chips). */
.table-td.fixed-cell::before,
.table-td.fixed-cell {
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.table-td.cell-alpha-blur > .td-content,
.table-td.fixed-cell > .td-content {
  position: relative;
  z-index: 1;
}

.editorial-cell:is(.cursor, .selected),
.editorial-editable-cell:is(:hover, :focus-within) {
  > .td-content {
    position: relative;
    z-index: 1;
  }

  &::after {
    position: absolute;
    inset: 3px 5px;
    border-radius: 6px;
    background: var(--surface-hover);
    pointer-events: none;
    content: '';
  }
}

.editorial-cell.selected::after {
  background: color-mix(in srgb, var(--accent-500) 12%, var(--surface-inset));
}

.editorial-cell.cursor::after {
  background: var(--surface-inset);
}

.selection-overlay {
  position: absolute;
  top: -0.5rem;
  left: -1rem;
  opacity: 0.5;
  background-color: var(--FocusBorderColor);
  width: calc(100% + 2rem);
  height: calc(100% + 1rem);
  pointer-events: none;
}

.td-content {
  height: inherit;
  min-height: var(--td-content-min-height, 2rem);
  max-height: 14rem;
  overflow: hidden;
  text-overflow: ellipsis;

  :deep(.checkbox) {
    padding: 0;
    .material-icons {
      position: relative;
    }
  }

  :deep(button) {
    cursor: pointer;
    pointer-events: all;
  }

  :deep(ul.actions) {
    > span {
      cursor: pointer;
    }
  }

  :deep(a) {
    cursor: pointer;

    &:link {
      color: inherit !important;
    }

    &:visited {
      color: inherit !important;
    }
  }

  .add-child {
    /* We use this instead of `visibility: hidden`, to be able expand by single tap on Iphones,
         see https://habr.com/en/post/212959/ for details */
    opacity: 0.0001;
  }

  &.selected .add-child,
  &:hover .add-child {
    opacity: 1;
  }
}

.checkbox_click-none {
  pointer-events: none;
}

.reference-open-modal {
  @include material-button('option');

  & {
    align-self: center;
    margin: 0;
    margin-right: 0.25rem;
    margin-left: -0.25rem;
    border: none;
    background: none;
    padding: 0;
    pointer-events: auto !important;
  }
}

span.reference-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: normal;
}

.cell-text {
  overflow: hidden;
  line-height: 1rem;
  text-overflow: ellipsis;
  white-space: break-spaces;
  word-break: keep-all;
  &.date-time {
    white-space: pre;
  }
  &.tree {
    display: flex;
    justify-content: flex-begin;
    align-items: center;
    align-self: center;
  }
}

.text {
  overflow: hidden;
  color: var(--cell-foregroundColor);
  text-overflow: ellipsis;
}

.table-fit-content-cell .td-content :is(.cell-text, .reference-text, .text) {
  white-space: pre !important;
}

.cell-buttons-panel {
  flex-wrap: wrap;
}
</style>
