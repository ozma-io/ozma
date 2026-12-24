import type { Button } from '@/components/buttons/buttons'
import type { UserString } from '@/state/translations'

export function fittedButtonWidth(
  buttons: Button[],
  translate: (caption: UserString) => string,
  measure: (text: string) => number,
  buttonPadding: number,
  cellPadding: number,
): number {
  if (buttons.length === 0) return 0
  let width = cellPadding + (buttons.length - 1) * 8
  for (const button of buttons) {
    const caption = button.caption ? translate(button.caption) : ''
    const labelWidth = caption ? measure(caption) : 0
    const iconWidth = button.icon ? 24 : 0
    const groupWidth = caption && button.type === 'button-group' ? 16 : 0
    width += labelWidth + iconWidth + groupWidth + buttonPadding
  }
  return width
}
