import { expect, test } from '@playwright/test'
import type { Button } from '../src/components/buttons/buttons'
import { fittedButtonWidth } from '../src/components/views/table/button_width'

test('fits visible button labels without measuring action JSON', () => {
  const measure = (text: string) => text.length * 10
  const translate = (caption: unknown) => String(caption)
  const button = (caption: string, icon?: string): Button => ({
    type: 'other', caption, icon, variant: { type: 'existing', className: 'light' },
  })
  expect(fittedButtonWidth([], translate, measure, 10, 24)).toBe(0)
  expect(fittedButtonWidth([button('Привет')], translate, measure, 10, 24)).toBe(94)
  expect(fittedButtonWidth([
    button('Привет'), button('Мир', 'done'),
  ], translate, measure, 10, 24)).toBe(166)
})
