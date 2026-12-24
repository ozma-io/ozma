import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  type ComputedRef,
  type PropType,
  shallowReactive,
  useId,
} from 'vue'
import type { IQuery } from '@/state/query'
import type { IModalTab } from './types'

export const modalPortals = shallowReactive(
  new Map<string, ComputedRef<IModalTab>>(),
)

export default defineComponent({
  name: 'ModalPortal',
  props: {
    view: { type: Object as PropType<IQuery>, required: true },
    to: { type: String, default: 'tabbed-modal' },
    autofocus: Boolean,
    overlayBlurEnabled: { type: Boolean, default: true },
    record: Boolean,
    pending: Boolean,
    title: String,
    order: { type: Number, default: 0 },
  },
  emits: ['close', 'go-back'],
  setup(props, { emit, slots }) {
    const key = `modal-tab-${useId()}`
    const tab = computed<IModalTab>(() => ({
      key,
      order: props.order,
      autofocus: props.autofocus,
      overlayBlurEnabled: props.overlayBlurEnabled,
      record: props.record,
      pending: props.pending,
      title: props.title,
      header: () => slots.header?.() ?? [],
      content: () => slots.default?.() ?? [],
      close: () => emit('close'),
      goBack: () => emit('go-back'),
    }))
    onMounted(() => modalPortals.set(key, tab))
    onBeforeUnmount(() => modalPortals.delete(key))
    return () => null
  },
})
