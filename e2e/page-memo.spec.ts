import { expect, test } from '@playwright/test'
import { createServer } from 'vite'

test('row data is shared inside a page, but not forever', async () => {
  const server = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  const now = Date.now
  try {
    const { clearPageMemo, dedupedInPage, pageMemoTtl } =
      await server.ssrLoadModule('/src/session_cache.ts')
    let loads = 0
    const get = () => dedupedInPage('key', async () => ++loads)

    expect(await Promise.all([get(), get()])).toEqual([1, 1])
    clearPageMemo()
    expect(await get()).toBe(2)

    Date.now = () => now() + pageMemoTtl
    expect(await get()).toBe(3)
  } finally {
    Date.now = now
    await server.close()
  }
})
