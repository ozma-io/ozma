<template>
  <textarea-autosize
    v-if="isCellEdit"
    ref="controlTextarea"
    :value="value"
    :readonly="disabled"
    rows="1"
    :max-height="maxHeight"
    :class="[
      'textarea_field',
      {
        textarea_field__disabled: disabled,
        'textarea-field_cell-edit': isCellEdit,
        textarea_field__desktop: !$isMobile,
      },
    ]"
    @keydown.enter.prevent
    @keydown.escape.prevent="$emit('blur', $event)"
    @input="updateInput"
    @focus="$emit('focus', $event)"
    @blur="$emit('blur', $event)"
  />
  <div
    v-else
    :class="[
      'textarea-container',
      {
        required: required && isEmpty,
        'custom-height': height !== null,
      },
    ]"
  >
    <textarea-autosize
      v-if="inlineEditor && !height"
      :id="inputName"
      ref="control"
      class="textarea-field ui-input ui-input--sm"
      :value="value"
      :required="required"
      :disabled="disabled"
      :rows="1"
      :max-height="inlineMaxHeight"
      @focus="onFocus"
      @blur="$emit('blur')"
      @input="$emit('update:value', $event)"
    />
    <UiTextarea
      v-else
      :id="inputName"
      ref="control"
      class="textarea-field"
      size="sm"
      :style="style"
      :value="value"
      :required="required"
      :disabled="disabled"
      :rows="textareaRows"
      @focus="onFocus"
      @blur="$emit('blur')"
      @input="$emit('update:value', $event)"
    />
  </div>
</template>

<script lang="ts">
import { nextTick } from 'vue'
import { toNative, Vue, Component, Prop, Watch } from 'vue-facing-decorator'

import { valueIsNull } from '@/values'

@Component({ emits: ['blur', 'focus', 'update:value'] })
export class Textarea extends Vue {
  @Prop({ type: String }) value!: string
  @Prop({ type: Boolean }) required!: boolean
  @Prop({ type: Number }) height!: number
  @Prop({ type: Boolean }) disabled!: boolean
  @Prop({ type: Number, default: 5 }) rows!: number
  @Prop({ type: Boolean, default: false }) autofocus!: boolean
  // FIXME: remove this and style parent nodes instead.
  // Perhaps we need "autosize" prop instead?
  @Prop({ type: Boolean, default: false }) isCellEdit!: boolean
  @Prop({ type: Boolean, default: false }) inlineEditor!: boolean

  /* Used only for editing in tables, we need it to make content scrollable when it's can't fit to screen.
   * CSS-only solution doesn't work in Safari */
  maxHeight = 0
  inlineMaxHeight = 0

  private updateMaxHeight() {
    const viewportRect = document
      .querySelector('.userview-div')
      ?.getBoundingClientRect()
    this.maxHeight = viewportRect?.height ?? this.height
  }

  private mounted() {
    void nextTick().then(() => this.updateAutofocus())

    this.updateMaxHeight()
    const control = (this.$refs.control as InstanceType<typeof Vue> | undefined)
      ?.$el
    if (
      control instanceof HTMLTextAreaElement &&
      this.inlineEditor &&
      !this.height
    ) {
      const { lineHeight } = getComputedStyle(control)
      this.inlineMaxHeight = Math.ceil(parseFloat(lineHeight) * 10) || 240
    }

    /* eslint-disable @typescript-eslint/unbound-method */
    window.addEventListener('resize', this.updateMaxHeight)
    /* eslint-enable @typescript-eslint/unbound-method */
  }

  private beforeUnmount() {
    /* eslint-disable @typescript-eslint/unbound-method */
    window.removeEventListener('resize', this.updateMaxHeight)
    /* eslint-enable @typescript-eslint/unbound-method */
  }

  private updateAutofocus() {
    if (this.autofocus) {
      if (this.isCellEdit) {
        const controlTextareaElement = (
          this.$refs.controlTextarea as InstanceType<typeof Vue> | undefined
        )?.$el as HTMLInputElement | undefined
        if (!controlTextareaElement) return
        controlTextareaElement.focus({ preventScroll: this.inlineEditor })
        this.setCursorPositionEnd(controlTextareaElement)
      } else {
        const control = this.$refs.control as
          | InstanceType<typeof Vue>
          | undefined
        const element = control?.$el as HTMLTextAreaElement | undefined
        element?.focus({ preventScroll: this.inlineEditor })
      }
    }
  }

  @Watch('autofocus')
  private onAutofocus(focus: boolean) {
    this.updateAutofocus()
  }

  get isEmpty(): boolean {
    return valueIsNull(this.value)
  }

  get inputName(): string {
    return `${this.uid}-input`
  }

  updateInput(value: string) {
    this.$emit('update:value', value)
  }

  get textareaRows(): number | null {
    if (this.height) return null

    return this.inlineEditor ? 1 : this.rows
  }

  get style() {
    if (!this.height) return null

    return {
      height: `${this.height}px`,
    }
  }

  onFocus(evt: HTMLInputElement) {
    this.setCursorPositionEnd(evt)
    this.$emit('focus', evt)
  }

  private setCursorPositionEnd(controlElement: HTMLInputElement) {
    if (controlElement) {
      controlElement.selectionStart = this.value ? this.value.length : 0
    }
  }
}

export default toNative(Textarea)
</script>

<style lang="scss" scoped>
.textarea_field {
  flex: 2;
  order: 2;
  z-index: 2;
  border-color: var(--cell-borderColor);
  background-color: var(--cell-backgroundColor);
  color: var(--cell-foregroundColor);
}

.textarea-container {
  &.custom-height > textarea.ui-input {
    max-height: 100%;
  }

  .textarea-field {
    border-color: var(--cell-borderColor);
    border-radius: 0.5rem;
    background-color: var(--cell-backgroundColor);
    color: var(--cell-foregroundColor);
  }
}

.textarea_field::placeholder {
  color: var(--MainTextColorLight);
}

.textarea_field:hover {
  overflow-y: auto;
}

.textarea_field:focus {
  outline: none;
  width: 100%;
}

.textarea-field:focus {
  border-color: #80bdff !important;
}

.textarea_field__desktop:focus {
  z-index: 10;
  outline: none;
  overflow: auto;
}

.textarea-field_cell-edit {
  border: none;
  text-align: inherit;

  &:focus {
    border: none;
  }

  &:hover {
    border: none;
  }
}

.textarea_field__disabled {
  cursor: not-allowed;
}
</style>
