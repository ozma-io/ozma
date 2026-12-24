import type { AttributesMap } from '@ozma-io/ozmadb-js/client'
import { rawToUserString } from '@/state/translations'
import type { UserString } from '@/state/translations'
import type { ICombinedUserViewAny } from '@/user_views/combined'

export interface IFormMode {
  value: string
  caption: UserString
}

type FormModeView = Pick<
  ICombinedUserViewAny,
  'attributes' | 'args' | 'argumentsMap'
>

const formModeArgument = (view: FormModeView) => {
  const name = view.attributes['form_mode_argument']
  if (typeof name !== 'string') return null
  const info = view.argumentsMap[name]
  if (!info || !['enum', 'string'].includes(info.argType.type)) return null
  return { name, defaultValue: info.defaultValue }
}

export const currentFormMode = (view: FormModeView): string | null => {
  const argument = formModeArgument(view)
  if (argument === null) return null
  const value = view.args.args?.[argument.name] ?? argument.defaultValue
  return typeof value === 'string' ? value : null
}

export const formModeAttributes = (
  attributes: AttributesMap | undefined,
  mode: string | null,
): AttributesMap | undefined => {
  const overrides = attributes?.['form_mode_overrides']
  if (mode === null || !overrides || typeof overrides !== 'object') {
    return attributes
  }
  const values = (overrides as Record<string, unknown>)[mode]
  return values && typeof values === 'object' && !Array.isArray(values)
    ? { ...attributes, ...(values as AttributesMap) }
    : attributes
}

export const formModes = (
  view: ICombinedUserViewAny,
): { argument: string; current: unknown; modes: IFormMode[] } | null => {
  const argument = formModeArgument(view)
  const items = view.attributes['form_modes']
  if (view.args.args === null || argument === null || !Array.isArray(items)) {
    return null
  }

  const modes = new Map<string, IFormMode>()
  for (const item of items) {
    if (item === null || typeof item !== 'object') continue
    const value: unknown = item.value
    const caption = rawToUserString(item.caption)
    if (typeof value === 'string' && value.trim() && caption !== null) {
      modes.set(value, { value, caption })
    }
  }

  if (modes.size < 2) return null
  return {
    argument: argument.name,
    current: view.args.args[argument.name] ?? argument.defaultValue,
    modes: [...modes.values()],
  }
}
