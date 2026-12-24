import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

// Iframe controls get their value through postMessage. Vue 3 keeps the value
// in a reactive Proxy, which structured clone cannot copy, so postMessage threw
// and the iframe markup never received the value.
test('an iframe control receives its value', async ({ page }) => {
  const harness = await startHarness()
  const consoleErrors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })
  page.on('pageerror', (error) => consoleErrors.push(error.message))
  try {
    await page.goto(harness.url('embedded-value.html'))
    await page.waitForFunction(() => 'harnessReady' in window)
    const frame = page.frameLocator('iframe').owner()
    await frame.waitFor()
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              (document.querySelector('iframe')!.contentWindow as any)
                ?.received ?? null,
          ),
        { timeout: 5000 },
      )
      .toEqual({ id: 12752, phone: '+7 (900) 123-45-67' })
    expect(consoleErrors).toEqual([])
  } finally {
    await harness.close()
  }
})
