<template>
  <div
    ref="cellEdit"
    :class="[
      'cell-variant',
      'cell-local-variant',
      'table-cell-edit',
      'oz:[border:1px_solid_var(--MainBorderColor)]!',
    ]"
    :style="{
      top: `${renderedCellCoords.y}px`,
      left: `${renderedCellCoords.x}px`,
      '--table-cell-edit-height': height ? `${height}px` : 'auto',
      '--table-cell-edit-width': width ? `${width}px` : '0px',
      minHeight: minHeight ? `${minHeight}px` : 'auto',
      maxHeight: `${maxHeight}px`,
    }"
  >
    <slot />
  </div>
</template>

<script lang="ts">
import { toNative, Component, Prop, Vue, Watch } from 'vue-facing-decorator'

interface ICellCoords {
  x: number
  y: number
}

@Component
export class TableCellEdit extends Vue {
  @Prop({ type: Number }) x!: number | undefined
  @Prop({ type: Number }) y!: number | undefined
  @Prop() width!: number
  @Prop() height!: number
  @Prop() minHeight!: number

  private movedCellCoords: ICellCoords | null = null

  /* TableCellEdit can be bigger than cell it represents, but we need to constrain it's max-height by screen height.
   * We can't do it by CSS, so we update it in JS */
  maxHeight = 0

  /* TableCellEdit's height can be changed by editing
   * and to keep it's position updated we need to observe it by ResizeObserver */
  private resizeObserver: ResizeObserver | null = null

  private getFixedContainingBlock(): HTMLElement | null {
    let current = (this.$el as HTMLElement | undefined)?.parentElement ?? null

    while (current) {
      const style = window.getComputedStyle(current)
      const backdropFilter =
        style.backdropFilter || style.getPropertyValue('backdrop-filter')
      const webkitBackdropFilter = style.getPropertyValue(
        '-webkit-backdrop-filter',
      )
      const willChange = style.willChange || ''
      const contain = style.contain || ''
      const hasContainingBlock =
        style.transform !== 'none' ||
        style.perspective !== 'none' ||
        style.filter !== 'none' ||
        (backdropFilter !== '' && backdropFilter !== 'none') ||
        (webkitBackdropFilter !== '' && webkitBackdropFilter !== 'none') ||
        contain.includes('paint') ||
        willChange.includes('transform') ||
        willChange.includes('filter')

      if (hasContainingBlock) {
        return current
      }

      current = current.parentElement
    }

    return null
  }

  private getViewportRect(): DOMRect {
    const ownRoot = this.$el as HTMLElement | undefined
    const viewport = ownRoot?.closest('.userview-div')

    if (viewport instanceof HTMLElement) {
      return viewport.getBoundingClientRect()
    }

    return new DOMRect(0, 0, window.innerWidth, window.innerHeight)
  }

  private updateMaxHeight() {
    this.maxHeight = this.getViewportRect().height || this.height || 0
  }

  private updateMovedCoords() {
    const cellRect = (
      this.$refs['cellEdit'] as HTMLElement | undefined
    )?.getBoundingClientRect()
    if (!cellRect) {
      this.movedCellCoords = null
      return
    }
    const viewportRect = this.getViewportRect()

    const cellRight = this.sourceCoords.x + cellRect.width
    const cellBottom = this.sourceCoords.y + cellRect.height
    const offsetX =
      cellRight > viewportRect.right ? cellRight - viewportRect.right : 0
    const offsetY =
      cellBottom > viewportRect.bottom ? cellBottom - viewportRect.bottom : 0

    this.movedCellCoords = {
      x: this.sourceCoords.x - offsetX,
      y: this.sourceCoords.y - offsetY,
    }
  }

  private mounted() {
    const cellRef = this.$refs['cellEdit'] as HTMLElement | undefined
    if (!cellRef) {
      throw Error("Can't find `cellEdit` ref")
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateMovedCoords())
      this.resizeObserver.observe(cellRef)
    }
    this.updateMovedCoords()
    this.updateMaxHeight()

    /* eslint-disable @typescript-eslint/unbound-method */
    window.addEventListener('resize', this.updateMaxHeight)
    /* eslint-enable @typescript-eslint/unbound-method */
  }

  private beforeUnmount() {
    this.resizeObserver?.disconnect()
    /* eslint-disable @typescript-eslint/unbound-method */
    window.removeEventListener('resize', this.updateMaxHeight)
    /* eslint-enable @typescript-eslint/unbound-method */
  }

  @Watch('sourceCoords')
  private coordsUpdated() {
    this.updateMovedCoords()
  }

  private get sourceCoords(): ICellCoords {
    return { x: this.x ?? 0, y: this.y ?? 0 }
  }

  private get cellCoords(): ICellCoords {
    return this.movedCellCoords ?? this.sourceCoords
  }

  get renderedCellCoords(): ICellCoords {
    const coords = this.cellCoords
    const containingBlock = this.getFixedContainingBlock()

    if (!containingBlock) {
      return coords
    }
    const containingBlockRect = containingBlock.getBoundingClientRect()

    return {
      x: coords.x - containingBlockRect.left + containingBlock.scrollLeft,
      y: coords.y - containingBlockRect.top + containingBlock.scrollTop,
    }
  }
}

export default toNative(TableCellEdit)
</script>

<style lang="scss" scoped>
@include variant-to-local('cell');

.table-cell-edit {
  display: flex;
  position: fixed;
  top: 0;
  z-index: 9999;
  box-shadow:
    0 1rem 3rem rgba(0, 0, 0, 0.175),
    0 0 0 0.2rem var(--FocusBorderColor); /* First shadow is as `shadow-lg` */
  background: var(--cell-backgroundColor);
  padding: 1rem 0.5rem 0 0.5rem;
  width: min-content;
  min-width: max(200px, var(--table-cell-edit-width));
  font-size: 0.875rem;

  :deep(.input-textarea) {
    padding: 0;
  }

  :deep(.select-container) {
    border: none;
  }
}

.editorial-table > .table-cell-edit {
  align-items: center;
  box-shadow: none;
  border: 0 !important;
  border-radius: 8px;
  background: var(--surface-card);
  padding: 3px 5px;

  ::v-deep
    .input-slot
    :is(.input-group, .select-container, .textarea-field_cell-edit) {
    box-shadow: none !important;
    border: 1px solid var(--border-subtle) !important;
    border-radius: 6px;
    background: var(--surface-inset) !important;

    &:is(:focus, :focus-within) {
      border-color: color-mix(
        in srgb,
        var(--border-focus) 45%,
        var(--border-subtle)
      ) !important;
    }
  }

  ::v-deep .input-slot .textarea-field_cell-edit {
    padding: 6px 8px;
    width: 100%;
  }

  ::v-deep .indicator-container.cell-edit {
    top: 0;
    left: auto;
    z-index: 1;
    inset-inline-end: 1px;
    border: 0;
    background: transparent;
    width: 8px;
    height: 8px;
    pointer-events: none;
  }
}

.editorial-table
  > .table-cell-edit:has(
    > :is(
        .form-control--editorial-table-text,
        .form-control--editorial-table-calendar
      )
  ) {
  width: var(--table-cell-edit-width);
  min-width: 0;

  ::v-deep .input-slot .input-group {
    flex-wrap: nowrap;
    align-items: center;
    gap: 5px;
    padding-inline-start: 8px;
  }

  ::v-deep .form-control:is(.input-field, .calendar-input) {
    background: transparent !important;
    padding: 5px 8px 5px 0 !important;
    min-width: 0;
    height: auto;
    min-height: 28px !important;
    color: var(--text-primary) !important;
    font-weight: 500;
    font-size: 13px !important;
    line-height: 1.35;
  }

  ::v-deep .calendar-icon .material-icons {
    flex: 0 0 auto;
    color: var(--text-muted);
    font-size: 14px;
  }
}
</style>
