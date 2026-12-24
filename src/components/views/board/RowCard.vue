<template>
  <!-- <a> tags have special behaviour on Safari which breaks animation, hence no-href. -->
  <!-- Ternary in `:link` for fix Firefox issue, see: https://github.com/SortableJS/Sortable/issues/1184 -->
  <OzmaLink
    class="card-link"
    no-href
    :link="card.link"
    :disabled="dragged"
    @goto="$emit('goto', $event)"
  >
    <UiRow
      v-for="(row, rowIndex) in card.rows"
      :key="rowIndex"
      class="card-row layout-row--flush"
    >
      <UiCol
        v-for="(col, colIndex) in row"
        :key="colIndex"
        :cols="col.size"
        :class="['card-col', col.type !== 'image' && col.cellVariantClass]"
        :style="col.type !== 'image' ? col.cellVariantStyles : undefined"
      >
        <div
          v-if="col.type === 'image'"
          class="card-avatar"
          :style="{ backgroundImage: `url('${col.url}')` }"
        />
        <span v-else class="card-text">
          <!-- TODO: Remove `getIconType` method call from template -->
          <AppIcon
            v-if="
              col.icon && col.textHtml && getIconType(col.icon) === 'material'
            "
            class="card-icon md-18"
            :name="col.icon"
          />
          <span v-else-if="col.icon && col.textHtml" class="card-icon">
            {{ col.icon }}
          </span>
          <!-- eslint-disable vue/no-v-html -->
          <span
            class="card-text-text"
            @click="handleClick($event, col.hasLinks)"
            v-html="col.textHtml"
          />
          <!-- eslint-enable vue/no-v-html -->
        </span>
      </UiCol>
    </UiRow>
  </OzmaLink>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'

import { Link } from '@/links'
import { RowRef } from '@/user_views/combined'
import { getIconType } from '@/utils'
import {
  ColorVariantFullClassName,
  ColorVariantCssVariables,
} from '@/utils_colors'

export interface ICardColumnBase {
  size: number
}

export interface ITextCardColumn extends ICardColumnBase {
  type: 'text'
  icon: string | null
  textHtml: string
  hasLinks: boolean
  cellVariantClass: ColorVariantFullClassName | null
  cellVariantStyles: ColorVariantCssVariables | null
}

export interface IImageCardColumn extends ICardColumnBase {
  type: 'image'
  url: string
}

export type CardColumn = ITextCardColumn | IImageCardColumn

export type CardRow = CardColumn[]

export interface IRowCard {
  group: unknown
  order: number | null
  ref: RowRef
  link: Link | null
  rows: CardRow[]
}

@Component({ emits: ['goto'] })
export class RowCard extends Vue {
  @Prop({ type: Object, required: true }) card!: IRowCard
  @Prop({ type: Boolean, default: false }) dragged!: boolean

  getIconType(icon: string) {
    return getIconType(icon)
  }

  // We need to prevent clicks if row has links, otherwise click on link opens a card also.
  handleClick(event: MouseEvent, stopPropagation: boolean) {
    if (stopPropagation) {
      event.stopPropagation()
    }
  }
}

export default toNative(RowCard)
</script>

<style lang="scss" scoped>
.card-link {
  display: block;
  cursor: pointer;
  padding: 0.75rem;
  user-select: none;
}

.card-row:not(:last-child) {
  margin-bottom: 0.5rem;
}

.card-col {
  border-radius: 0.5rem;
  background-color: var(--backgroundDarker1Color);
  padding: 0 0.25rem 0 0.25rem;
}

.card-text {
  display: flex;
  flex-direction: row;
  align-items: center;
  overflow: hidden;
  color: var(--foregroundColor, --kanbanCard-foregroundColor);
  text-overflow: ellipsis;
}

.card-icon {
  margin-right: 0.25rem;
  font-size: 1.3rem;
}

.card-text-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
