<i18n>
  {
    "en": {
      "clear": "Clear",
      "enter_value": "Enter value",
      "search_placeholder": "Search",
      "no_results": "Empty",
      "no_results_for_filter": "No entries for this filter",
      "trigram_tooltip": "Enter at least 3 characters to load more options",
      "values_error": "Error in select field",
      "not_all_values_found_in_options" : "Not all values found in options",
      "loading_error": "Error during loading more data: {msg}"
    },
    "ru": {
      "clear": "Очистить",
      "enter_value": "Введите значение",
      "search_placeholder": "Поиск",
      "no_results": "Пусто",
      "no_results_for_filter": "Нет записей по этому фильтру",
      "trigram_tooltip": "Введите как минимум 3 символа, чтобы загрузить ещё опции",
      "values_error": "Ошибка в поле выбора",
      "not_all_values_found_in_options" : "Не все значения найдены в опциях",
      "loading_error": "Ошибка при загрузке новых данных: {msg}"
    },
    "es": {
      "clear": "Eliminar",
      "enter_value": "Introduzca un valor",
      "search_placeholder": "La búsqueda",
      "no_results": "Vacio",
      "no_results_for_filter": "No hay entradas para este filtro",
      "trigram_tooltip": "Ingrese al menos 3 caracteres para cargar más opciones",
      "values_error": "El error en el campo de selección",
      "not_all_values_found_in_options" : "No todos los valores están encontrados en opciones",
      "loading_error": "El error al cargar más datos: {msg}"
    }
  }
</i18n>

<template>
  <div
    :class="[
      'popup-container',
      {
        'is-open': showPopup,
      },
    ]"
  >
    <InputPopup
      ref="popup"
      :label="label"
      :popper-options="{
        placement: 'bottom-start',
        positionFixed: true,
        modifiers: {
          preventOverflow: { enabled: true, boundariesElement: 'viewport' },
        },
      }"
      :show="showPopup"
      :popup-min-width="compactChoices ? 'min(14rem, 90vw)' : undefined"
      :popup-max-width="compactChoices ? 'min(19rem, 90vw)' : undefined"
      :popup-height="compactChoices ? 'auto' : undefined"
      :resizable="!compactChoices"
      @update:show="setShowPopup"
    >
      <template #default="{ mode, isOpen }">
        <div
          ref="selectContainer"
          :class="[
            'select-container',
            {
              'compact-mode': compactMode,
            },
          ]"
          tabindex="0"
          @keydown.space.prevent="openPopup"
        >
          <div class="values-container">
            <!-- eslint-disable vue/no-v-html -->
            <span
              v-if="valuesLength === 0"
              :style="listValueStyle"
              class="empty-message-text"
              v-html="'&nbsp;'"
            />
            <!-- eslint-enable vue/no-v-html -->

            <div v-else class="selected-values" :style="containerContentStyle">
              <span
                v-for="(option, index) in selectedOptions"
                :key="index"
                :class="[
                  getSelectedOptionVariantClassName(option),
                  {
                    'option-neutral': isNeutralVariant(
                      option.colorVariant ?? optionColorVariantAttribute,
                    ),
                  },
                  'option-local-variant',
                  single ? 'single-value' : 'one-of-many-value',
                ]"
                :style="{
                  ...listValueStyle,
                  ...getSelectedOptionVariantVariables(option),
                }"
              >
                <slot name="option" :option="option">
                  <!-- eslint-disable vue/no-v-html -->
                  <span v-html="option.labelHtml" />
                  <!-- eslint-enable vue/no-v-html -->
                </slot>
                <button
                  v-if="showUnselectOption && !compactMode"
                  type="button"
                  class="material-button remove-value oz:rounded-[50%]!"
                  @click.stop="unselectOption(index)"
                >
                  <AppIcon class="md-14" name="close" />
                </button>
              </span>
            </div>
          </div>

          <UiInputAppend>
            <button
              v-if="showClearOptions"
              type="button"
              class="clear-all-button"
              :title="$t('clear')"
              :aria-label="$t('clear')"
              @mousedown.stop.prevent
              @click="onClearAllClick"
            >
              <AppIcon name="close" />
            </button>
            <UiInputText
              v-if="!(mode === 'modal' && isOpen)"
              :class="[
                'with-material-icon select-icon',
                { 'is-mobile': $isMobile },
              ]"
            >
              <AppIcon :name="showPopup ? 'expand_less' : 'expand_more'" />
            </UiInputText>
          </UiInputAppend>
        </div>
      </template>

      <template #inner>
        <div
          class="select-container__options_container"
          :class="{ 'compact-choices': compactChoices }"
        >
          <UiInputGroup
            v-if="!disabled && showFilter"
            size="sm"
            class="filter-group"
          >
            <AppIcon
              name="search"
              class="filter-search-icon"
              aria-hidden="true"
            />
            <UiInput
              ref="filterInput"
              v-model="filterValue"
              size="sm"
              type="text"
              class="filter-input"
              :aria-label="$t('search_placeholder')"
              :placeholder="$t('search_placeholder')"
              @keydown.backspace="onBackspace"
              @keydown.up="offsetHoveredOption(-1)"
              @keydown.down="offsetHoveredOption(1)"
              @keydown.enter.prevent.stop="filterInputFinished"
              @keydown.esc.prevent.stop="onFilterEscape"
              @focus="onFilterInputFocus"
              @mousedown.stop
              @click.stop
            />
            <slot name="qrcode-button" />
          </UiInputGroup>

          <div class="all-options-wrapper">
            <div
              v-if="single && !required && value !== null"
              class="clear-option-button-wrapper"
              @mouseover="hoveredOptionIndex = null"
            >
              <button
                type="button"
                class="clear-option-button"
                @click="unselectAll"
              >
                <AppIcon name="highlight_off" class="clear-option-icon" />
                {{ $t('clear') }}
              </button>
            </div>

            <div v-if="compactMode && !single" class="selected-options-list">
              <div
                v-for="(option, index) in selectedOptions"
                :key="index"
                :class="[
                  getSelectedOptionVariantClassName(option),
                  {
                    'option-neutral': isNeutralVariant(
                      option.colorVariant ?? optionColorVariantAttribute,
                    ),
                  },
                  'option-local-variant',
                  'option-wrapper',
                ]"
                :style="getSelectedOptionVariantVariables(option)"
                @click.stop="unselectOption(index, false)"
              >
                <button
                  v-if="showUnselectOption"
                  class="material-button remove-value oz:flex! oz:items-center!"
                >
                  <AppIcon class="md-14 remove-value" name="close" />
                </button>

                <div
                  :style="listValueStyle"
                  :class="[single ? 'single-value' : 'one-of-many-value']"
                >
                  <slot name="option" :option="option">
                    <!-- eslint-disable vue/no-v-html -->
                    <span v-html="option.labelHtml" />
                    <!-- eslint-enable vue/no-v-html -->
                  </slot>
                </div>
              </div>
            </div>

            <div
              ref="optionsContainer"
              class="default-variant options-list"
              :style="optionsListStyle"
              :role="compactChoices ? 'listbox' : undefined"
              :aria-label="compactChoices ? $ustOrEmpty(label) : undefined"
              :aria-activedescendant="activeChoiceId"
              :tabindex="compactChoices ? -1 : undefined"
              @keydown="onChoiceKeydown"
            >
              <div
                v-if="
                  visibleOptions.length === 0 &&
                  options.length > 0 &&
                  loadingState.status === 'ok'
                "
                class="popup-message"
              >
                {{ $t('no_results_for_filter') }}
              </div>

              <div
                v-for="(option, index) in visibleOptions"
                :id="compactChoices ? choiceId(option.index) : undefined"
                :key="selectedOptions.length + index"
                :role="compactChoices ? 'option' : undefined"
                :aria-selected="
                  compactChoices ? value === option.index : undefined
                "
                :class="[
                  'option-wrapper',
                  {
                    'hovered-value': hoveredOptionIndex === index,
                  },
                ]"
                @mouseover="hoveredOptionIndex = index"
                @click.stop="selectOption(option.index)"
              >
                <div
                  :class="[
                    getDropdownOptionVariantClassName(option),
                    { 'option-neutral': isNeutralVariant(option.colorVariant) },
                    'option-local-variant',
                    'option',
                  ]"
                  :style="getDropdownOptionVariantVariables(option)"
                >
                  <slot name="option" :option="option">
                    <!-- eslint-disable vue/no-v-html -->
                    <span v-html="option.labelHtml" />
                    <!-- eslint-enable vue/no-v-html -->
                  </slot>
                </div>
                <AppIcon
                  v-if="compactChoices && value === option.index"
                  name="check"
                  aria-hidden="true"
                  class="compact-choice-check"
                />
              </div>

              <infinite-loading
                v-if="useInfiniteScrolling"
                ref="infiniteLoading"
                spinner="spiral"
                @infinite="infiniteHandler"
              >
                <template #no-results>
                  {{ $t('no_results') }}
                </template>
                <template #no-more>
                  <span />
                </template>
                <template #error>
                  <template v-if="loadingState.status === 'error'">
                    {{ $t('loading_error', { msg: loadingState.message }) }}
                  </template>
                </template>
              </infinite-loading>
              <div
                v-else-if="
                  !(loadingState.status === 'ok' && !loadingState.moreAvailable)
                "
                class="popup-message"
              >
                {{ $t('trigram_tooltip') }}
              </div>
            </div>
          </div>

          <div
            v-if="$slots['actions']"
            class="select-container__options__actions"
            @mouseover="hoveredOptionIndex = null"
          >
            <slot name="actions" />
          </div>
        </div>
      </template>
    </InputPopup>
  </div>
</template>

<script lang="ts">
import { toNative, Component, Prop, Vue, Watch } from 'vue-facing-decorator'
import { toast } from '@/components/ui/overlays/services'
import InfiniteLoading, {
  type StateChanger,
  type InfiniteLoader,
} from '@/components/common/InfiniteLoading.vue'
import Popper from '@/components/common/OzmaPopper.vue'

import {
  deepClone,
  deepEquals,
  NeverError,
  nextRender,
  replaceHtmlLinks,
} from '@/utils'
import InputPopup from '@/components/InputPopup.vue'
import type { ColorVariantAttribute } from '@/utils_colors'
import {
  getColorVariantAttributeClassName,
  getColorVariantAttributeVariables,
} from '@/utils_colors'
import { UserString, isOptionalUserString } from '@/state/translations'

export interface ISelectOption<T> {
  label: string
  value: T
  colorVariant?: ColorVariantAttribute
}

interface ISelectOptionHtml<T> {
  index: number
  label: string
  labelHtml: string // Stores label with links replaced with <a> tags.
  value: T
  colorVariant?: ColorVariantAttribute
}

export interface IPendingOptions {
  status: 'pending'
}

export interface ILoadedOptions {
  status: 'ok'
  moreAvailable: boolean
}

export interface IErrorOptions {
  status: 'error'
  message: string
}

export type LoadingState = IPendingOptions | ILoadedOptions | IErrorOptions
export type LoadingResult = ILoadedOptions | IErrorOptions

@Component({
  emits: [
    'add-value',
    'clear-values',
    'escape',
    'focus',
    'load-more',
    'popup-closed',
    'popup-opened',
    'remove-value',
    'update:filter',
    'update:value',
  ],
  components: { Popper, InfiniteLoading, InputPopup },
})
export class MultiSelect extends Vue {
  @Prop({ required: true }) value!: number | number[] | null
  @Prop({ type: Array, default: () => [] }) options!: ISelectOption<unknown>[]
  @Prop({ type: Boolean, default: false }) single!: boolean
  @Prop({ type: Boolean, default: false }) required!: boolean
  @Prop({ type: Boolean, default: false }) disabled!: boolean
  @Prop({ type: Number }) height!: number | undefined
  @Prop({ type: Number, default: 250 }) optionsListHeight!: number
  @Prop({ type: Boolean, default: false }) autofocus!: boolean
  @Prop({ type: Boolean, default: false }) showFilter!: boolean
  @Prop({ type: Boolean, default: false }) compactChoices!: boolean
  @Prop({
    type: Object,
    default: (): LoadingState => ({ status: 'ok', moreAvailable: false }),
  })
  loadingState!: LoadingState
  @Prop({ type: Function }) processFilter!: (
    _: string,
  ) => Promise<boolean> | undefined
  @Prop({ validator: isOptionalUserString }) label!: UserString | undefined
  @Prop({ type: Boolean, default: false }) compactMode!: boolean
  @Prop({ type: Object }) optionColorVariantAttribute!: ColorVariantAttribute

  filterValue = ''
  hoveredOptionIndex: number | null = null
  showPopup = false
  oldLoadingState: LoadingState = {
    status: 'ok',
    moreAvailable: false,
  }

  // Due to trigram indexes require at least 3 symbols.
  get useInfiniteScrolling() {
    return (
      !this.compactChoices &&
      (this.filterValue.length === 0 || this.filterValue.length >= 3)
    )
  }

  get htmlOptions(): ISelectOptionHtml<unknown>[] {
    return this.options.map((option, index) => {
      return {
        index,
        label: option.label,
        labelHtml: replaceHtmlLinks(option.label),
        value: option.value,
        colorVariant: option.colorVariant,
      }
    })
  }

  get lowerFilterValue() {
    return this.filterValue.toLowerCase()
  }

  get visibleOptions() {
    let visible: ISelectOptionHtml<unknown>[]
    if (this.filterValue === '') {
      visible = this.htmlOptions
    } else {
      visible = this.htmlOptions.filter((option) =>
        option.label.toLowerCase().includes(this.lowerFilterValue),
      )
    }

    if (!this.single) {
      return visible.filter(
        (option) => (this.value as number[]).indexOf(option.index) === -1,
      )
    } else {
      return visible
    }
  }

  isNeutralVariant(variant?: ColorVariantAttribute) {
    return (
      !variant ||
      (variant.type === 'existing' &&
        (variant.className === 'option' || variant.className === 'default'))
    )
  }

  getSelectedOptionVariantClassName(
    option: ISelectOptionHtml<unknown>,
  ): string | null {
    const variant = option.colorVariant ?? this.optionColorVariantAttribute
    return getColorVariantAttributeClassName(variant)
  }

  getSelectedOptionVariantVariables(
    option: ISelectOptionHtml<unknown>,
  ): Record<string, string> | null {
    const variant = option.colorVariant ?? this.optionColorVariantAttribute
    return getColorVariantAttributeVariables(variant)
  }

  getDropdownOptionVariantClassName(
    option: ISelectOptionHtml<unknown>,
  ): string | null {
    return option.colorVariant
      ? getColorVariantAttributeClassName(option.colorVariant)
      : null
  }

  getDropdownOptionVariantVariables(
    option: ISelectOptionHtml<unknown>,
  ): Record<string, string> | null {
    return option.colorVariant
      ? getColorVariantAttributeVariables(option.colorVariant)
      : null
  }

  @Watch('loadingState', { immediate: true })
  loadingStateChanged(newValue: LoadingState) {
    const loader = this.$refs['infiniteLoading'] as InfiniteLoader | undefined
    if (!loader) return

    const oldValue = this.oldLoadingState
    this.oldLoadingState = deepClone(newValue)

    // If error or "all entries fetched" status has been reached before, reset the component.
    if (
      ((oldValue.status === 'ok' && !oldValue.moreAvailable) ||
        oldValue.status === 'error') &&
      !deepEquals(oldValue, newValue)
    ) {
      loader.stateChanger.reset()
    }
  }

  get selectedOptions(): ISelectOptionHtml<unknown>[] {
    if (this.value === null) {
      return []
    } else if (this.single) {
      return [this.htmlOptions[this.value as number]]
    } else {
      const values = this.value as number[]
      const options = values.map((i) => this.htmlOptions[i])
      if (options.some((option) => option === undefined)) {
        toast(this.$t('not_all_values_found_in_options').toString(), {
          title: this.$t('values_error').toString(),
          variant: 'danger',
          solid: true,
        })
        return options.filter((o) => o !== undefined)
      } else {
        return options
      }
    }
  }

  loadMoreWithEvent(ev: StateChanger) {
    this.$emit('load-more', (state: LoadingResult) => {
      if (state.status === 'error') {
        ev.error()
      } else if (state.status === 'ok') {
        ev.loaded()
        if (!state.moreAvailable) {
          ev.complete()
        }
      } else {
        throw new NeverError(state)
      }
    })
  }

  infiniteHandler(ev: StateChanger) {
    if (this.loadingState.status === 'ok' && !this.loadingState.moreAvailable) {
      ev.loaded()
      ev.complete()
      return
    }

    this.$emit('load-more', (state: LoadingResult) => {
      if (state.status === 'error') {
        ev.error()
      } else if (state.status === 'ok') {
        if (this.options.length > 0) {
          ev.loaded()
        }
        if (!state.moreAvailable) {
          ev.complete()
        }
        if (this.options.length === 0 && state.moreAvailable) {
          ev.loaded()
        }
      } else {
        throw new NeverError(state)
      }
    })
  }

  @Watch('visibleOptions')
  updatePopupPosition() {
    void nextRender().then(() =>
      (
        this.$refs.popup as InstanceType<typeof InputPopup> | undefined
      )?.updatePopper(),
    )
  }

  @Watch('disabled')
  disabledChanged() {
    if (this.disabled) {
      this.showPopup = false
    }
  }

  @Watch('filterValue')
  emitFilterValue() {
    this.$emit('update:filter', this.filterValue)

    if (this.loadingState.status === 'ok') {
      ;(
        this.$refs['infiniteLoading'] as InfiniteLoader | undefined
      )?.stateChanger.reset()
    }
  }

  @Watch('autofocus', { immediate: true })
  onAutofocus() {
    if (this.autofocus && !this.disabled) {
      this.showPopup = true
    }
  }

  openPopup() {
    if (!this.disabled) {
      this.showPopup = true
    }
  }

  get valuesLength() {
    if (this.value === null) {
      return 0
    } else if (this.single) {
      return 1
    } else {
      return (this.value as number[]).length
    }
  }

  onBackspace() {
    if (
      this.filterValue === '' &&
      !this.disabled &&
      this.selectedOptions.length > 0
    ) {
      const closePopup = this.selectedOptions.length === 1
      this.unselectOption(
        this.selectedOptions[this.selectedOptions.length - 1].index,
        closePopup,
      )
    }
  }

  get showUnselectOption() {
    return !this.disabled && !this.single
  }

  get showClearOptions() {
    return (
      this.selectedOptions.length > 0 &&
      !this.disabled &&
      !(this.required && this.selectedOptions.length <= 1)
    )
  }

  get containerContentStyle() {
    const height =
      this.height && !this.showPopup
        ? { height: `${this.height}px`, minHeight: 'unset' }
        : {}
    return {
      ...height,
    }
  }

  get optionsListStyle() {
    return {
      /* maxHeight: `${this.optionsListHeight}px`, */
    }
  }

  get listValueStyle() {
    const height = this.height ? { maxHeight: `${this.height}px` } : {}
    return {
      ...height,
    }
  }

  focusInput() {
    const input = this.$refs.filterInput as HTMLInputElement | undefined
    input?.focus()
    return input
  }

  focusSelect() {
    ;(this.$refs.selectContainer as HTMLElement | undefined)?.focus()
  }

  private async focusFilterInputWhenReady(attempt = 0): Promise<void> {
    await nextRender()
    const input = this.focusInput()
    if (input && document.activeElement === input) {
      return
    }
    if (attempt < 4) {
      await this.focusFilterInputWhenReady(attempt + 1)
    }
  }

  onFilterInputFocus() {
    this.$emit('focus')
  }

  onFilterEscape() {
    this.$emit('escape')
    this.showPopup = false
  }

  @Watch('showPopup', { immediate: true })
  async onPopupChanged(newValue: boolean, oldValue: boolean) {
    if (newValue === oldValue) {
      return
    }

    if (newValue) {
      const selected = this.compactChoices
        ? this.visibleOptions.findIndex((option) => option.index === this.value)
        : -1
      this.hoveredOptionIndex = this.compactChoices
        ? Math.max(0, selected)
        : null
      this.$emit('popup-opened')
      await nextRender()
      ;(
        this.$refs.popup as InstanceType<typeof InputPopup> | undefined
      )?.updatePopper()
      ;(
        this.$refs['infiniteLoading'] as InfiniteLoader | undefined
      )?.stateChanger.reset()

      // On-screen keyboard disturbs if there are not so many options to filter.
      if (this.compactChoices) {
        ;(this.$refs.optionsContainer as HTMLElement | undefined)?.focus({
          preventScroll: true,
        })
      } else if (!this.$isMobile) {
        await this.focusFilterInputWhenReady()
      }
    } else {
      this.filterValue = ''
      if (oldValue) {
        this.$emit('popup-closed')
      }
    }
  }

  setShowPopup(newValue: boolean) {
    if (!this.disabled) {
      this.showPopup = newValue
    }
  }

  @Watch('visibleOptions', { immediate: true })
  visibleOptionsUpdated() {
    this.offsetHoveredOption(0)
  }

  choiceId(index: number) {
    return `${this.uid}-choice-${index}`
  }

  get activeChoiceId() {
    if (!this.compactChoices || this.hoveredOptionIndex === null)
      return undefined
    const option = this.visibleOptions[this.hoveredOptionIndex]
    return option === undefined ? undefined : this.choiceId(option.index)
  }

  onChoiceKeydown(event: KeyboardEvent) {
    if (!this.compactChoices) return
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      this.offsetHoveredOption(event.key === 'ArrowUp' ? -1 : 1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      void this.filterInputFinished()
    }
  }

  offsetHoveredOption(offset: number) {
    if (this.visibleOptions.length === 0) {
      this.hoveredOptionIndex = null
    } else {
      this.hoveredOptionIndex = Math.max(
        0,
        Math.min(
          this.visibleOptions.length - 1,
          (this.hoveredOptionIndex ?? 0) + offset,
        ),
      )
    }
  }

  @Watch('hoveredOptionIndex')
  scrollToHoveredOption(hoveredOptionIndex: number | null) {
    if (hoveredOptionIndex === null) return

    const container = this.$refs.optionsContainer as HTMLElement | undefined
    const item = container?.children?.[hoveredOptionIndex]
    item?.scrollIntoView({ block: 'nearest' })
  }

  selectOption(index: number) {
    console.assert(!this.disabled)

    if (this.single) {
      this.$emit('update:value', index)
    } else {
      this.$emit('add-value', index)
    }
    this.filterValue = ''
    const filterInput = this.$refs.filterInput as HTMLInputElement | undefined
    if (filterInput !== undefined) {
      filterInput.focus()
    }
    if (this.single) {
      this.showPopup = false
      this.focusSelect()
    }
  }

  unselectOption(index: number, closePopup = true) {
    console.assert(!this.disabled)

    if (this.single) {
      if (
        this.selectedOptions.length > 0 &&
        this.selectedOptions[0].index === index
      ) {
        this.$emit('update:value', null)
      }
    } else {
      this.$emit('remove-value', index)
    }
    if (closePopup) {
      this.showPopup = false
      this.focusSelect()
    }
  }

  unselectAll() {
    console.assert(!this.disabled)

    if (this.single) {
      this.$emit('update:value', null)
    }

    this.$emit('clear-values')
  }

  onClearAllClick(event: MouseEvent) {
    // Stop the click from reaching the popup-toggle wrapper so the dropdown
    // does not open in response to a "clear" intent. If the popup happens to
    // already be open, close it as well — the field has just been emptied so
    // there is nothing useful left to do in the dropdown.
    event.stopPropagation()
    if (this.disabled) return
    this.unselectAll()
    if (this.showPopup) {
      this.showPopup = false
    }
    this.focusSelect()
  }

  async filterInputFinished() {
    if (this.processFilter && (await this.processFilter(this.filterValue))) {
      this.filterValue = ''
    } else if (this.hoveredOptionIndex !== null) {
      this.selectOption(this.visibleOptions[this.hoveredOptionIndex].index)
      this.filterValue = ''
    }
  }
}

export default toNative(MultiSelect)
</script>

<style lang="scss" scoped>
@include variant-to-local('option');

.fade-enter-active,
.fade-leave-active {
  transition: all 0.1s;
}

.fade-enter,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-to,
.fade-leave {
  opacity: 1;
}

.popup-container {
  position: relative;
  z-index: 30;
  width: 100%;
  font-size: 0.875rem;

  &.is-open {
    position: relative;
    z-index: 41; /* To be above other components with popups */
  }
}

.filter-icon {
  border-left-width: 0;
  background-color: var(--default-backgroundColor);
  color: var(--default-foregroundColor);
}

.empty-message-text {
  display: inline-flex;
  align-items: center;
  align-self: center;
  cursor: pointer;
  width: 100%;
  height: 1.3rem;
  color: var(--cell-foregroundDarkerColor);
}

.popup-message {
  padding: 1rem 0;
  color: var(--cell-foregroundDarkerColor);
  text-align: center;
}

.select-container {
  display: flex;
  flex-direction: row;
  cursor: pointer;
  border: 1px solid var(--cell-borderColor);
  border-radius: 0.5rem;
  background: var(--cell-backgroundColor);
  width: 100%;
  height: auto;
  max-height: 100%;
  color: var(--cell-foregroundColor);

  &:focus-within,
  &:focus {
    outline: none; /* Remove default outline */
    box-shadow: 0 0 0 0.2rem rgb(0 123 255 / 25%);
    border-color: #80bdff;
  }

  .select-icon {
    display: none;
    cursor: pointer;
    border: none;
    border-right-width: 0;
    background-color: transparent;
    color: var(--cell-foregroundDarkerColor);

    .select-container:hover &,
    .select-container:focus-within & {
      display: initial;
    }
  }

  .clear-all-button {
    display: flex;
    justify-content: center;
    align-items: center;
    align-self: stretch;
    transition:
      color 0.12s ease,
      background-color 0.12s ease;
    cursor: pointer;
    border: none;
    background-color: transparent;
    padding: 0 0.35rem;
    color: var(--cell-foregroundDarkerColor);
    line-height: 1;

    > .material-icons {
      font-size: 1rem;
    }

    &:hover,
    &:focus {
      outline: none;
      background-color: var(--default-backgroundDarker1Color);
      color: var(--cell-foregroundColor);
    }
  }
}

.values-container {
  display: flex;
  flex-direction: row;
  padding: 0.55rem 0.5rem;
  width: 100%;
  min-width: 0;
  max-height: 11rem;

  &:focus-within {
    /* TODO: Move this to one file! */
    $input-focus-border-color: #80bdff;
    $input-focus-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
    box-shadow: $input-focus-shadow !important;

    border-color: $input-focus-border-color !important;
    border-radius: 0.5rem;
  }
}

.selected-values {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 0.25rem;
  cursor: pointer;
  width: 100%;
  overflow-y: auto;
}

.filter-search-icon {
  display: none;
}

.filter-group {
  border-bottom: 1px solid var(--default-borderColor);
  padding: 0.5rem 1rem;
  text-align: start;

  .filter-input {
    border: none;
    border-color: var(--default-borderColor);
    border-radius: 0.5rem;
    background-color: var(--default-backgroundColor);
    padding: 0.35rem 0.6rem;
    color: var(--default-foregroundColor);

    &::placeholder {
      color: var(--default-foregroundDarkerColor);
    }

    &:focus {
      outline: none;
      box-shadow: none;
    }
  }

  &:focus-within {
    outline: none;
  }
}

.select-container__options_container {
  display: flex;
  flex-direction: column;
  z-index: 1001;
  height: 100%;
  overflow: hidden;
  font-size: 0.875rem;
}

.all-options-wrapper {
  overflow: auto;
}

.clear-option-button {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease;
  border: 1px solid var(--default-borderColor);
  border-radius: 0.5rem;
  background: var(--default-backgroundDarker1Color);
  padding: 0.6rem 1rem;
  width: 100%;
  color: var(--default-foregroundColor);

  &:hover {
    border-color: var(--default-borderColor, var(--cell-borderColor));
    background: var(--default-backgroundDarker2Color);
  }
}

.selected-options-list {
  display: flex;
  flex-direction: column;
  margin-bottom: 1.5rem;

  .remove-value {
    background-color: transparent;
  }
}

.options-list {
  display: flex;
  flex-direction: column;
}

.compact-choices {
  padding: 4px;

  .option-wrapper:hover,
  .option-wrapper.hovered-value {
    background-color: var(
      --accent-tint,
      var(--default-backgroundDarker1Color)
    ) !important;
  }

  .options-list:focus {
    outline: 0;
  }

  .option-wrapper {
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    border-radius: 6px;
    padding: 5px 9px;
    min-height: 36px;

    @include mobile {
      min-height: 44px;
    }

    .option {
      border-color: transparent;
      background: transparent;
      padding: 0;
    }
  }

  .compact-choice-check {
    color: var(--link, var(--primary));
  }
}

.hovered-value {
  cursor: pointer !important;
  background-color: var(--default-backgroundDarker1Color) !important;
}

div.select-container__options__actions {
  bottom: 0;
  border-top: 1px solid var(--default-borderColor);
  padding: 0;
  color: red;
}

.one-of-many-value {
  max-width: 95%;
}

.one-of-many-value,
.single-value {
  display: inline-flex;
  align-items: center;
  border-radius: 0.5rem;
  padding: 0.3rem 0.5rem;
  height: 1.7rem;
  overflow: hidden;
  line-height: 0.9rem;
  white-space: pre;
  word-break: break-word;

  .selected-values > & {
    border: 1px solid var(--option-borderColor);
    background-color: var(--option-backgroundColor);
    color: var(--option-foregroundColor);
  }

  > span {
    text-align: left;
  }

  .compact-mode & {
    height: 1.9rem; /* To match with usual inputs. */
  }
}

.selected-values > .single-value {
  min-width: 0;
  max-width: 100%;
  white-space: nowrap;

  > span,
  .option-wrapper,
  .option-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  br {
    display: none;
  }
}

.option-wrapper {
  display: flex;
  flex-direction: row;
  cursor: pointer;
  padding: 0.375rem 1rem;

  &:hover {
    background-color: var(--default-backgroundDarker1Color) !important;
  }

  .option {
    border: 1px solid var(--option-borderColor, transparent);
    border-radius: 0.5rem;
    background: var(
      --option-backgroundColor,
      var(--default-backgroundDarker1Color)
    );
    padding: 0.5rem 0.75rem;
    color: var(--option-foregroundColor);
  }
}

.one-of-many-value > .remove-value {
  @include material-button('reference');

  & {
    margin: 0;
    margin-right: -0.25rem;
    margin-left: 0.25rem;
    border: none;
    background: none;
    padding: 0;
  }

  &:not(:hover) {
    opacity: 0.5;
  }
}

.one-of-many-value:hover,
.one-of-many-value:hover > .remove-value {
  cursor: pointer;
}

.compact-mode {
  .selected-values {
    flex-wrap: nowrap;
    overflow-x: hidden;
  }
}
</style>
