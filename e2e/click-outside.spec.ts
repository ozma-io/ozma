import { expect, test, type Page } from '@playwright/test'
import { startHarness } from './harness/server'

let harness: Awaited<ReturnType<typeof startHarness>>

test.beforeAll(async () => {
  harness = await startHarness()
})

test.afterAll(async () => {
  await harness.close()
})

async function openPage(page: Page) {
  await page.goto(harness.url('click-outside.html'))
  await page.waitForFunction(() => 'harnessReady' in window)
}

const state = (page: Page) =>
  page.evaluate(() => ({
    open: (window as any).isOpen() as boolean,
    outsideClicks: (window as any).outsideClicks as number,
  }))

// The second click of a double click on a table cell mounts the cell editor.
// That same click must not count as a click outside the editor.
test('the click that opens an element does not close it', async ({ page }) => {
  await openPage(page)
  await page.dblclick('#cell')
  expect(await state(page)).toEqual({ open: true, outsideClicks: 0 })

  await page.click('#input')
  expect(await state(page)).toEqual({ open: true, outsideClicks: 0 })

  await page.click('#elsewhere')
  expect(await state(page)).toEqual({ open: false, outsideClicks: 1 })
})

test('a selection dragged out of the element does not close it', async ({
  page,
}) => {
  await openPage(page)
  await page.evaluate(() => (window as any).openEditor())
  await page.locator('#editor').waitFor()

  const input = (await page.locator('#input').boundingBox())!
  const outside = (await page.locator('#elsewhere').boundingBox())!
  await page.mouse.move(input.x + 5, input.y + 5)
  await page.mouse.down()
  await page.mouse.move(outside.x + 5, outside.y + 5)
  await page.mouse.up()
  expect(await state(page)).toEqual({ open: true, outsideClicks: 0 })
})

test('a click from the keyboard outside closes the element', async ({
  page,
}) => {
  await openPage(page)
  await page.evaluate(() => (window as any).openEditor())
  await page.locator('#editor').waitFor()

  await page.focus('#elsewhere')
  await page.keyboard.press('Enter')
  expect(await state(page)).toEqual({ open: false, outsideClicks: 1 })
})
