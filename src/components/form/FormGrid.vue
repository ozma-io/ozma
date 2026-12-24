<template>
  <UiContainer fluid class="form_container" :style="containerStyle">
    <UiRow class="layout-row--compact form-grid-layout" :style="stackStyle">
      <FormGridBlock
        v-for="(block, blockI) in gridContent"
        :key="blockI"
        v-slot="slotProps"
        :block-content="block"
        :outline-key="String(blockI)"
        :first-level="true"
        :has-no-content="
          block.type !== 'element' && Boolean(block.hasNoContent)
        "
        :single-user-view-section="
          block.type === 'section' && Boolean(block.singleUserViewSection)
        "
        :resize-enabled="canResize(block)"
        :resize-span="resizeSpan(block)"
        :resize-global="block.resizeGlobal || false"
        :resize-column="block.type === 'section_with_sub_blocks'"
        :stack-basis="stackBasis(block)"
        :layout-fraction="layoutFraction(block)"
        :layout-gaps="layoutGaps(block)"
        @resize-start="startResize($event, block)"
        @resize-move="moveResize($event, block)"
        @resize-end="endResize($event, block)"
        @resize-cancel="cancelResize($event, block)"
        @resize-key="resizeKey($event, block)"
        @resize-reset="resetResize(block)"
        @stack-scale-draft="setStackDraft(block, $event)"
      >
        <slot :element="slotProps.element" />
      </FormGridBlock>
    </UiRow>
  </UiContainer>
</template>

<script lang="ts">
import { toNative, Vue, Component, Prop, Inject } from 'vue-facing-decorator'

import FormGridBlock from '@/components/form/FormGridBlock.vue'
import {
  beginFormResize,
  endFormResize,
  formResizeKey,
} from '@/components/views/form/form_resize'
import type { FormResize } from '@/components/views/form/form_resize'

export interface IGridBase {
  size: number
  resizeKey?: number
  resizeGlobal?: boolean
}

export interface IGridInput<T> extends IGridBase {
  type: 'element'
  element: T
  isUserView?: boolean
}

export interface IGridSection<T> extends IGridBase {
  type: 'section'
  anchor?: string
  outlineTitle?: string
  content: GridElement<T>[]
  singleUserViewSection?: boolean
  hasNoContent?: boolean
  inset?: boolean
}

export interface IGridSubBlock<T> {
  resizeKey?: string
  title?: string
  outlineTitle?: string
  shared?: boolean
  collapsible?: boolean
  hasCard: boolean
  splitColumns?: boolean
  paired?: boolean
  shortcuts?: { title: string; target: string }[]
  color?: string
  content: GridElement<T>[]
}

export interface IGridSectionWithSubBlocks<T> extends IGridBase {
  type: 'section_with_sub_blocks'
  title?: string
  subBlocks: IGridSubBlock<T>[]
  hasNoContent?: boolean
  stack?: boolean
  anchor?: string
}

export type GridElement<T> =
  | IGridInput<T>
  | IGridSection<T>
  | IGridSectionWithSubBlocks<T>

interface ResizePreview {
  frame: number | null
  span: number | null
  fitScale: number
  container: HTMLElement
  grid: HTMLElement
  styles: Array<{ element: HTMLElement; style: string | null }>
  rows: Array<Array<{ element: HTMLElement; weight: number; changed: boolean }>>
  stacks: Array<{ weight: number; changed: boolean }>
  columns: HTMLElement[]
  handle: HTMLElement
  ariaValue: string | null
}

const resizePreviews = new WeakMap<FormGrid, ResizePreview>()

@Component({ components: { FormGridBlock } })
export class FormGrid extends Vue {
  @Prop({ type: Array }) gridContent!: GridElement<any>[]
  @Inject({ from: formResizeKey, default: null }) resize!: FormResize | null
  private drag: {
    pointer: number
    x: number
    span: number
    unit: number
    key: string | number
    trackWidth?: number
    available?: number
  } | null = null
  private stackDrafts: Record<string, number> = {}
  private baseWidth = 0
  private maxWidth = 0
  private containerObserver: ResizeObserver | null = null
  private viewportResizeHandler: (() => void) | null = null

  private mounted() {
    const parent = (this.$el as HTMLElement).parentElement
    if (!parent) return
    this.containerObserver = new ResizeObserver(() => this.measureContainer())
    this.containerObserver.observe(parent)
    const boundary = parent.closest('.vm--modal, .nested-userview')
    if (boundary) this.containerObserver.observe(boundary)
    this.viewportResizeHandler = () => this.measureContainer()
    window.addEventListener('resize', this.viewportResizeHandler)
    this.measureContainer()
  }

  private beforeUnmount() {
    this.clearResizePreview()
    if (this.drag) endFormResize(this.$el)
    this.containerObserver?.disconnect()
    if (this.viewportResizeHandler)
      window.removeEventListener('resize', this.viewportResizeHandler)
  }

  private measureContainer() {
    const parent = (this.$el as HTMLElement).parentElement
    if (!parent) return
    const rect = parent.getBoundingClientRect()
    const center = rect.left + rect.width / 2
    const boundary = parent
      .closest('.vm--modal, .nested-userview')
      ?.getBoundingClientRect()
    const left = Math.max(0, boundary?.left ?? 0)
    const right = Math.min(
      window.innerWidth,
      boundary?.right ?? window.innerWidth,
    )
    this.baseWidth = rect.width
    this.maxWidth = Math.max(
      0,
      2 * Math.min(center - left - 60, right - 60 - center),
    )
  }

  private get layoutRows(): Array<{
    blocks: GridElement<any>[]
    total: number
  }> {
    if (
      !this.resize?.enabled() ||
      this.gridContent.some(
        (block) => block.type === 'section_with_sub_blocks' && block.stack,
      )
    )
      return []
    const rows: Array<{ blocks: GridElement<any>[]; total: number }> = []
    let row: { blocks: GridElement<any>[]; total: number } | undefined
    let originalTotal = 0
    for (const block of this.gridContent) {
      if (block.type !== 'element' && block.hasNoContent) continue
      const size = block.size || 12
      if (!row || originalTotal + size > 12) {
        row = { blocks: [], total: 0 }
        rows.push(row)
        originalTotal = 0
      }
      row.blocks.push(block)
      row.total += this.layoutWeight(block)
      originalTotal += size
    }
    return rows
  }

  private layoutWeight(block: GridElement<any>): number {
    if (block.type !== 'section_with_sub_blocks')
      return this.isGlobal(block) ? block.size : this.resizeSpan(block)
    const draft = this.stackDrafts[String(block.resizeKey)] ?? 1
    const scale = Math.max(
      1,
      draft,
      ...block.subBlocks.map((sub) =>
        sub.resizeKey ? this.resize!.span(sub.resizeKey, 12) / 12 : 1,
      ),
    )
    return (block.size * scale * this.resizeSpan(block)) / 12
  }

  layoutFraction(block: GridElement<any>): number | undefined {
    const row = this.layoutRows.find((item) => item.blocks.includes(block))
    return row ? this.layoutWeight(block) / Math.max(12, row.total) : undefined
  }

  layoutGaps(block: GridElement<any>): number {
    return Math.max(
      0,
      (this.layoutRows.find((item) => item.blocks.includes(block))?.blocks
        .length ?? 1) - 1,
    )
  }

  private get fitScale(): number {
    const rowScale = Math.max(
      1,
      ...this.layoutRows.map((row) => row.total / 12),
    )
    const stacks = this.gridContent.filter(
      (item): item is IGridSectionWithSubBlocks<any> =>
        item.type === 'section_with_sub_blocks' && Boolean(item.stack),
    )
    if (stacks.length < 2 || !this.resize?.enabled()) return rowScale
    const weights = this.stackWeights(stacks)
    return Math.max(rowScale, weights[0] + weights[1])
  }

  get containerStyle(): Record<string, string> | undefined {
    if (
      !this.baseWidth ||
      !this.maxWidth ||
      this.fitScale <= 1 ||
      !this.resize?.enabled() ||
      this.$isMobile
    )
      return undefined
    const width = Math.min(this.maxWidth, this.baseWidth * this.fitScale)
    if (Math.abs(width - this.baseWidth) <= 0.5) return undefined
    return {
      width: `${width}px`,
      maxWidth: 'none',
      marginLeft: `${(this.baseWidth - width) / 2}px`,
    }
  }

  private stackWeights(stacks: IGridSectionWithSubBlocks<any>[]): number[] {
    return stacks.slice(0, 2).map((block, lane) => {
      const laneStacks = stacks.filter((_item, index) => index % 2 === lane)
      const scale = Math.max(
        1,
        ...laneStacks.flatMap((item) => [
          this.stackDrafts[String(item.resizeKey)] ?? 1,
          ...item.subBlocks.map((sub) =>
            sub.resizeKey ? this.resize!.span(sub.resizeKey, 12) / 12 : 1,
          ),
        ]),
      )
      return (this.stackBasis(block) * scale * this.resizeSpan(block)) / 12
    })
  }

  get stackStyle(): Record<string, string> | undefined {
    const stacks = this.gridContent.filter(
      (item): item is IGridSectionWithSubBlocks<any> =>
        item.type === 'section_with_sub_blocks' && Boolean(item.stack),
    )
    if (stacks.length < 2 || !this.resize?.enabled()) return undefined
    const weights = this.stackWeights(stacks)
    return {
      '--form-first-stack-share': String(
        weights[0] / (weights[0] + weights[1]),
      ),
    }
  }

  setStackDraft(block: GridElement<any>, value: number | null) {
    if (block.resizeKey === undefined) return
    const key = String(block.resizeKey)
    if (value === null) delete this.stackDrafts[key]
    else this.stackDrafts[key] = value
  }

  stackBasis(block: GridElement<any>): number {
    if (block.type !== 'section_with_sub_blocks') return 0
    if (!block.stack) return block.size / 12
    const stacks = this.gridContent.filter(
      (item) => item.type === 'section_with_sub_blocks' && item.stack,
    )
    return stacks.indexOf(block) % 2 === 0 ? 1 / 3 : 2 / 3
  }

  canResize(block: GridElement<any>): boolean {
    const stacked = this.gridContent.some(
      (item) => item.type === 'section_with_sub_blocks' && item.stack,
    )
    return Boolean(
      this.resize?.enabled() &&
        block.resizeKey !== undefined &&
        block.type !== 'element' &&
        !block.hasNoContent &&
        (block.type === 'section_with_sub_blocks' ||
          !stacked ||
          block.resizeGlobal),
    )
  }

  widthKey(block: GridElement<any>): string | number | undefined {
    if (block.resizeKey === undefined) return undefined
    if (block.type === 'section_with_sub_blocks' && block.stack) {
      const stacks = this.gridContent.filter(
        (item) => item.type === 'section_with_sub_blocks' && item.stack,
      )
      const firstInColumn = stacks[stacks.indexOf(block) % 2]
      return `column:${firstInColumn.resizeKey}`
    }
    return block.type === 'section_with_sub_blocks'
      ? `column:${block.resizeKey}`
      : block.resizeKey
  }

  isGlobal(block: GridElement<any>): boolean {
    return block.type === 'section' && Boolean(block.resizeGlobal)
  }

  resizeSpan(block: GridElement<any>): number {
    const key = this.widthKey(block)
    if (!this.canResize(block) || this.isGlobal(block) || key === undefined)
      return block.size
    return this.resize!.span(
      key,
      block.type === 'section_with_sub_blocks' ? 12 : block.size,
    )
  }

  private clearResizePreview(): number | null {
    const preview = resizePreviews.get(this)
    if (!preview) return null
    if (preview.frame !== null) cancelAnimationFrame(preview.frame)
    for (const { element, style } of preview.styles) {
      if (style === null) element.removeAttribute('style')
      else element.setAttribute('style', style)
    }
    if (preview.ariaValue === null)
      preview.handle.removeAttribute('aria-valuenow')
    else preview.handle.setAttribute('aria-valuenow', preview.ariaValue)
    resizePreviews.delete(this)
    return preview.span
  }

  private drawResizePreview(
    preview: ResizePreview,
    original: number,
    span: number,
  ) {
    const ratio = span / original
    const rows = preview.rows.map((row) =>
      row.map((item) => item.weight * (item.changed ? ratio : 1)),
    )
    const stacks = preview.stacks.map(
      (item) => item.weight * (item.changed ? ratio : 1),
    )
    const fitScale = Math.max(
      1,
      ...rows.map((row) => row.reduce((sum, weight) => sum + weight, 0) / 12),
      ...(stacks.length === 2 ? [stacks[0] + stacks[1]] : []),
    )
    preview.fitScale = fitScale
    const width = Math.min(this.maxWidth, this.baseWidth * fitScale)
    if (
      this.maxWidth &&
      fitScale > 1 &&
      !this.$isMobile &&
      Math.abs(width - this.baseWidth) > 0.5
    ) {
      preview.container.style.width = `${width}px`
      preview.container.style.maxWidth = 'none'
      preview.container.style.marginLeft = `${(this.baseWidth - width) / 2}px`
    } else {
      const originalStyle = preview.styles[0].style
      if (originalStyle === null) preview.container.removeAttribute('style')
      else preview.container.setAttribute('style', originalStyle)
    }
    rows.forEach((weights, index) => {
      const total = Math.max(
        12,
        weights.reduce((sum, weight) => sum + weight, 0),
      )
      preview.rows[index].forEach((item, itemIndex) => {
        item.element.style.flexBasis = `calc((100% - ${weights.length - 1} * var(--form-panel-gap)) * ${weights[itemIndex] / total})`
      })
    })
    if (stacks.length === 2)
      preview.grid.style.setProperty(
        '--form-first-stack-share',
        String(stacks[0] / (stacks[0] + stacks[1])),
      )
    preview.columns.forEach((element) =>
      element.style.setProperty('--form-column-scale', String(span / 12)),
    )
    preview.handle.setAttribute('aria-valuenow', String(span))
  }

  startResize(event: PointerEvent, block: GridElement<any>) {
    if (this.isGlobal(block)) {
      this.resize?.startGlobal(event)
      return
    }
    const key = this.widthKey(block)
    if (event.button !== 0 || this.drag || key === undefined) return
    const handle = event.currentTarget as HTMLElement
    const grid = handle.closest('.form-grid-layout') as HTMLElement | null
    if (!grid) return
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 0
    const span = this.resizeSpan(block)
    const column = handle.closest(
      '.form_grid_block__column',
    ) as HTMLElement | null
    const unit =
      block.type === 'section_with_sub_blocks'
        ? (column?.getBoundingClientRect().width ?? 0) / span
        : ((this.baseWidth || grid.clientWidth) + gap) / 12
    if (!unit) return
    event.preventDefault()
    const trackWidth = column?.getBoundingClientRect().width
    const available =
      block.type === 'section_with_sub_blocks' &&
      block.stack &&
      getComputedStyle(grid).display === 'grid'
        ? grid.clientWidth - gap
        : undefined
    const elements = Array.from(grid.children) as HTMLElement[]
    const stacks = this.gridContent.filter(
      (item): item is IGridSectionWithSubBlocks<any> =>
        item.type === 'section_with_sub_blocks' && Boolean(item.stack),
    )
    const stackWeights = stacks.length >= 2 ? this.stackWeights(stacks) : []
    const preview: ResizePreview = {
      frame: null,
      span: null,
      fitScale: this.fitScale,
      container: this.$el as HTMLElement,
      grid,
      styles: [this.$el as HTMLElement, grid, ...elements].map((element) => ({
        element,
        style: element.getAttribute('style'),
      })),
      rows: this.layoutRows.map((row) =>
        row.blocks.map((item) => ({
          element: elements[this.gridContent.indexOf(item)],
          weight: this.layoutWeight(item),
          changed: this.widthKey(item) === key,
        })),
      ),
      stacks: stackWeights.map((weight, index) => ({
        weight,
        changed: this.widthKey(stacks[index]) === key,
      })),
      columns:
        block.type === 'section_with_sub_blocks'
          ? this.gridContent.flatMap((item, index) =>
              this.widthKey(item) === key ? [elements[index]] : [],
            )
          : [],
      handle,
      ariaValue: handle.getAttribute('aria-valuenow'),
    }
    resizePreviews.set(this, preview)
    beginFormResize(this.$el)
    this.drag = {
      pointer: event.pointerId,
      x: event.clientX,
      span,
      unit,
      key,
      trackWidth,
      available,
    }
    handle.setPointerCapture(event.pointerId)
  }

  moveResize(event: PointerEvent, block: GridElement<any>) {
    if (this.isGlobal(block)) {
      this.resize?.moveGlobal(event)
      return
    }
    if (this.drag?.pointer !== event.pointerId) return
    const max = block.type === 'section_with_sub_blocks' ? 24 : 12
    const { span, unit, x, trackWidth, available } = this.drag
    let next = span + (event.clientX - x) / unit
    const preview = resizePreviews.get(this)
    if (!preview) return
    if (
      trackWidth &&
      available &&
      trackWidth < available &&
      this.baseWidth * preview.fitScale >= this.maxWidth - 1
    ) {
      const width = Math.max(
        1,
        Math.min(available - 1, trackWidth + event.clientX - x),
      )
      next =
        (span * (width / (available - width))) /
        (trackWidth / (available - trackWidth))
    }
    preview.span = Math.max(1, Math.min(max, Math.round(next * 10) / 10))
    if (preview.frame === null) {
      preview.frame = requestAnimationFrame(() => {
        preview.frame = null
        if (preview.span !== null)
          this.drawResizePreview(preview, span, preview.span)
      })
    }
  }

  endResize(event: PointerEvent, block: GridElement<any>) {
    if (this.isGlobal(block)) {
      this.resize?.finishGlobal(event)
      return
    }
    if (this.drag?.pointer !== event.pointerId) return
    const { key } = this.drag
    const span = this.clearResizePreview()
    this.drag = null
    if (span !== null) this.resize?.saveSpan(key, span)
    void this.$nextTick(() => endFormResize(this.$el))
  }

  cancelResize(event: PointerEvent, block: GridElement<any>) {
    if (this.isGlobal(block)) {
      this.resize?.cancelGlobal(event)
      return
    }
    if (this.drag?.pointer !== event.pointerId) return
    this.clearResizePreview()
    this.drag = null
    void this.$nextTick(() => endFormResize(this.$el))
  }

  resizeKey(delta: number, block: GridElement<any>) {
    if (this.isGlobal(block)) {
      this.resize?.adjustGlobal(delta * 40)
      return
    }
    const key = this.widthKey(block)
    if (key === undefined) return
    const max = block.type === 'section_with_sub_blocks' ? 24 : 12
    this.resize?.saveSpan(
      key,
      Math.max(1, Math.min(max, this.resizeSpan(block) + delta)),
    )
  }

  resetResize(block: GridElement<any>) {
    if (this.isGlobal(block)) {
      this.resize?.resetGlobal()
      return
    }
    const key = this.widthKey(block)
    if (key !== undefined) this.resize?.saveSpan(key, null)
  }
}

export default toNative(FormGrid)
</script>

<style lang="scss" scoped>
.form_container {
  padding: 0;
}
</style>
