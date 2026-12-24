import { expect, test } from '@playwright/test'
import { createServer } from 'vite'

// A control must never leave an auto-save lock behind: one leaked lock keeps
// auto-save off until the page is reloaded.
test('a control holds one auto-save lock and always releases it', async () => {
  const server = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  try {
    const { AutoSaveLockHolder } = await server.ssrLoadModule(
      '/src/state/auto_save_lock.ts',
    )
    const held = new Set<number>()
    let next = 0
    const add = async () => {
      await Promise.resolve()
      held.add(next)
      return next++
    }
    const remove = (lock: number) => held.delete(lock)
    const settle = () => new Promise((resolve) => setTimeout(resolve))

    // Two focus events in a row, then a blur.
    const holder = new AutoSaveLockHolder()
    void holder.acquire(add)
    void holder.acquire(add)
    holder.release(remove)
    await settle()
    expect([...held]).toEqual([])

    // A blur that comes before the lock does.
    void holder.acquire(add)
    holder.release(remove)
    await settle()
    expect([...held]).toEqual([])

    // Focus again after a release takes a new lock.
    expect(await holder.acquire(add)).toBe(2)
    expect([...held]).toEqual([2])
    holder.release(remove)
    await settle()
    expect([...held]).toEqual([])
  } finally {
    await server.close()
  }
})
