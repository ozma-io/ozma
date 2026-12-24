<template>
  <UiInputGroup v-if="!isCellEdit || editorialCell">
    <UiInput
      :id="inputId"
      ref="control"
      :class="[
        'input-field',
        {
          readonly: disabled,
        },
      ]"
      :style="{ textAlign }"
      autocomplete="off"
      :type="type"
      :value="value"
      :readonly="disabled"
      @keydown="onTextKeydown"
      @input="updateInput"
      @focus="onFocus"
      @blur="$emit('blur', $event)"
    />
    <UiInputAppend v-if="qrcodeInput || textLink" class="append-button">
      <ButtonItem v-if="textLink" :button="textLinkButton" />
      <ButtonItem v-if="qrcodeInput" :button="qrCodeButton" />
    </UiInputAppend>
  </UiInputGroup>
  <div v-if="!editorialCell" class="textarea-container">
    <textarea-autosize
      v-if="isCellEdit"
      ref="controlTextarea"
      :value="value"
      :readonly="disabled"
      rows="1"
      class="input-textarea"
      :style="{ textAlign }"
      :min-height="40"
      @input="updateInput"
      @focus="onFocus"
      @blur="$emit('blur', $event)"
      @keydown.escape.prevent="$emit('blur', $event)"
      @keydown.enter.prevent.stop="onPressEnter"
      @keydown.tab.prevent.stop="onPressTab"
    />
    <ButtonItem v-if="isCellEdit && qrcodeInput" :button="qrCodeButton" />
  </div>
  <QRCodeScannerModal ref="scanner" raw @select="updateInput" />
</template>

<script lang="ts">
import { nextTick } from 'vue'
import { toNative, Vue, Component, Prop, Watch } from 'vue-facing-decorator'
import { Debounce } from 'vue-debounce-decorator'
import Textarea from '@/components/form/Textarea.vue'
import QRCodeScannerModal from '@/components/qrcode/QRCodeScannerModal.vue'
import ButtonItem from '@/components/buttons/ButtonItem.vue'
import { Button } from '@/components/buttons/buttons'
import { findLink } from '@/utils'
import type { TextLink } from '@/utils'
import { themeVariantAttribute } from '@/utils_colors'

@Component({
  emits: ['blur', 'enter-pressed', 'focus', 'input', 'tab-pressed'],
  components: {
    Textarea,
    QRCodeScannerModal,
    ButtonItem,
  },
})
export class Input extends Vue {
  @Prop() value!: unknown
  @Prop({ type: Boolean }) disabled!: boolean
  @Prop({ type: String, default: 'text' }) type!: string
  @Prop({ type: Boolean, default: false }) autofocus!: boolean
  @Prop({ type: Boolean, default: false }) qrcodeInput!: boolean
  // FIXME: remove this and style parent nodes instead.
  // Perhaps we need "autosize" prop instead?
  @Prop({ type: Boolean, default: false }) isCellEdit!: boolean
  @Prop({ type: Boolean, default: false }) editorialCell!: boolean
  @Prop({ type: String }) backgroundColor!: string
  @Prop({ type: String, default: 'left' }) textAlign!: string

  textLink: TextLink | null = null

  get qrCodeButton(): Button {
    return {
      type: 'callback',
      icon: 'qr_code_2',
      variant: themeVariantAttribute('outline-info'),
      callback: () =>
        (this.$refs.scanner as InstanceType<typeof QRCodeScannerModal>).scan(),
    }
  }

  get inputId(): string {
    return `${this.uid}-input`
  }

  onPressEnter(event: KeyboardEvent) {
    this.$emit('enter-pressed', event)
  }

  onPressTab(event: KeyboardEvent) {
    this.$emit('tab-pressed', event)
  }

  onTextKeydown(event: KeyboardEvent) {
    if (!this.editorialCell) {
      if (event.key === 'Enter') event.preventDefault()
      return
    }

    if (event.isComposing) return
    switch (event.key) {
      case 'Enter':
        event.preventDefault()
        event.stopPropagation()
        this.onPressEnter(event)
        break
      case 'Tab':
        event.preventDefault()
        event.stopPropagation()
        this.onPressTab(event)
        break
      case 'Escape':
        event.preventDefault()
        event.stopPropagation()
        this.$emit('blur', event)
        break
    }
  }

  @Debounce(1000)
  private debouncedRecalculateTextLink() {
    this.recalculateTextLink()
  }

  private recalculateTextLink() {
    this.textLink = this.isCellEdit ? null : findLink(String(this.value))
  }

  private get textLinkIcon(): string | null {
    if (this.textLink === null) return null

    const type = this.textLink.type
    /* eslint-disable */
    return type === 'url'
      ? 'link'
      : type === 'tel'
        ? 'call'
        : type === 'email'
          ? 'email'
          : 'error'
    /* eslint-enable */
  }

  get textLinkButton(): Button | null {
    if (this.textLink === null) return null

    return {
      type: 'link',
      icon: this.textLinkIcon!,
      link: {
        type: 'href',
        href: this.textLink.href,
        target: 'blank',
      },
      variant: themeVariantAttribute('outline-primary'),
    }
  }

  private mounted() {
    if (this.autofocus) {
      void nextTick().then(() => {
        if (this.isCellEdit) {
          const control = this.editorialCell
            ? this.$refs.control
            : this.$refs.controlTextarea
          const element = (control as InstanceType<typeof Vue> | undefined)
            ?.$el as HTMLInputElement | HTMLTextAreaElement | undefined
          element?.focus()
          if (element) this.setCursorPositionEnd(element)
        } else {
          ;(this.$refs.control as any)?.focus()
        }
      })
    }

    this.recalculateTextLink()
  }

  @Watch('value')
  private onValueUpdate(value: string) {
    this.debouncedRecalculateTextLink()
  }

  @Watch('autofocus')
  private onAutofocus(autofocus: boolean) {
    if (autofocus) {
      ;(this.$refs.control as HTMLInputElement | undefined)?.focus()
    }
  }

  onFocus(evt: Event) {
    this.$emit('focus', evt)
  }

  private setCursorPositionEnd(
    controlElement: HTMLInputElement | HTMLTextAreaElement,
  ) {
    let selectionStart = 0
    if (typeof this.value === 'string') {
      selectionStart = this.value.length
    }
    if (typeof this.value === 'number') {
      selectionStart = String(this.value).length
    }
    if (controlElement.selectionStart !== null) {
      controlElement.setSelectionRange(selectionStart, selectionStart)
    }
  }

  updateInput(value: string) {
    if (this.value !== value) {
      this.$emit('input', value)
    }
  }
}

export default toNative(Input)
</script>

<style lang="scss" scoped>
:deep(.ui-input) {
  border-radius: 0.5rem;
  background-color: transparent;
  padding: 0.5rem 0.75rem;
  color: var(--cell-foregroundColor);

  &.readonly {
    cursor: not-allowed;
  }
}

.textarea-container {
  display: flex;
  flex-direction: row;
}

.input-textarea {
  display: block;
  border: none;
  border-color: var(--cell-borderColor);
  background-color: var(--cell-backgroundColor);
  padding: 0.15rem 0.1rem; /* Loosely matches .table-td padding */
  width: 100%;
  max-height: 165px;
  overflow: auto !important;
  resize: none;
  color: var(--cell-foregroundColor);
  line-height: 1.2rem;
  text-align: inherit;
}

.input-textarea:focus {
  outline: none;
}

.append-button :deep(.ui-button) {
  border-radius: 0 0.5rem 0.5rem 0;
  padding: 0.4rem 0.3rem;
}
</style>
