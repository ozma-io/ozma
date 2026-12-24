<i18n>
{
  "en": { "select_row": "Select row", "select_student_row": "Select student", "open_record": "Open record" },
  "ru": { "select_row": "Выбрать строку", "select_student_row": "Выбрать студента", "open_record": "Открыть запись" },
  "es": { "select_row": "Seleccionar fila", "select_student_row": "Seleccionar estudiante", "open_record": "Abrir registro" }
}
</i18n>

<template>
  <tr :style="style" :class="['table-tr', { selected: row.extra.selected }]">
    <td
      v-if="showSelectionColumn"
      class="fixed-cell select-row-cell"
      :class="{
        'last-fixed-cell': !showLinkColumn && fixedColumnsLength === 0,
      }"
      @click="$emit('select', $event)"
    >
      <div class="cell-wrapper">
        <input
          v-if="editorial"
          class="editorial-row-checkbox"
          type="checkbox"
          :checked="row.extra.selected"
          :aria-label="selectRowLabel"
          @click.stop="selectRowWithCheckbox"
        />
        <Checkbox v-else :checked="row.extra.selected" />
      </div>
    </td>
    <td
      v-if="showLinkColumn"
      class="fixed-cell add-entry-cell"
      :class="{
        'without-selection-cell': !showSelectionColumn,
        'has-link': row.extra.link,
        'last-fixed-cell': fixedColumnsLength === 0,
      }"
    >
      <OzmaLink
        v-if="row.extra.link"
        :link="row.extra.link"
        class="icon-link"
        :intercept-click="openRecord"
        @goto="$emit('goto', $event)"
      >
        <AppIcon
          :name="editorial ? 'open_in_new' : 'edit'"
          aria-hidden="true"
        />
        <span class="oz:sr-only!">{{ $t('open_record') }}</span>
      </OzmaLink>
    </td>
    <TableCell
      v-for="(i, tableColI) in columnIndexes"
      :key="i"
      :ref="`cell-${i}`"
      :uv="uv"
      :row="row"
      :value="row.values[i]"
      :tree="row.extra.tree || undefined"
      :column-index="i"
      :column="columns[i]"
      :not-existing="notExisting"
      :last-fixed="tableColI === fixedColumnsLength - 1"
      :fixed-left="fixedColumnPositions[i]"
      :show-tree="showTree"
      :height="height"
      :vertical-padding="verticalPadding"
      :min-height="minHeight"
      :vertical-alignment="verticalAlignment"
      :show-add-child="Boolean(uv.emptyRow)"
      :students-list="studentsList"
      :editorial="editorial"
      @cell-click="
        (cell: HTMLElement, event: MouseEvent, navigate?: () => void) =>
          $emit('cell-click', tableColI, cell, event, navigate)
      "
      @cell-mousedown="
        (cell: HTMLElement, event: MouseEvent) =>
          $emit('cell-mousedown', tableColI, cell, event)
      "
      @cell-mouseover="
        (cell: HTMLElement, event: MouseEvent) =>
          $emit('cell-mouseover', tableColI, cell, event)
      "
      @cell-mouseup="
        (cell: HTMLElement, event: MouseEvent) =>
          $emit('cell-mouseup', tableColI, cell, event)
      "
      @cell-contextmenu="
        (cell: HTMLElement, event: MouseEvent) =>
          $emit('cell-contextmenu', tableColI, cell, event)
      "
      @toggle-children="$emit('toggle-children', $event)"
      @add-child="$emit('add-child')"
      @open-record="$emit('open-record', $event)"
      @goto="$emit('goto', $event)"
    />
  </tr>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'
import type { CSSProperties } from 'vue'

import TableCell from '@/components/views/table/TableCell.vue'
import Checkbox from '@/components/checkbox/Checkbox.vue'
import { rawToUserString } from '@/state/translations'
import type {
  IColumn,
  ITableCombinedUserView,
  ITableExtendedRowCommon,
} from '@/components/views/Table.vue'

@Component({
  emits: [
    'select',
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
    TableCell,
    Checkbox,
  },
})
export class TableRow extends Vue {
  get selectRowLabel(): string {
    const label = rawToUserString(
      this.uv.attributes['editorial_select_row_label'],
    )
    return label === null
      ? this.$t('select_row').toString()
      : this.$ustOrEmpty(label)
  }
  // The reason this is not a functional component is because of performance.
  // See https://forum.vuejs.org/t/performance-for-large-numbers-of-components/13545/10
  @Prop({ type: Object, required: true }) row!: ITableExtendedRowCommon
  @Prop({ type: Array, required: true }) columnIndexes!: number[]
  @Prop({ type: Array, required: true }) columns!: IColumn[]
  @Prop({ type: Object, required: true }) fixedColumnPositions!: Record<
    number,
    number
  >
  @Prop({ type: Number, required: true }) fixedColumnsLength!: number
  @Prop({ type: Object, required: true }) uv!: ITableCombinedUserView
  @Prop({ type: Boolean, default: false }) notExisting!: boolean
  @Prop({ type: Boolean, default: false }) showTree!: boolean
  @Prop({ type: Boolean, default: false }) showLinkColumn!: boolean
  @Prop({ type: Boolean, default: false }) showSelectionColumn!: boolean
  @Prop({ type: Boolean, default: false }) studentsList!: boolean
  @Prop({ type: Boolean, default: false }) editorial!: boolean

  openRecord(event: MouseEvent, navigate: () => void) {
    event.stopPropagation()
    this.$emit('open-record', navigate)
  }

  selectRowWithCheckbox(event: MouseEvent) {
    this.$emit('select', event)
    const checkbox = event.currentTarget as HTMLInputElement
    checkbox.checked = this.row.extra.selected
  }

  private getRowAttr(name: string) {
    return this.row.attributes?.[name] || this.uv.attributes[name]
  }

  get style() {
    const style: CSSProperties = {}

    if (this.height !== null) {
      style['white-space'] = 'nowrap'
      style['--max-height'] = `${this.height}px`
    }

    if (this.verticalPadding !== null) {
      style['--td-vertical-padding'] = `${this.verticalPadding}px`
    }

    if (this.verticalAlignment !== null) {
      style['--td-vertical-align'] =
        this.verticalAlignment === 'center' ? 'middle' : this.verticalAlignment
    }

    return style
  }

  get height() {
    const raw = this.getRowAttr('row_height')
    if (typeof raw === 'number') {
      return raw
    } else {
      return null
    }
  }

  get minHeight() {
    const raw = this.getRowAttr('min_row_height')
    if (typeof raw === 'number') {
      return raw
    } else {
      return null
    }
  }

  get verticalPadding() {
    const raw = this.getRowAttr('vertical_padding')
    if (typeof raw === 'number') {
      return raw
    } else {
      return null
    }
  }

  get verticalAlignment(): 'top' | 'center' | 'bottom' | null {
    const raw = this.getRowAttr('vertical_alignment')
    if (raw === 'top' || raw === 'center' || raw === 'bottom') {
      return raw
    } else {
      return null
    }
  }
}

export default toNative(TableRow)
</script>

<style lang="scss" scoped>
.disabled-cell {
  background-color: var(--ControlDisableColor);
}

.add-entry-cell {
  width: 100%;
  height: 100%;
}
.icon-link {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  color: var(--icon-color);
  &:hover {
    background-color: var(--button-hover-background);
    text-decoration: none;
  }
}

.table-tr {
  background-color: var(--table-backgroundColor);
  height: 100%;
}

td {
  vertical-align: var(--td-vertical-align, middle);
  background-color: var(--cell-backgroundColor, var(--table-backgroundColor));
  overflow: hidden;
  color: var(--cell-foregroundColor, var(--table-foregroundColor));
  text-overflow: ellipsis;
  white-space: nowrap;
}

.select-row-cell {
  height: 100%;
  .cell-wrapper {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100%;
  }
  :deep(.checkbox) {
    justify-content: center;
    padding-top: 0;
    height: auto;
  }
}

.selected td {
  background-color: var(--table-backgroundDarker1Color);
  color: var(--table-foregroundColor);
}

.table-tr > td:last-child {
  border-right: none;
}

td :deep(p) {
  max-height: var(--max-height, 10rem);
  overflow-y: auto;
}

td :deep(p) {
  margin: 0;
  width: 100%;
  overflow: hidden;
  line-height: normal;
  text-overflow: ellipsis;
  white-space: initial;
}

td :deep(p:hover) {
  overflow-x: hidden;
  overflow-y: auto;
}

/* !importants was used because styles for fixed columns have priority otherwise. */
td.required-cell {
  background-color: var(--WarningColor) !important;
}

td.selected {
  z-index: 15;
}

@media screen and (min-device-width: 813px) and (orientation: landscape) {
  td.select_fixed {
    position: sticky;
    z-index: 20;
  }

  .table-tr.selected .fixed-cell {
    background-color: var(--table-backgroundDarker1Color);
  }
}
</style>
