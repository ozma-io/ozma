import type { AttributesMap } from '@ozma-io/ozmadb-js/client'

export const inlineFormKey = Symbol('inlineForm')

export const inlineFormHeaderTarget = (scope: string): string =>
  `inline-form-header-${scope}`

export const editorialRecordLayout = (
  attributes: AttributesMap | undefined,
): 'wide' | 'compact' | null => {
  const layout = attributes?.['editorial_record_layout']
  return layout === 'wide' || layout === 'compact' ? layout : null
}

export interface IInlineForm {
  enabled(): boolean
  editing(): boolean
  doubleTap(): boolean
  singleClick(): boolean
  isActive(field: string): boolean
  open(field: string, finalize: () => boolean): void
  close(field: string): void
}
