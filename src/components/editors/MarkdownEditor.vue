<i18n>
  {
    "en": {
        "input_placeholder": "Empty"
    },
    "ru": {
        "input_placeholder": "Пусто"
    },
    "es": {
        "input_placeholder": "Vacio"
    }
  }
</i18n>
<template>
  <div ref="editorContainer" :class="{ 'markdown-editor--inline': inline }" />
</template>

<script lang="ts">
import { defineComponent, markRaw, type PropType } from 'vue'
import Editor, { type Viewer } from '@toast-ui/editor'

import '@toast-ui/editor/dist/toastui-editor.css'
import '@toast-ui/editor/dist/toastui-editor-viewer.css'
import '@toast-ui/editor/dist/i18n/ru-ru'

import { eventBus } from '@/eventBus'

export type MarkdownEditType = 'markdown' | 'wysiwyg'

export default defineComponent({
  props: {
    content: { type: String, default: '' },
    height: Number,
    editType: {
      type: String as PropType<MarkdownEditType>,
      default: 'markdown',
    },
    readOnly: Boolean,
    inline: Boolean,
    autofocus: Boolean,
  },
  emits: ['update:content', 'focus', 'blur'],
  data() {
    return {
      editor: null as Editor | Viewer | null,
      suppressOnChange: false,
    }
  },
  computed: {
    editorHeight(): string {
      return this.inline || this.height == null ? 'auto' : `${this.height}px`
    },
  },
  watch: {
    editType() {
      this.mountEditor()
    },
    readOnly() {
      this.mountEditor()
    },
    inline() {
      this.mountEditor()
    },
    editorHeight(height: string) {
      if (this.editor instanceof Editor) this.editor.setHeight(height)
    },
    content(content: string) {
      const editor = this.editor
      if (editor instanceof Editor) {
        if (editor.getMarkdown().trim() === content) return

        this.suppressOnChange = true
        try {
          editor.setMarkdown(content, false)
        } finally {
          this.suppressOnChange = false
        }
      } else {
        editor?.setMarkdown(content)
      }
    },
  },
  mounted() {
    this.mountEditor()
  },
  beforeUnmount() {
    this.editor?.destroy()
  },
  methods: {
    mountEditor() {
      const el = this.$refs.editorContainer as HTMLElement
      this.editor?.destroy()
      this.editor = null
      el.replaceChildren()

      if (this.readOnly) {
        this.editor = markRaw(
          Editor.factory({
            el,
            viewer: true,
            initialValue: this.content,
            usageStatistics: false,
          }),
        )
        return
      }

      this.editor = markRaw(
        new Editor({
          el,
          height: this.editorHeight,
          minHeight: this.inline ? '80px' : '205px',
          hideModeSwitch: this.inline,
          useCommandShortcut: true,
          usageStatistics: false,
          initialValue: this.content,
          initialEditType: this.editType,
          previewStyle: 'tab',
          language: this.$i18n.locale,
          placeholder: this.$t('input_placeholder'),
          autofocus: !this.inline && this.autofocus,
          events: {
            change: () => {
              const editor = this.editor
              if (editor instanceof Editor && !this.suppressOnChange) {
                this.$emit('update:content', editor.getMarkdown().trim())
              }
            },
            focus: (type) => {
              eventBus.emit('form-input-focused')
              this.$emit('focus', type)
            },
            blur: (type) => this.$emit('blur', type),
          },
        }),
      )
      if (this.inline && this.autofocus) {
        const container = this.editType === 'wysiwyg' ? 'ww' : 'md'
        el
          .querySelector<HTMLElement>(
            `.toastui-editor-${container}-container [contenteditable="true"]`,
          )
          ?.focus({ preventScroll: true })
      }
    },
  },
})
</script>

<style lang="scss" scoped>
.markdown-editor--inline :deep(.toastui-editor-toolbar) {
  display: none;
}

// Inline editing must grow with its content instead of clipping it.
.markdown-editor--inline {
  :deep(.toastui-editor-defaultUI),
  :deep(.toastui-editor-main),
  :deep(.toastui-editor-main-container),
  :deep(.toastui-editor-ww-container),
  :deep(.toastui-editor-ww-container > .toastui-editor) {
    height: auto;
  }

  :deep(.toastui-editor-main-container) {
    position: relative;
  }

  :deep(.toastui-editor-ww-container .toastui-editor-contents) {
    padding: 6px 8px;
    height: auto;
    min-height: 80px;
    max-height: 60vh;
    overflow-y: auto;
  }

  :deep(.toastui-editor-ww-container .ProseMirror > :first-child) {
    margin-top: 0;
  }
}

:deep(.toastui-editor-defaultUI) {
  border-color: var(--cell-borderColor);
  border-radius: 0.5rem;
  overflow: hidden;
}

:deep(.toastui-editor-mode-switch) {
  border-color: var(--cell-borderColor);
  .tab-item {
    border: 1px solid var(--cell-borderColor);
    &.active {
      border-top: 1px solid #fff;
    }
  }
}

:deep(.te-mode-switch-section) {
  height: 25px;
}

:deep(.te-preview) {
  background-color: var(--default-backgroundDarker1Color);
}

:deep(.toastui-editor-contents) {
  font-size: 1rem;
}
</style>
