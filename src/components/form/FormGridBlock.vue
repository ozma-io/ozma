<i18n>
{
  "en": { "shared_section": "Shared section", "resize": "Drag to resize; double-click to reset", "resize_column": "Drag to resize the whole column; double-click to reset" },
  "ru": { "shared_section": "общий блок", "resize": "Потяните, чтобы изменить ширину; двойной щелчок сбрасывает её", "resize_column": "Потяните, чтобы изменить ширину всего столбца; двойной щелчок сбрасывает её" },
  "es": { "shared_section": "Sección compartida", "resize": "Arrastra para cambiar el ancho; doble clic para restablecer", "resize_column": "Arrastra para cambiar el ancho de toda la columna; doble clic para restablecer" }
}
</i18n>

<template>
  <UiCol
    :id="anchor"
    :tabindex="anchor || plainOutlineKey ? -1 : undefined"
    :role="plainOutlineTitle ? 'group' : undefined"
    :aria-label="plainOutlineTitle"
    :data-studio-form-section="plainOutlineKey"
    cols="12"
    :lg="blockContent.size"
    :class="[
      'form_grid_block__column',
      {
        'element-block': blockContent.type === 'element',
        'full-width-element': isFullWidth && blockContent.type === 'element',
        'form_grid_block__column--nested-view':
          blockContent.type === 'element' && blockContent.isUserView,
        'form_grid_block__column--empty': hasNoContent,
        'form-grid-stack':
          blockContent.type === 'section_with_sub_blocks' && blockContent.stack,
        'form-grid-sub-block-group':
          blockContent.type === 'section_with_sub_blocks',
        'form-grid-field-inset':
          blockContent.type === 'section' && blockContent.inset,
      },
    ]"
    :style="
      firstLevel
        ? {
            '--form-grid-span': resizeColumn
              ? blockContent.size || 12
              : resizeSpan || blockContent.size || 12,
            '--form-stack-basis': stackBasis,
            '--form-stack-scale': stackScale,
            '--form-column-scale': resizeColumn ? resizeSpan / 12 : 1,
            ...(layoutFraction === null
              ? {}
              : {
                  flexBasis: `calc((100% - ${layoutGaps} * var(--form-panel-gap)) * ${layoutFraction})`,
                }),
          }
        : undefined
    "
  >
    <div
      :class="[
        {
          first_level_grid_block: firstLevel,
          'has-sub-blocks':
            firstLevel && blockContent.type === 'section_with_sub_blocks',
          'has-no-content': hasNoContent,
          'only-nested-userview': singleUserViewSection,
          'form-grid-panel--nested-view': singleUserViewSection,
          'form-grid-panel--resizable': resizeEnabled,
        },
      ]"
    >
      <slot
        v-if="blockContent.type === 'element'"
        :element="blockContent.element"
      />
      <UiRow
        v-else-if="blockContent.type === 'section'"
        class="form-grid-fields"
      >
        <FormGridBlock
          v-for="(subBlock, subBlockI) in blockContent.content"
          :key="subBlockI"
          v-slot="slotProps"
          :block-content="subBlock"
          :parent-full-width="isFullWidth"
        >
          <slot :element="slotProps.element" />
        </FormGridBlock>
      </UiRow>
      <template v-else-if="blockContent.type === 'section_with_sub_blocks'">
        <template v-for="(subBlock, subBlockI) in blockContent.subBlocks">
          <component
            :is="subBlock.collapsible ? 'details' : 'div'"
            v-if="subBlock.hasCard"
            :key="subBlockI"
            class="form_sub_block"
            :data-studio-form-section="
              outlineKey !== undefined && subBlock.outlineTitle
                ? `${outlineKey}:${subBlockI}`
                : undefined
            "
            :tabindex="
              subBlock.outlineTitle && !subBlock.title ? -1 : undefined
            "
            :role="
              subBlock.outlineTitle && !subBlock.title ? 'group' : undefined
            "
            :aria-label="
              subBlock.outlineTitle && !subBlock.title
                ? subBlock.outlineTitle
                : undefined
            "
            :class="{
              'form_sub_block--titled': subBlock.title,
              'form_sub_block--resizable': canResizeSubBlock(subBlock),
              'form_sub_block--paired': subBlock.paired,
              'form-grid-panel--nested-view': containsSingleView(
                subBlock.content,
              ),
            }"
            :style="subBlockStyle(subBlock)"
          >
            <component
              :is="subBlock.collapsible ? 'summary' : 'div'"
              v-if="subBlock.title"
              class="form_sub_block__title"
              :tabindex="
                subBlock.outlineTitle && !subBlock.collapsible ? -1 : undefined
              "
              :role="
                subBlock.outlineTitle && !subBlock.collapsible
                  ? 'heading'
                  : undefined
              "
              :aria-level="
                subBlock.outlineTitle && !subBlock.collapsible ? 2 : undefined
              "
              :style="sectionTitleStyle(subBlock.color)"
            >
              <span class="form-sub-block-caption">
                <span
                  class="form-sub-block-caption-text"
                  :title="subBlock.title"
                >
                  {{ subBlock.title }}
                </span>
              </span>
              <span v-if="subBlock.shared" class="editorial-shared-label">
                {{ $t('shared_section') }}
              </span>
              <AppIcon v-if="subBlock.collapsible" name="expand_more" />
            </component>
            <UiRow
              class="form-grid-fields"
              :class="{ 'form-grid-fields--split': subBlock.splitColumns }"
            >
              <FormGridBlock
                v-for="(item, itemI) in subBlock.content"
                :key="itemI"
                v-slot="slotProps"
                :block-content="item"
                :parent-full-width="isFullWidth"
              >
                <slot :element="slotProps.element" />
              </FormGridBlock>
            </UiRow>
            <div v-if="subBlock.shortcuts?.length" class="form-grid-shortcuts">
              <button
                v-for="shortcut in subBlock.shortcuts"
                :key="shortcut.target"
                type="button"
                :aria-controls="shortcut.target"
                @click="jumpToSection(shortcut.target)"
              >
                {{ shortcut.title }}
                <AppIcon name="arrow_downward" />
              </button>
            </div>
            <div
              v-if="canResizeSubBlock(subBlock)"
              class="form-grid-resize"
              :class="{ 'form-grid-resize--card': !subBlockGlobal(subBlock) }"
              role="separator"
              tabindex="0"
              aria-orientation="vertical"
              :aria-label="$t('resize')"
              :title="$t('resize')"
              :aria-valuenow="
                subBlockGlobal(subBlock) ? undefined : subBlockSpan(subBlock)
              "
              :aria-valuemin="subBlockGlobal(subBlock) ? undefined : 1"
              :aria-valuemax="subBlockGlobal(subBlock) ? undefined : 24"
              @pointerdown.stop="startSubResize($event, subBlock)"
              @pointermove.stop="moveSubResize($event, subBlock)"
              @pointerup.stop="finishSubResize($event, subBlock)"
              @pointercancel.stop="cancelSubResize($event, subBlock)"
              @lostpointercapture="cancelSubResize($event, subBlock)"
              @dblclick.stop.prevent="resetSubResize(subBlock)"
              @keydown.left.stop.prevent="adjustSubResize(subBlock, -1)"
              @keydown.right.stop.prevent="adjustSubResize(subBlock, 1)"
              @keydown.delete.stop.prevent="resetSubResize(subBlock)"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M14 6 6 14M14 10l-4 4" />
              </svg>
            </div>
          </component>
          <!-- Elements without sub-block: rendered with standard background -->
          <div
            v-else
            :key="'inline-' + subBlockI"
            class="form_inline_block"
            :class="{
              'form-grid-panel--nested-view': containsSingleView(
                subBlock.content,
              ),
            }"
          >
            <UiRow class="form-grid-fields">
              <FormGridBlock
                v-for="(item, itemI) in subBlock.content"
                :key="itemI"
                v-slot="slotProps"
                :block-content="item"
                :parent-full-width="isFullWidth"
              >
                <slot :element="slotProps.element" />
              </FormGridBlock>
            </UiRow>
          </div>
        </template>
      </template>
      <div
        v-if="resizeEnabled"
        class="form-grid-resize"
        :class="{
          'form-grid-resize--card': !resizeGlobal || resizeColumn,
          'form-grid-resize--column': resizeColumn,
        }"
        role="separator"
        tabindex="0"
        aria-orientation="vertical"
        :aria-valuenow="resizeGlobal && !resizeColumn ? undefined : resizeSpan"
        :aria-valuemin="resizeGlobal && !resizeColumn ? undefined : 1"
        :aria-valuemax="
          resizeGlobal && !resizeColumn ? undefined : resizeColumn ? 24 : 12
        "
        :aria-label="$t(resizeColumn ? 'resize_column' : 'resize')"
        :title="$t(resizeColumn ? 'resize_column' : 'resize')"
        @pointerdown.stop="$emit('resize-start', $event)"
        @pointermove.stop="$emit('resize-move', $event)"
        @pointerup.stop="$emit('resize-end', $event)"
        @pointercancel.stop="$emit('resize-cancel', $event)"
        @lostpointercapture="$emit('resize-cancel', $event)"
        @dblclick.stop.prevent="$emit('resize-reset')"
        @keydown.left.stop.prevent="$emit('resize-key', -1)"
        @keydown.right.stop.prevent="$emit('resize-key', 1)"
        @keydown.delete.stop.prevent="$emit('resize-reset')"
      >
        <svg v-if="!resizeColumn" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M14 6 6 14M14 10l-4 4" />
        </svg>
      </div>
    </div>
  </UiCol>
</template>

<script lang="ts">
import { toNative, Vue, Component, Prop, Inject } from 'vue-facing-decorator'

import type { GridElement, IGridSubBlock } from '@/components/form/FormGrid.vue'
import { formResizeKey } from '@/components/views/form/form_resize'
import type { FormResize } from '@/components/views/form/form_resize'

const editorialSectionColors: Record<string, string> = {
  '99,120,200': 'blue',
  '20,184,166': 'teal',
  '168,85,247': 'violet',
  '234,179,8': 'amber',
  '217,119,87': 'clay',
  '16,185,129': 'green',
  '236,72,153': 'pink',
  '59,130,246': 'sky',
}

@Component({
  emits: [
    'resize-cancel',
    'resize-end',
    'resize-key',
    'resize-move',
    'resize-reset',
    'resize-start',
    'stack-scale-draft',
  ],
  name: 'FormGridBlock',
})
export class FormGridBlock extends Vue {
  @Prop({ type: Object }) blockContent!: GridElement<any>
  @Prop({ type: String }) outlineKey?: string
  @Prop({ type: Boolean, default: false }) firstLevel!: boolean
  @Prop({ type: Boolean, default: false }) hasNoContent!: boolean
  @Prop({ type: Boolean, default: false }) singleUserViewSection!: boolean
  @Prop({ type: Boolean, default: false }) resizeEnabled!: boolean
  @Prop({ type: Number, default: 0 }) resizeSpan!: number
  @Prop({ type: Boolean, default: false }) resizeGlobal!: boolean
  @Prop({ type: Boolean, default: false }) resizeColumn!: boolean
  @Prop({ type: Number, default: 0 }) stackBasis!: number
  @Prop({ type: Number, default: null }) layoutFraction!: number | null
  @Prop({ type: Number, default: 0 }) layoutGaps!: number
  @Inject({ from: formResizeKey, default: null }) resize!: FormResize | null
  private subDrag: {
    pointer: number
    x: number
    span: number
    unit: number
    key: string
  } | null = null
  private subDraft: number | null = null

  get stackScale(): number {
    if (
      this.blockContent.type !== 'section_with_sub_blocks' ||
      !this.stackBasis ||
      !this.resize?.enabled()
    )
      return 1
    return (
      Math.max(
        12,
        ...this.blockContent.subBlocks.map((block) => this.subBlockSpan(block)),
      ) / 12
    )
  }

  canResizeSubBlock(block: IGridSubBlock<unknown>): boolean {
    return Boolean(
      !block.paired &&
        this.firstLevel &&
        this.stackBasis &&
        this.resize?.enabled() &&
        block.resizeKey,
    )
  }

  subBlockSpan(block: IGridSubBlock<unknown>): number {
    if (this.subBlockGlobal(block)) return 12
    if (!block.resizeKey || !this.resize) return 12
    return this.subDrag?.key === block.resizeKey && this.subDraft !== null
      ? this.subDraft
      : this.resize.span(block.resizeKey, 12)
  }

  subBlockStyle(block: IGridSubBlock<unknown>): Record<string, string> {
    return {
      ...(!block.title && this.containsSingleView(block.content)
        ? this.sectionTitleStyle(block.color)
        : {}),
      ...(this.canResizeSubBlock(block) && !this.subBlockGlobal(block)
        ? {
            width: `${(this.subBlockSpan(block) / (this.stackScale * 12)) * 100}%`,
          }
        : {}),
    }
  }

  subBlockGlobal(block: IGridSubBlock<unknown>): boolean {
    return this.resizeGlobal && this.containsSingleView(block.content)
  }

  startSubResize(event: PointerEvent, block: IGridSubBlock<unknown>) {
    if (this.subBlockGlobal(block)) {
      this.resize?.startGlobal(event)
      return
    }
    if (event.button !== 0 || this.subDrag || !block.resizeKey) return
    const card = (event.currentTarget as HTMLElement).parentElement
    if (!card) return
    const span = this.subBlockSpan(block)
    const unit = card.getBoundingClientRect().width / span
    if (!unit) return
    event.preventDefault()
    this.subDrag = {
      pointer: event.pointerId,
      x: event.clientX,
      span,
      unit,
      key: block.resizeKey,
    }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }

  moveSubResize(event: PointerEvent, block: IGridSubBlock<unknown>) {
    if (this.subBlockGlobal(block)) {
      this.resize?.moveGlobal(event)
      return
    }
    if (this.subDrag?.pointer !== event.pointerId) return
    this.subDraft = Math.max(
      1,
      Math.min(
        24,
        Math.round(
          (this.subDrag.span +
            (event.clientX - this.subDrag.x) / this.subDrag.unit) *
            10,
        ) / 10,
      ),
    )
    this.$emit('stack-scale-draft', this.stackScale)
  }

  finishSubResize(event: PointerEvent, block: IGridSubBlock<unknown>) {
    if (this.subBlockGlobal(block)) {
      this.resize?.finishGlobal(event)
      return
    }
    if (this.subDrag?.pointer !== event.pointerId) return
    const { key } = this.subDrag
    const span = this.subDraft
    this.subDrag = null
    this.subDraft = null
    if (span !== null) this.resize?.saveSpan(key, span)
    this.$emit('stack-scale-draft', null)
  }

  cancelSubResize(event: PointerEvent, block: IGridSubBlock<unknown>) {
    if (this.subBlockGlobal(block)) {
      this.resize?.cancelGlobal(event)
      return
    }
    if (this.subDrag?.pointer !== event.pointerId) return
    this.subDrag = null
    this.subDraft = null
    this.$emit('stack-scale-draft', null)
  }

  adjustSubResize(block: IGridSubBlock<unknown>, delta: number) {
    if (this.subBlockGlobal(block)) {
      this.resize?.adjustGlobal(delta * 40)
      return
    }
    if (block.resizeKey)
      this.resize?.saveSpan(
        block.resizeKey,
        Math.max(1, Math.min(24, this.subBlockSpan(block) + delta)),
      )
  }

  resetSubResize(block: IGridSubBlock<unknown>) {
    if (this.subBlockGlobal(block)) {
      this.resize?.resetGlobal()
      return
    }
    if (block.resizeKey) this.resize?.saveSpan(block.resizeKey, null)
  }
  // The form itself always spans the whole width, so first-level blocks start from `true`.
  @Prop({ type: Boolean, default: true }) parentFullWidth!: boolean

  // True when this block spans the whole form width, i.e. every block on the
  // way down from the form root takes all 12 columns.
  get isFullWidth(): boolean {
    const span = this.resizeColumn
      ? this.blockContent.size
      : this.resizeSpan || this.blockContent.size
    return this.parentFullWidth && span === 12
  }

  get anchor(): string | undefined {
    return this.blockContent.type !== 'element'
      ? this.blockContent.anchor
      : undefined
  }

  get plainOutlineKey(): string | undefined {
    return this.plainOutlineTitle ? this.outlineKey : undefined
  }

  get plainOutlineTitle(): string | undefined {
    return this.blockContent.type === 'section' && this.outlineKey !== undefined
      ? this.blockContent.outlineTitle
      : undefined
  }

  jumpToSection(anchor: string): void {
    const target = this.$el.ownerDocument.getElementById(anchor)
    target?.scrollIntoView({ block: 'start' })
    target?.focus({ preventScroll: true })
  }

  containsSingleView(content: GridElement<unknown>[]): boolean {
    const [element] = content
    return (
      content.length === 1 &&
      element.type === 'element' &&
      element.isUserView === true
    )
  }

  sectionTitleStyle(color?: string): Record<string, string> {
    if (!color) return {}
    const channels = /^rgba\((\d+,\d+,\d+),0?\.(?:09|10?|11|12|13)\)$/i.exec(
      color.replace(/\s/g, ''),
    )?.[1]
    const tint = channels && editorialSectionColors[channels]
    return {
      '--form-section-color': tint
        ? `var(--editorial-section-${tint}, ${color})`
        : color,
      ...(tint === 'blue' && {
        '--shared-label-background': 'var(--editorial-chip-blue)',
        '--shared-label-color': 'var(--link)',
      }),
    }
  }
}

export default toNative(FormGridBlock)
</script>

<style lang="scss" scoped>
[data-studio-form-section],
[data-studio-form-section] > .form_sub_block__title {
  scroll-margin-block-start: 12px;

  &:focus-visible {
    outline: 2px solid var(--border-focus);
    outline-offset: -2px;
  }
}

html[data-editorial-studio]
  .element-block:has(
    > div > .form-field:not(.form-field--hidden, .form-field--actions)
  ) {
  container: editorial-field / inline-size;
}

.form-grid-panel--resizable {
  position: relative;
}

.form-grid-resize {
  position: absolute;
  right: 2px;
  bottom: 2px;
  opacity: 0.55;
  z-index: 40;
  cursor: ew-resize;
  border-radius: 3px;
  width: 18px;
  height: 18px;
  touch-action: none;
  color: var(--text-muted);

  svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-width: 1.4;
  }

  &:hover,
  &:focus-visible {
    opacity: 1;
    color: var(--border-focus, var(--primary));
  }
}

.form-grid-resize--column {
  top: 0;
  right: -12px;
  bottom: 0;
  opacity: 0.45;
  width: 16px;
  height: auto;

  &:hover,
  &:focus-visible {
    opacity: 0.9;
  }
}

@media (width < 992px) {
  .form_sub_block--resizable {
    width: 100% !important;
  }

  .form-grid-resize--card {
    display: none;
  }
}

.form_grid_block__column {
  padding-right: 0;
  padding-bottom: 0;
  padding-left: 0;

  &:not(:last-child) {
    margin-bottom: 0.625rem;
  }

  &.element-block.layout-col--lg-12 :deep(.layout-col--12) {
    padding: 0;

    .border-label {
      margin-right: 0;
      margin-left: 0.5rem;
    }
  }
}

.first_level_grid_block {
  border-radius: 0.75rem;
  background: var(--backgroundColor);
  padding: 1.25rem;
  height: 100%;

  @include mobile {
    padding: 1.25rem 0.75rem 0.75rem 0.75rem;
  }

  // Remove box shadow from nested .first_level_grid_block
  .first_level_grid_block {
    box-shadow: none;
  }

  &:not(.only-nested-userview) {
    :deep(.nested-userview) {
      margin-top: 0.5rem;
      margin-bottom: 0.25rem;
      border: 1px solid var(--default-borderColor);
      border-radius: 0.625rem;
      overflow: hidden;
    }
  }

  &.has-sub-blocks {
    box-shadow: none;
    border: none;
    border-radius: 0;
    background: transparent;
    padding: 0;
  }
}

.form_inline_block {
  margin-bottom: 0.75rem;
  border-radius: 0.75rem;
  background: var(--backgroundColor);
  padding: 1.25rem;

  @include mobile {
    padding: 1.25rem 0.75rem 0.75rem 0.75rem;
  }

  &:last-child {
    margin-bottom: 0;
  }
}

.form_sub_block {
  position: relative;
  --form-sub-block-padding: var(--form-card-padding, 1.5rem);

  margin-bottom: 0.75rem;
  border: 1px solid var(--default-borderColor);
  border-radius: 1.5rem;
  background: var(--backgroundColor) !important;
  padding: var(--form-sub-block-padding);

  @include mobile {
    --form-sub-block-padding: var(--form-card-padding, 1rem 0.75rem 0.75rem);
  }

  &:last-child {
    margin-bottom: 0;
  }
}

.form-sub-block-caption {
  min-width: 0;
}

.form-sub-block-caption-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.form_sub_block__title {
  --form-section-tint: color-mix(
    in srgb,
    var(--form-section-color, transparent) 32%,
    transparent
  );

  margin-bottom: 1.25rem;
  box-shadow: 0 0 0 0.25rem var(--form-section-tint, transparent);
  border-radius: 0.375rem;
  background-color: var(--form-section-tint, transparent);
  padding-bottom: 0;
  color: var(--default-foregroundDarkerColor);
  font-weight: 700;
  font-size: 0.75rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;

  @supports (color: rgb(from red r g b / 20%)) {
    --form-section-tint: rgb(
      from var(--form-section-color) r g b /
        min(alpha, var(--form-section-tint-strength, 0.16))
    );
  }
}

.has-no-content {
  display: none;
}

.only-nested-userview {
  padding: 0;
}

.layout-row {
  margin: 0;
}

/* A nested user view stretched across the whole form width keeps its header
   (title, search, buttons) pinned while its content scrolls away. */
.form_grid_block__column.full-width-element {
  :deep(.nested-userview) {
    /* `clip` instead of `hidden`: it still cuts the rounded corners, but
       doesn't become a scroll container, which would kill the sticky header.
       `hidden` stays as a fallback for browsers without `clip`. */
    overflow: hidden;
    overflow: clip;
  }

  :deep(.nested-userview > .header-panel) {
    position: sticky;
    top: 0;
    /* Above the table's own sticky cells and dropdowns (up to 31). */
    z-index: 32;
    background: var(--backgroundColor);
  }

  /* The table's column headers are sticky too, but they resolve against the
     nearest scroll container, so nothing between them and the page may be one.
     A table wider than the form has to keep its own horizontal scroll, which
     makes the wrapper a scroll container again; Table.vue then follows the
     page scroll by hand and moves the sticky `top` of the headers (a
     transform would cut their backdrop blur off from the rows). Views with
     `control_height` whose content overflows the box scroll inside it and
     are left alone. */
  :deep(.nested-userview:not(.fixed-height)) {
    .userview-wrapper,
    .userview-overlay,
    .table-wrapper:not(.horizontal-overflow) {
      overflow: visible;
    }

    .table-wrapper:not(.horizontal-overflow) th {
      top: calc(var(--nested-header-height, 0px) - 1px);
    }

    .table-wrapper.editorial-table:not(.horizontal-overflow) {
      > .button-container {
        top: var(--nested-header-height, 0px);
      }

      th {
        top: calc(
          var(--nested-header-height, 0px) + var(--nested-add-height, 0px) - 1px
        );
      }
    }

    .table-wrapper.editorial-table > .button-container {
      z-index: 21;
      background: var(--surface-card);
    }

    .table-wrapper.horizontal-overflow {
      --pinned-headers: 1;

      th {
        top: var(--pinned-header-offset, -1px);
      }

      &.editorial-table > .button-container {
        top: calc(
          var(--pinned-header-offset, -1px) - var(--nested-add-height, 0px)
        );
      }

      /* Follow the page scroll on the compositor: as the wrapper exits the
         scrollport (inset by the header panel), the headers move down by the
         same distance, starting when the table's top reaches the panel and
         stopping at the table's end. Table.vue sets the three lengths. */
      @supports (animation-timeline: view()) {
        view-timeline: --pinned-table block;
        view-timeline-inset: calc(var(--nested-header-height, 0px) - 1px) auto;

        th {
          animation: pinned-header linear both;
          animation-timeline: --pinned-table;
          /* `exit-crossing`, not `exit`: for a wrapper taller than the
             scrollport `exit` only starts once its bottom edge is in view. */
          animation-range: exit-crossing var(--pinned-header-start, 0px)
            exit-crossing var(--pinned-header-end, 0px);
        }

        &.editorial-table > .button-container {
          top: 0;
          animation: pinned-header linear both;
          animation-timeline: --pinned-table;
          animation-range: exit-crossing var(--pinned-header-start, 0px)
            exit-crossing var(--pinned-header-end, 0px);
        }
      }
    }
  }
}

@keyframes pinned-header {
  from {
    transform: translateY(0);
  }

  to {
    transform: translateY(var(--pinned-header-max, 0px));
  }
}
</style>
