import type { AttributesMap } from '@ozma-io/ozmadb-js/client'
import type { IThemeRef } from '@/utils_colors'

export const lightEditorialTheme = 'light-glass-editorial'
export const darkEditorialTheme = 'dark-glass-editorial'

export const isEditorialTheme = (themeRef: IThemeRef | null): boolean => {
  const name = themeRef?.name
  return name === lightEditorialTheme || name === darkEditorialTheme
}

export const isEditorialStudio = (themeRef: IThemeRef | null): boolean =>
  isEditorialTheme(themeRef) && themeRef?.appearance === 'studio'

export const isEditorialFeaturedList = (
  themeRef: IThemeRef | null,
  attributes: AttributesMap | undefined,
): boolean =>
  isEditorialTheme(themeRef) && attributes?.['editorial_featured_list'] === true

export const editorialTableColumnsTarget = (scope: string): string =>
  `editorial-table-columns-${scope}`

export const parseTableTitle = (value: string) => {
  const suffix = /\s*\(([0-9\s]*)\)\s*$/u.exec(value)
  const digits = suffix?.[1].replace(/\s/gu, '')
  return {
    title: suffix ? value.slice(0, suffix.index) : value,
    count: digits ? Number(digits) : null,
  }
}

export const isGlass2Theme = (themeRef: IThemeRef | null): boolean => {
  const name = themeRef?.name
  return (
    name === 'dark-glass' ||
    name === 'light-glass-cool' ||
    name === 'light-glass-warm' ||
    isEditorialTheme(themeRef)
  )
}
