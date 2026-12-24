<i18n>
    {
        "en": {
            "delete": "Delete",
            "select": "Select"
        },
        "ru": {
            "delete": "Удалить",
            "select": "Выбрать"
        },
        "es": {
            "delete": "Eliminar",
            "select": "Seleccionar"
        }
    }
</i18n>

<template>
  <UiContainer :style="style" fluid class="oz:p-0!">
    <UiRow class="layout-row--flush">
      <UiCol size="12">
        <form class="form-entry">
          <FormGrid v-slot="{ element }" :grid-content="shownBlocks">
            <!-- We pass `value` here and not calculate it in `FormField`; otherwise,
                 weirdly, it gets recomputed when any value in a row changes.
            -->
            <FormField
              v-if="element.type === 'field'"
              :element="element"
              :row="row"
              :row-ref="rowRef"
              :field-key="`${entryKey}:${element.index}`"
              :value="row.values[element.index]"
              :uv="uv"
              :scope="scope"
              :level="level"
              :locked="locked"
              @goto="$emit('goto', $event)"
              @update="$emit('update', element.index, $event)"
            />
            <UiRow v-else-if="element.type === 'buttons'">
              <UiCol>
                <OzmaLink
                  v-for="(subBlock, subBlockI) in element.actions"
                  :key="subBlockI"
                  :link="subBlock.link"
                  @goto="$emit('goto', $event)"
                >
                  <UiButton :key="subBlockI" block :variant="subBlock.variant">
                    {{ subBlock.name }}
                  </UiButton>
                </OzmaLink>
              </UiCol>
            </UiRow>
          </FormGrid>
          <!-- FIXME FIXME FIXME look at permissions! -->
          <div
            v-if="showDelete && 'mainId' in row && row.mainId !== undefined"
            class="delete-block"
          >
            <UiButton variant="outline-danger" @click="$emit('delete')">
              {{ $t('delete') }}
            </UiButton>
          </div>

          <div
            v-if="selectionMode && row.extra.selectionEntry !== undefined"
            class="delete-block"
          >
            <UiButton
              variant="secondary"
              @click="$emit('select', row.extra.selectionEntry)"
            >
              {{ $t('select') }}
            </UiButton>
          </div>
        </form>
      </UiCol>
    </UiRow>
  </UiContainer>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'
import FormGrid from '@/components/form/FormGrid.vue'
import FormField from './FormField.vue'
import { currentFormMode, formModeAttributes } from './form_modes'
import { visibleBlocks } from './visible_blocks'
import type { RowRef } from '@/user_views/combined'
import type {
  IFormCombinedUserView,
  FormElement,
  FormGridElement,
  IFormExtendedRowCommon,
} from '@/components/views/Form.vue'

const isNumberWithSuffix = (str: string, suffix: string): boolean =>
  str.slice(-suffix.length) === suffix &&
  !Number.isNaN(Number(str.slice(0, suffix.length)))

@Component({
  components: { FormGrid, FormField },
  emits: ['update', 'delete', 'goto', 'select'],
})
export class FormEntry extends Vue {
  @Prop({ type: Object, required: true }) uv!: IFormCombinedUserView
  @Prop({ type: Array, required: true }) blocks!: FormGridElement[]
  @Prop({ type: Object, required: true }) row!: IFormExtendedRowCommon
  @Prop({ type: Object, required: true }) rowRef!: RowRef
  @Prop({ type: String, required: true }) entryKey!: string
  @Prop({ type: Boolean, default: false }) locked!: boolean
  @Prop({ type: Boolean, default: false }) selectionMode!: boolean
  @Prop({ type: String, required: true }) scope!: string
  @Prop({ type: Number, required: true }) level!: number
  @Prop({ type: Boolean, default: true }) isTopLevel!: boolean
  @Prop({ type: Boolean, default: true }) showDelete!: boolean

  // `visible` may depend on the row, so cards and blocks left without a visible field
  // are dropped per row; FormField applies the same attribute merge.
  get shownBlocks(): FormGridElement[] {
    const mode = currentFormMode(this.uv)
    const viewAttrs = formModeAttributes(this.uv.attributes, mode)
    return visibleBlocks<FormElement>(this.blocks, (element) => {
      if (element.type !== 'field') return true
      const attrs = {
        ...viewAttrs,
        ...this.row.attributes,
        ...formModeAttributes(this.uv.columnAttributes[element.index], mode),
        ...this.row.values[element.index]?.attributes,
      }
      return Boolean(attrs['visible'] ?? true)
    })
  }

  get maxWidth(): string {
    if (!this.isTopLevel) return '100%'

    const defaultMaxWidth = '1140px'
    const maxWidth = this.uv.attributes['max_width']
    if (typeof maxWidth === 'number') return `${maxWidth}px`
    if (typeof maxWidth !== 'string') return defaultMaxWidth
    if (!Number.isNaN(Number(maxWidth))) return `${maxWidth}px`
    if (isNumberWithSuffix(maxWidth, 'px') || isNumberWithSuffix(maxWidth, '%'))
      return maxWidth
    return defaultMaxWidth
  }

  get style() {
    return {
      maxWidth: this.maxWidth,
    }
  }
}

export default toNative(FormEntry)
</script>

<style scoped>
.form-entry {
  border-top: 0;
  border-bottom: 0;
}

.delete-block {
  display: inline-block;
  width: max-content;
}

@media screen and (aspect-ratio <= 13/9) {
  @media screen and (device-width <= 480px) {
    .delete-block {
      position: sticky;
      left: 0;
      margin-top: 10px;
    }
  }
}

@media screen and (orientation: portrait) {
  @media screen and (device-width <= 480px) {
    .form-entry {
      width: 100%;
    }
  }
}

@media print {
  .delete-block_delete-button {
    display: none !important;
  }
}
</style>
