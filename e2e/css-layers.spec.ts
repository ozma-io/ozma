import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

// Tailwind utilities must win over the CSS reset. When the reset was not in a
// layer, every `oz:` class without `!` was reset away, so dialogs were not
// fixed to the viewport and opened under modal windows.
test('utility classes override the CSS reset', async ({ page }) => {
  const harness = await startHarness()
  try {
    await page.goto(harness.url('css-layers.html'))
    await page.waitForFunction(() => 'harnessReady' in window)
    const style = (id: string, property: string) =>
      page.evaluate(
        ([id, property]) =>
          getComputedStyle(document.getElementById(id)!).getPropertyValue(
            property,
          ),
        [id, property],
      )

    expect(await style('fixed', 'position')).toBe('fixed')
    expect(await style('fixed', 'top')).toBe('0px')
    expect(await style('contents', 'display')).toBe('contents')
    // The reset itself still applies where no utility is set.
    expect(await style('plain', 'margin-top')).toBe('0px')
  } finally {
    await harness.close()
  }
})
