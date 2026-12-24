export type StatusTone =
  | 'success'
  | 'teal'
  | 'warning'
  | 'danger'
  | 'info'
  | 'purple'
  | 'violet'
  | 'clay'
  | 'neutral'

const tones = new Set<string>([
  'success',
  'teal',
  'warning',
  'danger',
  'info',
  'purple',
  'violet',
  'clay',
  'neutral',
])

export function statusToneFromAttribute(value: unknown): StatusTone | null {
  return typeof value === 'string' && tones.has(value)
    ? (value as StatusTone)
    : null
}
