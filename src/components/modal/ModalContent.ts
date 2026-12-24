import { defineComponent, type PropType, type Slot } from 'vue'

export default defineComponent({
  name: 'ModalContent',
  props: {
    renderContent: {
      type: Function as PropType<Slot>,
      required: true,
    },
  },
  setup(props) {
    return () => props.renderContent()
  },
})
