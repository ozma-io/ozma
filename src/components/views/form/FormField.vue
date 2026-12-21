<template>
  <span
    class="form-field"
    :data-realtime-change="value.realtimeChange"
    :class="{
      'form-field--hidden': !visible,
      'form-field--actions': attributes['control'] === 'buttons',
    }"
  >
    <FormValueControl
      v-if="visible"
      :caption="element.caption"
      :force-caption="element.forceCaption"
      :column-info-name="element.columnInfo.name"
      :value="value"
      :attributes="attributes"
      :attribute-mappings="uv.columnAttributeMappings[element.index]"
      :type="element.columnInfo.valueType"
      :locked="locked || softDisabled"
      :home-schema="uv.homeSchema"
      :scope="scope"
      :level="level"
      :autofocus="element.autofocus && !inlinePresentation"
      :inline-presentation="inlinePresentation"
      :inline-active="inlinePresentation && inlineForm.isActive(fieldKey)"
      :inline-edit-mode="inlinePresentation && inlineForm.editing()"
      :inline-double-tap="inlinePresentation && inlineForm.doubleTap()"
      :inline-single-click="inlinePresentation && inlineForm.singleClick()"
      :inline-pending="Boolean(pendingValue)"
      :inline-saving="Boolean(pendingValue) && Boolean(staging.currentSubmit)"
      :inline-error="
        pendingValue !== undefined && pendingValue.value === undefined
      "
      @goto="$emit('goto', $event)"
      @update="$emit('update', $event)"
      @inline-open="inlineForm.open(fieldKey, $event)"
      @inline-close="inlineForm.close(fieldKey)"
      @inline-cancel="inlineForm.close(fieldKey)"
    />
  </span>
</template>

<script lang="ts">
import { toNative, Component, Inject, Vue, Prop } from 'vue-facing-decorator'

import type {
  IElementField,
  IFormCombinedUserView,
  IFormExtendedRowCommon,
} from '../Form.vue'
import type { ICombinedValue, RowRef } from '@/user_views/combined'
import FormValueControl from '@/components/FormValueControl'
import type { IStagingState } from '@/state/staging_changes'
import type { IInlineForm } from './inline_form'
import { inlineFormKey } from './inline_form'
import { currentFormMode, formModeAttributes } from './form_modes'

@Component({ emits: ['goto', 'update'], components: { FormValueControl } })
export class FormField extends Vue {
  @Prop({ type: Object, required: true }) uv!: IFormCombinedUserView
  @Prop({ type: Object, required: true }) row!: IFormExtendedRowCommon
  @Prop({ type: Object, required: true }) rowRef!: RowRef
  @Prop({ type: String, required: true }) fieldKey!: string
  @Prop({ type: Object, required: true }) element!: IElementField
  @Prop({ type: String, required: true }) scope!: string
  @Prop({ type: Number, required: true }) level!: number
  @Prop({ type: Boolean, default: false }) locked!: boolean
  @Prop({ type: Object, required: true }) value!: ICombinedValue
  @Inject({ from: inlineFormKey }) inlineForm!: IInlineForm

  get inlinePresentation(): boolean {
    return this.inlineForm.enabled()
  }

  get staging(): IStagingState {
    return this.$store.state.staging
  }

  beforeUnmount() {
    this.inlineForm.close(this.fieldKey)
  }

  get pendingValue() {
    if (!this.inlinePresentation || !this.value.info) return undefined
    const { fieldRef, id } = this.value.info
    const changes = this.staging.current.changesForEntity(fieldRef.entity)
    if (id !== undefined) return changes.updated[id]?.[fieldRef.name]
    if (this.rowRef.type === 'added') {
      return changes.added[this.rowRef.id]?.values[fieldRef.name]
    }
    return undefined
  }

  get visible() {
    return Boolean(this.attributes['visible'] ?? true)
  }

  get softDisabled() {
    return Boolean(this.attributes['soft_disabled'])
  }

  get attributes() {
    const mode = currentFormMode(this.uv)
    const columnAttrs = this.uv.columnAttributes[this.element.index]
    return {
      ...formModeAttributes(this.uv.attributes, mode),
      ...this.row.attributes,
      ...formModeAttributes(columnAttrs, mode),
      ...this.value.attributes,
    }
  }
}

export default toNative(FormField)
</script>
