import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

// FormControl takes an auto-save lock on each `focus` and releases one on
// `blur`. When Textarea did not declare `focus`, the parent's listener also
// reached the inner textarea, so one focus produced two events and two locks,
// and auto-save stayed off until the page was reloaded.
test('focusing a cell textarea emits focus once', async ({ page }) => {
  const harness = await startHarness()
  try {
    await page.goto(harness.url('textarea-focus.html'))
    await page.waitForFunction(() => 'harnessReady' in window)
    await page.focus('textarea')
    expect(await page.evaluate(() => (window as any).focusEvents)).toBe(1)
  } finally {
    await harness.close()
  }
})
