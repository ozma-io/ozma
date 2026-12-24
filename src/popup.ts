// Попап с данными и выбором из ответа действия (`return { popup: {...} }`).
// Без зависимостей от приложения: ссылки разбирает переданная функция.

export interface IPopupField {
  label: string
  value: string
}

export interface IPopupChoice<L> {
  label: string
  hint?: string
  variant: string
  link: L
}

export interface IPopupSection<L> {
  title?: string
  items: IPopupChoice<L>[]
}

export interface IPopup<L> {
  title: string
  subtitle?: string
  fields: IPopupField[]
  sections: IPopupSection<L>[]
  empty?: string
  buttons: IPopupChoice<L>[]
}

const isObject = (raw: unknown): raw is Record<string, unknown> =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw)

const text = (raw: unknown): string | undefined => {
  if (typeof raw === 'string') return raw.trim() === '' ? undefined : raw
  if (typeof raw === 'number' || typeof raw === 'boolean') return String(raw)
  return undefined
}

const list = (raw: unknown): unknown[] => (Array.isArray(raw) ? raw : [])

const attrToChoice = <L>(
  raw: unknown,
  parseLink: (value: unknown) => L | null,
  defaultVariant: string,
): IPopupChoice<L> | null => {
  if (!isObject(raw)) return null
  const label = text(raw.label)
  const link = parseLink(raw.link)
  if (label === undefined || link === null) return null
  const hint = text(raw.hint)
  return {
    label,
    ...(hint !== undefined ? { hint } : {}),
    variant: text(raw.variant) ?? defaultVariant,
    link,
  }
}

const choices = <L>(
  raw: unknown,
  parseLink: (value: unknown) => L | null,
  defaultVariant: string,
): IPopupChoice<L>[] =>
  list(raw).flatMap((item) => {
    const choice = attrToChoice(item, parseLink, defaultVariant)
    return choice === null ? [] : [choice]
  })

export const attrToPopup = <L>(
  raw: unknown,
  parseLink: (value: unknown) => L | null,
): IPopup<L> | null => {
  if (!isObject(raw)) return null
  const title = text(raw.title)
  if (title === undefined) return null

  const fields = list(raw.fields).flatMap((field) => {
    if (!isObject(field)) return []
    const label = text(field.label)
    const value = text(field.value)
    return label === undefined || value === undefined ? [] : [{ label, value }]
  })

  const sections = list(raw.sections).flatMap((section) => {
    if (!isObject(section)) return []
    const items = choices(section.items, parseLink, 'outline-primary')
    if (items.length === 0) return []
    const sectionTitle = text(section.title)
    return [
      { ...(sectionTitle !== undefined ? { title: sectionTitle } : {}), items },
    ]
  })

  const subtitle = text(raw.subtitle)
  const empty = text(raw.empty)
  return {
    title,
    ...(subtitle !== undefined ? { subtitle } : {}),
    fields,
    sections,
    ...(empty !== undefined ? { empty } : {}),
    buttons: choices(raw.buttons, parseLink, 'secondary'),
  }
}
