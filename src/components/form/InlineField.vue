<i18n>
{
  "en": {
    "required": "Required",
    "missing": "Not filled in",
    "read_only": "Read only",
    "automatic": "auto",
    "pending": "Unsaved",
    "saving": "Saving…",
    "save_error": "Could not save",
    "empty": "Empty",
    "yes": "Yes",
    "no": "No",
    "clear": "Clear {label}",
    "apply": "Apply",
    "save": "Save",
    "cancel": "Cancel",
    "markdown_hint": "Markdown · double-click or press Enter to edit",
    "markdown_touch_hint": "Markdown · tap to edit",
    "markdown_double_tap_hint": "Markdown · double-tap to edit"
  },
  "ru": {
    "required": "Обязательно",
    "missing": "Не заполнено",
    "read_only": "Только чтение",
    "automatic": "авто",
    "pending": "Не сохранено",
    "saving": "Сохранение…",
    "save_error": "Не удалось сохранить",
    "empty": "Пусто",
    "yes": "Да",
    "no": "Нет",
    "clear": "Очистить «{label}»",
    "apply": "Применить",
    "save": "Сохранить",
    "cancel": "Отмена",
    "markdown_hint": "Markdown · двойной клик или Enter, чтобы изменить",
    "markdown_touch_hint": "Markdown · нажмите, чтобы изменить",
    "markdown_double_tap_hint": "Markdown · двойной тап, чтобы изменить"
  },
  "es": {
    "required": "Obligatorio",
    "missing": "Sin completar",
    "read_only": "Solo lectura",
    "automatic": "auto",
    "pending": "Sin guardar",
    "saving": "Guardando…",
    "save_error": "No se pudo guardar",
    "empty": "Vacío",
    "yes": "Sí",
    "no": "No",
    "clear": "Limpiar {label}",
    "apply": "Aplicar",
    "save": "Guardar",
    "cancel": "Cancelar",
    "markdown_hint": "Markdown · haz doble clic o pulsa Intro para editar",
    "markdown_touch_hint": "Markdown · toca para editar",
    "markdown_double_tap_hint": "Markdown · toca dos veces para editar"
  }
}
</i18n>

<template>
  <div
    class="inline-field"
    :class="{
      'inline-field--active': active,
      'inline-field--editable': editable,
      'inline-field--editing': editMode && editable,
      'inline-field--click-edit': (singleClick || doubleTap) && editable,
      'inline-field--invalid': error || validationError,
      'inline-field--missing': editable && required && empty,
      'inline-field--optional-empty': editable && empty && !required,
      'inline-field--long': showLongText,
      'inline-field--boolean': booleanField,
    }"
  >
    <div :id="captionId" class="inline-field-caption" @click="onCaptionClick">
      <span class="inline-field-caption-text" :title="label">{{ label }}</span>
      <span v-if="status" class="inline-field-indicator">
        <span
          :class="['inline-field-dot', 'inline-field-dot--' + status]"
          aria-hidden="true"
        />
        <span class="oz:sr-only!" aria-live="polite">{{ $t(status) }}</span>
      </span>
    </div>

    <div
      v-if="active && (!$isMobile || markdownHint)"
      class="inline-field-content"
    >
      <div
        class="inline-field-editor"
        :style="
          editorMinHeight ? { minHeight: `${editorMinHeight}px` } : undefined
        "
        role="group"
        :aria-labelledby="captionId"
        @keydown.capture="onEditorKeydown"
        @keyup.esc.stop="$emit('cancel')"
        @focusout="onEditorFocusout"
      >
        <slot :autofocus="true" :modal="false" :markdown-raw="markdownRaw" />
      </div>
      <div v-if="!commitOnBlur" class="inline-field-actions">
        <button
          type="button"
          :aria-label="$t('apply')"
          @click="$emit('accept')"
        >
          <AppIcon name="check" />
        </button>
        <button
          type="button"
          :aria-label="$t('cancel')"
          @click="$emit('cancel')"
        >
          <AppIcon name="close" />
        </button>
      </div>
    </div>

    <div
      v-else
      class="inline-field-content cell-local-variant"
      :class="[
        variantClass,
        { 'inline-field-content--editable': editable && !showSwitch },
      ]"
      :style="valueStyle"
      @dblclick="onContentDoubleClick"
      @keydown.f2="onContentF2"
    >
      <span
        v-if="!editable"
        class="inline-field-readonly"
        :title="$t('read_only')"
      >
        {{ $t('automatic') }}
      </span>

      <div v-if="showSwitch" class="inline-field-switch">
        <button
          type="button"
          role="switch"
          class="inline-field-switch-toggle"
          :aria-checked="booleanValue === true"
          :aria-labelledby="captionId"
          @click="$emit('update-boolean', booleanValue !== true)"
        >
          {{
            $t(booleanValue === null ? 'empty' : booleanValue ? 'yes' : 'no')
          }}
          <span class="inline-field-switch-track" aria-hidden="true" />
        </button>
        <button
          v-if="!required && booleanValue !== null"
          type="button"
          class="inline-field-switch-clear"
          :aria-label="$t('clear', { label })"
          :title="$t('clear', { label })"
          @click="$emit('update-boolean', null)"
        >
          <AppIcon name="close" />
        </button>
      </div>

      <OzmaLink
        v-else-if="link"
        class="inline-field-value inline-field-link"
        :link="link"
        :intercept-click="onLinkClick"
        @goto="$emit('goto', $event)"
      >
        <span class="inline-field-value-text" :title="valueTitle">
          {{ valueText }}
        </span>
        <span v-if="empty && !required" class="oz:sr-only!">{{
          valueLabel
        }}</span>
      </OzmaLink>

      <div
        v-else-if="markdownHint && !empty"
        ref="value"
        class="inline-field-value inline-field-markdown"
        :role="editable ? 'button' : undefined"
        :tabindex="editable ? 0 : undefined"
        :aria-label="editable ? valueLabel : undefined"
        :aria-keyshortcuts="editable ? 'Enter F2' : undefined"
        @click="editable && onValueClick($event)"
        @dblclick="editable && onValueDoubleClick($event)"
        @keydown.enter.self.prevent="editable && open()"
        @keydown.space.self.prevent="editable && open()"
      >
        <MarkdownEditor :key="text" :content="text" read-only />
      </div>

      <button
        v-else-if="editable"
        ref="value"
        type="button"
        class="inline-field-value"
        :class="{ 'inline-field-value--empty': empty }"
        :aria-label="valueLabel"
        aria-keyshortcuts="Enter F2"
        @click="onValueClick"
        @dblclick="onValueDoubleClick"
        @keydown.enter.prevent="open"
        @keydown.space.prevent="open"
      >
        <span class="inline-field-value-text" :title="valueTitle">
          {{ valueText }}
        </span>
      </button>

      <span
        v-else
        class="inline-field-value"
        :class="{ 'inline-field-value--empty': empty }"
      >
        <span class="inline-field-value-text" :title="valueTitle">
          {{ valueText }}
        </span>
      </span>
    </div>

    <div
      v-if="validationError && !$isMobile"
      class="inline-field-error"
      role="alert"
    >
      {{ validationError }}
    </div>

    <InlineFieldSheet
      v-if="active && $isMobile && !markdownHint"
      :label="label"
      :apply-label="$t('save').toString()"
      :cancel-label="$t('cancel').toString()"
      :error="validationError"
      @accept="$emit('accept')"
      @cancel="$emit('cancel')"
      @editor-keydown="onEditorKeydown"
    >
      <template #default="sheet">
        <slot :autofocus="sheet.autofocus" :modal="true" />
      </template>
    </InlineFieldSheet>
  </div>
</template>

<script lang="ts">
import { defineAsyncComponent } from 'vue'
import { toNative, Component, Prop, Vue, Watch } from 'vue-facing-decorator'
import type { Link } from '@/links'
import type { ColorVariantAttribute } from '@/utils_colors'
import {
  getColorVariantAttributeClassName,
  getColorVariantAttributeVariables,
} from '@/utils_colors'
import InlineFieldSheet from './InlineFieldSheet.vue'

const doubleTapDelay = 450

export interface IInlineField {
  text: string
  link: Link | null
  active: boolean
  editMode: boolean
  doubleTap: boolean
  singleClick: boolean
  editable: boolean
  pending: boolean
  saving: boolean
  error: boolean
  validationError: string | null
  longText: boolean
  markdownHint: boolean
  booleanField: boolean
  booleanValue: boolean | null
  commitOnBlur: boolean
}

@Component({
  emits: ['accept', 'cancel', 'goto', 'open', 'update-boolean'],
  components: {
    InlineFieldSheet,
    MarkdownEditor: defineAsyncComponent(
      () => import('@/components/editors/MarkdownEditor.vue'),
    ),
  },
})
export class InlineField extends Vue {
  @Prop({ type: String, required: true }) label!: string
  @Prop({ type: String, required: true }) text!: string
  @Prop({ type: Object }) link!: Link | null
  @Prop({ type: Object }) variant!: ColorVariantAttribute | undefined
  @Prop({ type: String }) backgroundColor!: string | null
  @Prop({ type: Boolean }) active!: boolean
  @Prop({ type: Boolean }) editMode!: boolean
  @Prop({ type: Boolean }) doubleTap!: boolean
  @Prop({ type: Boolean }) singleClick!: boolean
  @Prop({ type: Boolean }) editable!: boolean
  @Prop({ type: Boolean }) required!: boolean
  @Prop({ type: Boolean }) empty!: boolean
  @Prop({ type: Boolean }) pending!: boolean
  @Prop({ type: Boolean }) saving!: boolean
  @Prop({ type: Boolean }) error!: boolean
  @Prop({ type: String, default: null }) validationError!: string | null
  @Prop({ type: Boolean }) longText!: boolean
  @Prop({ type: Boolean }) markdownHint!: boolean
  @Prop({ type: Boolean }) booleanField!: boolean
  @Prop({ type: Boolean, default: null }) booleanValue!: boolean | null
  @Prop({ type: Boolean }) commitOnBlur!: boolean

  private restoreEditorFocus = true
  private linkClickTimer: number | null = null
  private previousTap: { area: 'caption' | 'value'; time: number } | null = null
  markdownRaw = false
  // Keeps the box at the rendered Markdown's height while the editor mounts.
  editorMinHeight = 0
  private markdownTapTimer: number | null = null

  get showSwitch(): boolean {
    return (
      this.booleanField &&
      this.editable &&
      (this.singleClick || (this.editMode && !this.$isMobile))
    )
  }

  get showLongText(): boolean {
    return (
      this.longText &&
      (!this.empty ||
        this.required ||
        this.active ||
        this.editMode ||
        this.markdownHint)
    )
  }

  get captionId(): string {
    return `${this.uid}-caption`
  }

  get variantClass(): string | null {
    return this.variant ? getColorVariantAttributeClassName(this.variant) : null
  }

  get valueStyle() {
    const variables = this.variant
      ? getColorVariantAttributeVariables(this.variant)
      : null
    return { ...variables, backgroundColor: this.backgroundColor ?? undefined }
  }

  get valueText(): string {
    if (this.empty) return this.required ? this.$t('missing').toString() : ''

    return this.text
  }

  get valueLabel(): string {
    return `${this.label}: ${this.valueText || this.$t('empty')}`
  }

  get valueTitle(): string | undefined {
    return !this.longText && !this.empty ? this.valueText : undefined
  }

  private get markdownHintKey(): string {
    if (!this.$isMobile) return 'markdown_hint'
    return this.doubleTap && !this.singleClick
      ? 'markdown_double_tap_hint'
      : 'markdown_touch_hint'
  }

  private isTouchClick(event: MouseEvent): boolean {
    return (
      this.$isMobile ||
      ('pointerType' in event && event.pointerType === 'touch')
    )
  }

  private handleTap(area: 'caption' | 'value') {
    const time = performance.now()
    const previous = this.previousTap
    if (previous?.area === area && time - previous.time <= doubleTapDelay) {
      this.open()
    } else {
      this.previousTap = { area, time }
    }
  }

  get status(): string | null {
    if (this.error) return 'save_error'
    if (this.saving) return 'saving'
    if (this.pending) return 'pending'
    if (this.editable && this.required && this.empty) return 'required'
    return null
  }

  onValueClick(event: MouseEvent) {
    if (
      event.target instanceof Element &&
      event.target.closest('.inline-field-markdown a')
    )
      return
    if (this.markdownHint) {
      document.addEventListener('pointerdown', this.onMarkdownOutside, true)
      if (this.markdownTapTimer !== null) {
        window.clearTimeout(this.markdownTapTimer)
        this.markdownTapTimer = null
        this.markdownRaw = true
        this.open()
      } else {
        this.markdownTapTimer = window.setTimeout(() => {
          this.markdownTapTimer = null
          this.markdownRaw = false
          this.open()
        }, 300)
      }
      return
    }
    if (this.singleClick) {
      this.open()
      return
    }
    if (this.doubleTap && event.detail > 0) {
      this.handleTap('value')
      return
    }

    if (
      this.$isMobile ||
      this.editMode ||
      (this.required && this.empty) ||
      event.detail === 0
    ) {
      this.open()
    }
  }

  onValueDoubleClick(event: MouseEvent) {
    if (
      event.target instanceof Element &&
      event.target.closest('.inline-field-markdown a')
    )
      return
    if (this.markdownHint) return
    if (!this.doubleTap || !this.isTouchClick(event)) this.open()
  }

  onCaptionClick(event: MouseEvent) {
    if (!this.editable || this.showSwitch) return
    if (this.singleClick) this.open()
    else if (this.doubleTap && this.isTouchClick(event))
      this.handleTap('caption')
    else if (this.$isMobile) this.open()
  }

  private cancelPendingLinkClick() {
    if (this.linkClickTimer !== null) {
      window.clearTimeout(this.linkClickTimer)
      this.linkClickTimer = null
    }
  }

  open() {
    this.previousTap = null
    this.cancelPendingLinkClick()
    this.$emit('open')
  }

  onLinkClick(event: MouseEvent, navigate: () => void) {
    const touch = this.isTouchClick(event)
    const doubleTapEditsLink = this.doubleTap || this.singleClick
    if (
      !this.editable ||
      (touch && !doubleTapEditsLink) ||
      event.detail === 0
    ) {
      navigate()
      return
    }

    if (doubleTapEditsLink && this.linkClickTimer !== null) {
      this.open()
      return
    }

    this.cancelPendingLinkClick()
    if (touch || event.detail === 1) {
      this.linkClickTimer = window.setTimeout(() => {
        this.linkClickTimer = null
        navigate()
      }, doubleTapDelay)
    }
  }

  onContentDoubleClick(event: MouseEvent) {
    if (
      this.editable &&
      !this.isTouchClick(event) &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      event.target instanceof Element &&
      event.target.closest('.inline-field-link')
    ) {
      event.preventDefault()
      this.open()
    }
  }

  onContentF2(event: KeyboardEvent) {
    if (this.editable && !this.showSwitch) {
      event.preventDefault()
      this.open()
    }
  }

  onEditorKeydown(event: KeyboardEvent) {
    if (event.isComposing) return

    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
    } else if (
      event.key === 'Enter' &&
      ((this.commitOnBlur && event.target instanceof HTMLInputElement) ||
        event.ctrlKey ||
        event.metaKey)
    ) {
      event.preventDefault()
      event.stopPropagation()
      this.$emit('accept')
    }
  }

  onEditorFocusout(event: FocusEvent) {
    if (
      !this.commitOnBlur ||
      (!this.markdownHint && !(event.target instanceof HTMLInputElement)) ||
      (event.relatedTarget instanceof Node &&
        this.$el.contains(event.relatedTarget))
    ) {
      return
    }

    this.restoreEditorFocus = false
    this.$emit('accept')
  }

  private onMarkdownOutside = (event: PointerEvent) => {
    if (!(event.target instanceof Node)) return
    const inside = this.active
      ? this.$el.querySelector('.inline-field-editor')?.contains(event.target)
      : this.$el.contains(event.target)
    if (inside) return
    if (this.markdownTapTimer !== null) {
      window.clearTimeout(this.markdownTapTimer)
      this.markdownTapTimer = null
    }
    document.removeEventListener('pointerdown', this.onMarkdownOutside, true)
    if (this.active) {
      this.restoreEditorFocus = false
      this.$emit('accept')
    }
  }

  @Watch('active')
  private onActiveChanged(active: boolean) {
    if (active) {
      this.restoreEditorFocus = true
      const view = this.$refs.value
      this.editorMinHeight =
        this.markdownHint && view instanceof HTMLElement ? view.offsetHeight : 0
      if (this.editorMinHeight) this.releaseEditorMinHeight()
      if (this.markdownHint)
        document.addEventListener('pointerdown', this.onMarkdownOutside, true)
      return
    }

    document.removeEventListener('pointerdown', this.onMarkdownOutside, true)

    if (
      !this.restoreEditorFocus ||
      (!this.$isMobile &&
        document.activeElement !== document.body &&
        !this.$el.contains(document.activeElement))
    ) {
      return
    }

    void this.$nextTick(() => {
      if (this.active) return

      const control =
        (this.$refs.value as HTMLElement | undefined) ??
        (this.$el as HTMLElement).querySelector<HTMLElement>(
          '.inline-field-link',
        )
      control?.focus({ preventScroll: true })
    })
  }

  // Drops the placeholder height once the editor has rendered.
  private releaseEditorMinHeight() {
    const check = () => {
      if (!this.active || !this.editorMinHeight) return
      if (this.$el.querySelector('.toastui-editor-defaultUI')) {
        this.editorMinHeight = 0
      } else {
        requestAnimationFrame(check)
      }
    }
    requestAnimationFrame(check)
  }

  private beforeUnmount() {
    document.removeEventListener('pointerdown', this.onMarkdownOutside, true)
    this.cancelPendingLinkClick()
    if (this.markdownTapTimer !== null)
      window.clearTimeout(this.markdownTapTimer)
  }
}
export default toNative(InlineField)
</script>

<style lang="scss" scoped>
@include variant-to-local('cell');

.inline-field {
  --inline-accent: var(--border-focus, var(--primary));
  --inline-muted: var(--text-muted, var(--default-foregroundDarkerColor));
  display: grid;

  position: relative;
  grid-template-columns: minmax(0, 1fr) fit-content(55%);
  align-items: center;
  gap: 0 16px;
  border-bottom: 1px solid var(--editorial-divider, var(--border-subtle));
  width: 100%;
  min-width: 0;
  min-height: 33px;

  @include mobile {
    gap: 0 16px;
    min-height: 44px;
  }
}

.inline-field--click-edit {
  touch-action: manipulation;
}

.inline-field--optional-empty:not(
    .inline-field--long,
    .inline-field--active,
    .inline-field--editing
  ) {
  grid-template-columns: minmax(0, 1fr) minmax(0, 55%);
}

.inline-field--active,
.inline-field--editing {
  grid-template-columns: fit-content(45%) minmax(0, 1fr);
  min-height: 36px;

  @include mobile {
    min-height: 44px;
  }
}

.inline-field--long {
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 6px;
  padding-block: 9px 10px;

  .inline-field-caption {
    padding: 0;
  }
}

.inline-field-caption {
  padding: 6px 0;
  min-width: 0;
  color: var(--inline-muted);
  font-size: 13px;
  line-height: 1.35;
}

.inline-field-caption-text,
.inline-field-value-text {
  min-width: 0;
  white-space: normal;
  overflow-wrap: anywhere;
}

.inline-field-indicator {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  margin-inline-start: 5px;
  line-height: 1;
}

.inline-field-dot {
  display: inline-block;
  border-radius: 50%;
  background-color: var(--editorial-pending, var(--warning));
  width: 7px;
  height: 7px;

  &--required {
    background-color: var(--editorial-required, var(--warning));
  }

  &--save_error {
    background-color: var(--danger, var(--FailColor));
  }
}

.inline-field-content {
  display: flex;
  position: relative;
  align-items: center;
  border-radius: 6px;
  min-width: 0;

  .inline-field--editing & {
    box-shadow: inset 0 1px var(--border-strong);
    background-color: var(--surface-inset);
  }

  .inline-field--active & {
    box-shadow: var(--focus-ring);
    border: 1px solid var(--inline-accent);
    background-color: var(--surface-card, var(--default-backgroundColor));
  }

  .inline-field--active.inline-field--invalid & {
    border-color: var(--danger, var(--FailColor));
  }

  @media (hover: hover) {
    .inline-field--editable:not(
        .inline-field--active,
        .inline-field--editing
      ):hover
      & {
      background-color: var(--surface-hover);
    }
  }
}

.inline-field--long .inline-field-content {
  position: static;
  align-items: start;
}

.inline-field-content--editable {
  gap: 6px;
  padding-inline: 8px;
  min-height: 30px;

  .inline-field--long & {
    padding-block: 4px;
  }

  @include mobile {
    min-height: 43px;
  }
}

.inline-field:not(.inline-field--editable, .inline-field--long)
  .inline-field-content {
  padding-inline-end: 8px;
}

.inline-field-value {
  display: flex;
  flex: 1 1 auto;
  justify-content: end;
  align-items: center;
  gap: 5px;
  padding: 6px 0;
  min-width: 0;
  color: var(--cell-foregroundColor, var(--text-primary));
  font-weight: 500;
  font-size: 14px;
  line-height: 1.35;
  text-align: end;

  .inline-field:not(.inline-field--editable) & {
    color: var(--text-muted);
  }

  .inline-field--editing & {
    padding-inline: 8px;
    min-height: 32px;
  }

  .inline-field--long & {
    justify-content: start;
    padding-block: 0;
    font-weight: 400;
    line-height: 1.5;
    text-align: start;
  }

  .inline-field--long.inline-field--editing & {
    padding-block: 6px;
  }

  @include mobile {
    padding-block: 10px;
    min-height: 43px;
  }
}

.inline-field--long .inline-field-value-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.inline-field-markdown {
  display: block;
  overflow-wrap: anywhere;

  ::v-deep .toastui-editor-contents {
    color: inherit;
    font: inherit;

    > :first-child {
      margin-top: 0;
    }

    > :last-child {
      margin-bottom: 0;
    }
  }
}

.inline-field-value--empty {
  color: var(--inline-muted);

  .inline-field--optional-empty & {
    align-self: stretch;
  }

  .inline-field--missing & {
    color: var(--editorial-required, var(--warning));
  }
}

.inline-field-link {
  color: var(--link, var(--primary));
  text-decoration: none;

  &:hover,
  &:focus-visible {
    text-decoration: underline;
    text-underline-offset: 2px;
  }
}

.inline-field-editor {
  flex: 1 1 auto;
  min-width: 0;

  ::v-deep .form-control {
    box-shadow: none !important;
    border: 0 !important;
    border-radius: 6px !important;
    background: transparent !important;
    padding: 6px 8px !important;
    min-height: 32px !important;
    font-weight: 500;
    font-size: 14px !important;
    line-height: 1.35;
  }
}

.inline-field button {
  border: 0;
  border-radius: 6px;
  background-color: transparent;
}

.inline-field button:focus-visible,
.inline-field-link:focus-visible {
  outline: 2px solid var(--inline-accent);
  outline-offset: -2px;
}

.inline-field-actions button,
.inline-field-switch button {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  color: var(--inline-muted);
}

.inline-field-actions button,
.inline-field-switch button {
  padding: 4px 8px;
  min-width: 24px;
  min-height: 32px;
}

.inline-field-actions .material-icons,
.inline-field-switch .material-icons {
  font-size: 13px;
}

.inline-field-readonly {
  flex: 0 0 auto;
  margin-inline-end: 6px;
  border-radius: 4px;
  background: var(--surface-inset);
  padding: 1px 4px;
  color: var(--editorial-readonly, var(--inline-muted));
  font-size: 11px;
  line-height: 1.25;
  white-space: nowrap;
}

.inline-field-actions {
  display: flex;
  align-items: center;
}

.inline-field-switch {
  display: flex;
  justify-content: end;
  align-items: center;
  gap: 6px;
  padding: 0 8px;
  width: 100%;
  min-height: 32px;
  font-size: 14px;
}

.inline-field-switch button.inline-field-switch-clear {
  order: -1;
  border-radius: 50%;
  padding: 0;
  min-width: 28px;
  min-height: 28px;

  &:hover,
  &:focus-visible {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  @include mobile {
    min-width: 44px;
    min-height: 44px;
  }
}

.inline-field-switch button.inline-field-switch-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text-primary);

  @include mobile {
    min-height: 44px;
  }
}

.inline-field-switch-track {
  position: relative;
  border-radius: 10px;
  background: var(--border-strong, var(--default-borderColor));
  width: 34px;
  height: 20px;

  [aria-checked='true'] > & {
    background: var(--accent-500, var(--primary));
  }

  &::before {
    position: absolute;
    top: 3px;
    left: 3px;
    border-radius: 50%;
    background: white;
    width: 14px;
    height: 14px;
    content: '';
  }

  [aria-checked='true'] > &::before {
    left: 17px;
  }
}

.inline-field-error {
  grid-column: 2;
  padding: 2px 0 4px;
  color: var(--danger, var(--FailColor));
  font-size: 13px;

  .inline-field--long & {
    grid-column: 1;
  }
}

.inline-field-markdown-hint {
  display: none;
}

.view-form--editorial-create {
  .inline-field:not(:where(.view-form--editorial-create .view-form *)) {
    gap: 4px 12px;
    border-bottom: 0;
    padding-block: 3px;

    &:not(.inline-field--long) {
      grid-template-columns: clamp(7rem, 35%, 12rem) minmax(0, 1fr);

      @container editorial-record (width < 480px) {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    &.inline-field--long {
      padding-block: 7px;
    }

    .inline-field-caption {
      padding-block: 0;
      color: var(--text-secondary);
    }

    .inline-field-content {
      border-radius: var(--radius-input);
      color: var(--text-primary);
    }

    .inline-field-content.cell-local-variant {
      background-color: transparent !important;
    }

    &.inline-field--editing .inline-field-content.cell-local-variant {
      align-items: center;
      gap: 4px;
      box-shadow: none;
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-inset) !important;
      padding: 0 8px;
      min-height: 34px;

      @media (hover: hover) {
        &:hover {
          border-color: var(--border-default);
        }
      }
    }

    .inline-field-value {
      justify-content: start;
      padding-inline: 2px;
      text-align: start;
    }

    &.inline-field--boolean .inline-field-value {
      justify-content: end;
      text-align: end;
    }

    &.inline-field--editable .inline-field-value {
      color: var(--text-primary);
    }

    &.inline-field--missing .inline-field-value--empty {
      color: var(--editorial-required, var(--warning));
    }

    &.inline-field--editable .inline-field-link {
      color: var(--link);
    }

    .inline-field-switch {
      padding-inline: 2px;
    }

    .inline-field-editor {
      ::v-deep .form-control {
        color: var(--text-primary);
      }

      ::v-deep .calendar-icon {
        border: 0;
        background-color: transparent !important;
        color: var(--text-muted);
      }
    }

    @container editorial-record (width < 480px) {
      .inline-field-error {
        grid-column: 1;
      }
    }
  }
}

.editorial-record-wide,
.editorial-record-compact {
  .inline-field {
    padding-inline: 8px;
  }

  .inline-field--active,
  .inline-field--editing {
    padding-block: 1px;
  }

  .inline-field--long {
    gap: 6px;
    padding-block: 9px 10px;
  }

  .inline-field-caption,
  .inline-field-value {
    padding-block: 0;
  }

  .inline-field--editing .inline-field-value {
    padding-block: 6px;
  }

  .inline-field-markdown-hint {
    display: block;
    grid-column: 1 / -1;
    color: var(--inline-muted);
    font-size: 12px;
    line-height: 1.35;
  }

  @include mobile {
    .inline-field:not(.inline-field--long, .inline-field--editing)
      .inline-field-value {
      min-height: 29px;
    }
  }
}

@container editorial-field (inline-size >= 360px) {
  html[data-editorial-studio] .inline-field:not(.inline-field--long) {
    grid-template-columns: clamp(7rem, 34%, 14rem) minmax(0, 1fr);

    .inline-field-error {
      grid-column: 2;
    }
  }
}

@container editorial-field (inline-size < 360px) {
  html[data-editorial-studio] .inline-field:not(.inline-field--long) {
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: 2px;
    padding-block: 6px;

    .inline-field-caption {
      padding-block: 0;
    }

    .inline-field-error {
      grid-column: 1;
    }
  }
}
</style>
