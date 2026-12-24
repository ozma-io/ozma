import { defineComponent, h, type PropType } from 'vue'
import { redirectClick } from '@ozma-io/ozma-embedded'

import { Link, linkHandler, ILinkHandlerParams } from '@/links'

export default defineComponent({
  name: 'OzmaLink',
  props: {
    link: { type: Object as PropType<Link>, default: null },
    noHref: Boolean,
    disabled: Boolean,
    interceptClick: Function as PropType<
      (event: MouseEvent, navigate: () => void) => void
    >,
  },
  emits: ['goto', 'click'],
  setup(props, { emit, slots }) {
    return () => {
      if (props.link === null) {
        return h(
          'span',
          { onClick: (event: MouseEvent) => emit('click', event) },
          slots.default?.(),
        )
      }

      const params: ILinkHandlerParams = {
        goto: (event) => emit('goto', event),
      }
      const handler = linkHandler(props.link, params)
      const onClick = (event: MouseEvent) => {
        if (props.disabled || !redirectClick(event, handler.href === null)) {
          return
        }
        event.preventDefault()
        const navigate = () => {
          emit('click')
          void handler.handler()
        }
        if (props.interceptClick) {
          props.interceptClick(event, navigate)
        } else {
          navigate()
        }
      }

      return !props.noHref && handler.href !== null
        ? h(
            'a',
            {
              href: handler.href,
              target: handler.target,
              rel: 'noopener',
              onClick,
            },
            slots.default?.(),
          )
        : h('span', { onClick }, slots.default?.())
    }
  },
})
