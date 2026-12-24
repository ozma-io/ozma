/* eslint-disable vue/one-component-per-file -- Related UI controls share a registry and styles. */
import {
  defineComponent,
  h,
  onMounted,
  ref,
  useId,
  watch,
  type PropType,
} from 'vue'

const controlValue = [String, Number]

function element(tag: string, className: string) {
  return defineComponent({
    setup(_props, { slots }) {
      return () => h(tag, { class: className }, slots.default?.())
    },
  })
}

function textControl(tag: 'input' | 'textarea') {
  return defineComponent({
    props: {
      value: controlValue,
      modelValue: controlValue,
      size: String,
    },
    emits: ['input', 'update', 'update:modelValue', 'change'],
    setup(props, { emit, expose }) {
      const node = ref<HTMLInputElement | HTMLTextAreaElement | null>(null)
      let composing = false
      const onInput = (event: Event) => {
        if (composing) return

        const value = (event.target as HTMLInputElement | HTMLTextAreaElement)
          .value
        emit('input', value)
        emit('update', value)
        emit('update:modelValue', value)
      }

      expose({
        focus: () => node.value?.focus(),
        blur: () => node.value?.blur(),
      })

      return () =>
        h(tag, {
          ref: node,
          class: ['ui-input', props.size && `ui-input--${props.size}`],
          value:
            props.modelValue !== undefined
              ? props.modelValue
              : (props.value ?? ''),
          onInput,
          onChange: (event: Event) =>
            emit(
              'change',
              (event.target as HTMLInputElement | HTMLTextAreaElement).value,
            ),
          onCompositionstart: () => {
            composing = true
          },
          onCompositionend: (event: CompositionEvent) => {
            if (composing) {
              composing = false
              onInput(event)
            }
          },
        })
    },
  })
}

export const UiButton = defineComponent({
  props: {
    block: Boolean,
    disabled: Boolean,
    size: String,
    type: { type: String, default: 'button' },
    variant: { type: String, default: 'secondary' },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'button',
        {
          type: props.type,
          disabled: props.disabled,
          class: [
            'ui-button',
            `ui-button--${props.variant}`,
            props.size && `ui-button--${props.size}`,
            { 'ui-button--block': props.block, disabled: props.disabled },
          ],
        },
        slots.default?.(),
      )
  },
})

const UiForm = defineComponent({
  props: { inline: Boolean },
  setup(props, { slots }) {
    return () =>
      h(
        'form',
        { class: { 'ui-form--inline': props.inline } },
        slots.default?.(),
      )
  },
})

const UiFieldGroup = defineComponent({
  props: { label: String, labelFor: String },
  setup(props, { slots }) {
    return () =>
      h('div', { class: 'ui-field-group' }, [
        props.label &&
          h(
            props.labelFor ? 'label' : 'div',
            { for: props.labelFor },
            props.label,
          ),
        slots.default?.(),
      ])
  },
})

const UiCheckbox = defineComponent({
  inheritAttrs: false,
  props: { id: String, modelValue: Boolean },
  emits: ['update:modelValue'],
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId()

    return () => {
      const id = props.id ?? generatedId
      return h('div', { class: 'ui-checkbox' }, [
        h('input', {
          ...attrs,
          id,
          class: ['ui-checkbox-input', attrs.class],
          checked: props.modelValue,
          type: 'checkbox',
          onChange: (event: Event) =>
            emit(
              'update:modelValue',
              (event.target as HTMLInputElement).checked,
            ),
        }),
        h('label', { for: id, class: 'ui-checkbox-label' }, slots.default?.()),
      ])
    }
  },
})

const UiFileInput = defineComponent({
  props: { modelValue: Object as PropType<File | null> },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const input = ref<HTMLInputElement | null>(null)
    watch(
      () => props.modelValue,
      (file) => {
        if (file === null && input.value) input.value.value = ''
      },
    )
    return () =>
      h('input', {
        ref: input,
        type: 'file',
        class: 'ui-file-input',
        onChange: (event: Event) =>
          emit(
            'update:modelValue',
            (event.target as HTMLInputElement).files?.[0] ?? null,
          ),
      })
  },
})

const UiInputGroup = defineComponent({
  props: { size: String },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        {
          class: [
            'ui-input-group',
            props.size && `ui-input-group--${props.size}`,
          ],
        },
        slots.default?.(),
      )
  },
})

const UiInput = textControl('input')
const UiTextarea = textControl('textarea')

interface SelectOption {
  value: string | number
  text: string
}

const UiSelect = defineComponent({
  props: {
    value: controlValue,
    modelValue: controlValue,
    size: String,
    options: { type: Array as PropType<SelectOption[]>, required: true },
  },
  emits: ['input', 'update:modelValue', 'change'],
  setup(props, { emit }) {
    return () => {
      const value = props.modelValue ?? props.value
      return h(
        'select',
        {
          class: ['ui-select', props.size && `ui-select--${props.size}`],
          onChange: (event: Event) => {
            const option =
              props.options[(event.target as HTMLSelectElement).selectedIndex]
            if (option) {
              emit('input', option.value)
              emit('update:modelValue', option.value)
              emit('change', option.value)
            }
          },
        },
        props.options.map((option) =>
          h(
            'option',
            {
              key: option.value,
              value: option.value,
              selected: option.value === value,
            },
            option.text,
          ),
        ),
      )
    }
  },
})

function variantElement(
  tag: 'span' | 'button',
  className: string,
  defaultVariant?: string,
) {
  return defineComponent({
    props: {
      variant: { type: String, default: defaultVariant },
      pill: Boolean,
    },
    setup(props, { slots }) {
      return () =>
        h(
          tag,
          {
            type: tag === 'button' ? 'button' : undefined,
            class: [
              className,
              props.variant && `${className}--${props.variant}`,
              { 'ui-badge--pill': props.pill },
            ],
          },
          slots.default?.(),
        )
    },
  })
}

const UiAlert = defineComponent({
  props: {
    show: Boolean,
    dismissible: Boolean,
    variant: { type: String, default: 'info' },
  },
  emits: ['dismissed'],
  setup(props, { emit, slots }) {
    const dismissed = ref(false)
    watch(
      () => props.show,
      () => {
        dismissed.value = false
      },
    )
    return () =>
      props.show && !dismissed.value
        ? h(
            'div',
            {
              role: 'alert',
              class: [
                'ui-alert',
                `ui-alert--${props.variant}`,
                { 'ui-alert--dismissible': props.dismissible },
              ],
            },
            [
              props.dismissible &&
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'ui-alert-close',
                    'aria-label': 'Close',
                    onClick: () => {
                      dismissed.value = true
                      emit('dismissed')
                    },
                  },
                  '×',
                ),
              slots.default?.(),
            ],
          )
        : null
  },
})

const UiSpinner = defineComponent({
  props: { label: String, small: Boolean },
  setup(props) {
    return () =>
      h(
        'span',
        {
          class: ['ui-spinner', { 'ui-spinner--sm': props.small }],
          role: 'status',
        },
        props.label
          ? [h('span', { class: 'oz:sr-only!' }, props.label)]
          : undefined,
      )
  },
})

const UiSkeleton = defineComponent({
  props: { type: { type: String, default: 'text' } },
  setup(props) {
    return () =>
      h('div', {
        class: [
          'ui-skeleton',
          `ui-skeleton--${props.type}`,
          'ui-skeleton--wave',
        ],
        'aria-hidden': 'true',
      })
  },
})

const UiOverlay = defineComponent({
  props: {
    show: Boolean,
    variant: { type: String, default: 'light' },
    opacity: { type: [String, Number], default: 0.85 },
    blur: String,
    rounded: String,
    zIndex: { type: [Number, String], default: 10 },
  },
  emits: ['shown', 'hidden'],
  setup(props, { slots, emit }) {
    onMounted(() => {
      if (props.show) emit('shown')
    })
    watch(
      () => props.show,
      (show) => {
        if (show) {
          emit('shown')
        } else {
          emit('hidden')
        }
      },
      { flush: 'post' },
    )
    return () =>
      h(
        'div',
        { class: 'ui-overlay-wrap oz:relative', 'aria-busy': props.show },
        [
          slots.default?.(),
          props.show &&
            h(
              'div',
              {
                class: 'ui-overlay oz:absolute oz:inset-0',
                style: { zIndex: props.zIndex },
              },
              [
                h('div', {
                  class: [
                    'ui-overlay-backdrop',
                    `ui-overlay-backdrop--${props.variant}`,
                    props.rounded &&
                      `ui-overlay-backdrop--rounded-${props.rounded}`,
                    'oz:absolute oz:inset-0',
                  ],
                  style: {
                    opacity: props.opacity,
                    backdropFilter: props.blur
                      ? `blur(${props.blur})`
                      : undefined,
                  },
                }),
                h(
                  'div',
                  {
                    class:
                      'oz:absolute oz:inset-0 oz:flex oz:items-center oz:justify-center',
                  },
                  slots.overlay?.() ?? h(UiSpinner),
                ),
              ],
            ),
        ],
      )
  },
})

export const controls = {
  UiAlert,
  UiBadge: variantElement('span', 'ui-badge', 'secondary'),
  UiButton,
  UiForm,
  UiCheckbox,
  UiFileInput,
  UiFieldGroup,
  UiInput,
  UiInputGroup,
  UiInputAppend: element('div', 'ui-input-append'),
  UiInputText: element('div', 'ui-input-text'),
  UiList: element('div', 'ui-list'),
  UiListItem: variantElement('button', 'ui-list-item'),
  UiOverlay,
  UiSelect,
  UiSkeleton,
  UiSpinner,
  UiTextarea,
}
