import { defineComponent, h, resolveComponent } from 'vue'

import { currentValue, ICombinedValue } from '@/user_views/combined'
import { isOptionalUserString } from '@/state/translations'

export default defineComponent({
  name: 'FormValueControl',
  props: {
    value: { type: Object, required: true },
    locked: { type: Boolean },
    type: { type: Object, required: true },
    attributes: { type: Object },
    attributeMappings: { type: Object },
    homeSchema: { type: String },
    caption: { validator: isOptionalUserString },
    forceCaption: { type: Boolean },
    compactMode: { type: Boolean },
    disableColor: { type: Boolean },
    scope: { type: String },
    level: { type: Number, required: true },
    autofocus: { type: Boolean },
    modalOnly: { type: Boolean },
    isCellEdit: { type: Boolean },
    forceModalOnMobile: { type: Boolean },
    inlinePresentation: { type: Boolean },
    inlineActive: { type: Boolean },
    inlineEditMode: { type: Boolean },
    inlineDoubleTap: { type: Boolean },
    inlineSingleClick: { type: Boolean },
    inlinePending: { type: Boolean },
    inlineSaving: { type: Boolean },
    inlineError: { type: Boolean },
  },
  emits: [
    'update',
    'close-modal-input',
    'goto',
    'blur',
    'inline-open',
    'inline-close',
    'inline-cancel',
  ],
  setup(props, { emit }) {
    const control = resolveComponent('FormControl')
    return () => {
      const value = props.value as ICombinedValue
      return h(control, {
        ...props,
        value: currentValue(value),
        pun: value.pun ?? undefined,
        isNullable:
          value.info === undefined ||
          value.info.field === null ||
          value.info.field.isNullable,
        fieldRef: value.info?.fieldRef,
        rowId: value.info?.id,
        fieldType: value.info?.field?.fieldType,
        locked: Boolean(props.locked || !value.info?.field),
        onUpdate: (...args: unknown[]) => emit('update', ...args),
        onCloseModalInput: (...args: unknown[]) =>
          emit('close-modal-input', ...args),
        onGoto: (...args: unknown[]) => emit('goto', ...args),
        onBlur: (...args: unknown[]) => emit('blur', ...args),
        onInlineOpen: (finalize: () => boolean) =>
          emit('inline-open', finalize),
        onInlineClose: () => emit('inline-close'),
        onInlineCancel: () => emit('inline-cancel'),
      })
    }
  },
})
