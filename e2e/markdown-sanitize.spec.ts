import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

// The Markdown editor sanitizes HTML with DOMPurify, which is resolved to 3.x
// to fix GHSA-hrxw-jjj6-2g2j. It must still render Markdown and safe HTML and
// strip event handlers.
test('the Markdown viewer renders and sanitizes HTML', async ({ page }) => {
  const harness = await startHarness()
  try {
    await page.goto(harness.url('markdown-sanitize.html'))
    await page.waitForFunction(() => 'harnessReady' in window)

    await expect(page.locator('#viewer h1')).toHaveText('Title')
    await expect(page.locator('#viewer strong')).toHaveText('bold')
    await expect(page.locator('#viewer #kept')).toHaveText('html')
    await expect(page.locator('#viewer #img')).toHaveCount(1)
    expect(
      await page.locator('#viewer #img').getAttribute('onerror'),
    ).toBeNull()
    expect(await page.evaluate(() => (window as any).alerted)).toBe(false)
  } finally {
    await harness.close()
  }
})
