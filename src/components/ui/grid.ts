/* eslint-disable vue/one-component-per-file -- Grid primitives share their layout contract. */
import { defineComponent, h } from 'vue'

const responsiveSizes = ['sm', 'md', 'lg', 'xl'] as const
const responsiveSpan = [String, Number, Boolean]

const UiRow = defineComponent({
  name: 'UiRow',
  setup(_props, { slots }) {
    return () => h('div', { class: 'layout-row' }, slots.default?.())
  },
})

const UiContainer = defineComponent({
  name: 'UiContainer',
  props: { fluid: Boolean },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        {
          class: ['layout-container', props.fluid && 'layout-container--fluid'],
        },
        slots.default?.(),
      )
  },
})

const UiCol = defineComponent({
  name: 'UiCol',
  props: {
    cols: [String, Number],
    size: [String, Number],
    sm: responsiveSpan,
    md: responsiveSpan,
    lg: responsiveSpan,
    xl: responsiveSpan,
  },
  setup(props, { slots }) {
    return () => {
      const span = props.cols ?? props.size
      const responsive = responsiveSizes.flatMap((size) => {
        const value = props[size]
        if (value === undefined || value === false) return []

        return [
          value === true || value === ''
            ? `layout-col--${size}-grow`
            : `layout-col--${size}-${value}`,
        ]
      })

      return h(
        'div',
        {
          class: [
            'layout-col',
            span !== undefined
              ? `layout-col--${span}`
              : responsive.length === 0 && 'layout-col--grow',
            ...responsive,
          ],
        },
        slots.default?.(),
      )
    }
  },
})

export const layoutComponents = { UiRow, UiCol, UiContainer }
