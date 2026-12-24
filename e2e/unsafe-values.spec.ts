import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

test('values and links from the database cannot run scripts', async ({
  page,
}) => {
  const harness = await startHarness()
  try {
    await page.goto(harness.url('unsafe-values.html'))
    await page.waitForFunction(() => 'harnessReady' in window)
    const html = await page.evaluate(() =>
      (window as any).formatArray(['<img src=x onerror=alert(1)>']),
    )
    expect(html).toContain('&lt;img')
    expect(html).not.toContain('<img')

    const href = (link: unknown) =>
      page.evaluate((value) => (window as any).linkHref(value), link)
    expect(await href('javascript:alert(1)')).toBeNull()
    expect(await href({ href: ' JavaScript:alert(1)' })).toBeNull()
    expect(await href({ href: 'java\nscript:alert(1)' })).toBeNull()
    expect(await href('data:text/html,<script>1</script>')).toBeNull()
    expect(await href('/views/a/b?x=1')).toBe('/views/a/b?x=1')
    expect(await href('tg://resolve?domain=a')).toBe('tg://resolve?domain=a')
    expect(await href('tel:+123')).toBe('tel:+123')
  } finally {
    await harness.close()
  }
})
