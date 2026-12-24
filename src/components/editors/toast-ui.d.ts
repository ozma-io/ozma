// Toast UI 3.2 does not expose its type declarations through package exports.
declare module '@toast-ui/editor' {
  type EditorMode = 'markdown' | 'wysiwyg'

  interface ViewerOptions {
    el: HTMLElement
    initialValue: string
    usageStatistics: boolean
  }

  interface EditorOptions extends ViewerOptions {
    height: string
    minHeight: string
    hideModeSwitch?: boolean
    useCommandShortcut: boolean
    initialEditType: EditorMode
    previewStyle: 'tab'
    language: string
    placeholder: string
    autofocus: boolean
    events: {
      change(): void
      focus(mode: EditorMode): void
      blur(mode: EditorMode): void
    }
  }

  export interface Viewer {
    setMarkdown(content: string): void
    destroy(): void
  }

  export default class Editor {
    constructor(options: EditorOptions)
    static factory(options: ViewerOptions & { viewer: true }): Viewer
    getMarkdown(): string
    setMarkdown(content: string, cursorToEnd?: boolean): void
    setHeight(height: string): void
    destroy(): void
  }
}
