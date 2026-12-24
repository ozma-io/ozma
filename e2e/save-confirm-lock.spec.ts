import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

// A leaked lock keeps auto-save off until the page is reloaded.
test('save confirmations take one auto-save lock and release it on reset', async ({
  page,
}) => {
  const harness = await startHarness()
  try {
    await page.goto(harness.url('save-confirm-lock.html'))
    await page.waitForFunction(() => 'harnessReady' in window)
    const locks = await page.evaluate(async () => {
      const { state, mutations, actions } = (window as any).staging
      const commit = (name: string, params?: unknown) =>
        mutations[name](state, params)
      const context = {
        state,
        commit,
        dispatch: async (name: string, params: unknown) => {
          await Promise.resolve()
          return actions[name](context, params)
        },
      }
      const register = (key: string) =>
        actions.registerSaveConfirm(context, { key, confirm: {} })
      const count = () => Object.keys(state.autoSaveLocks).length

      await Promise.all([register('a'), register('b'), register('c')])
      const registered = count()
      await actions.releaseSaveConfirms(context)
      const released = count()
      await register('a')
      commit('clear')
      return { registered, released, reset: count() }
    })
    expect(locks).toEqual({ registered: 1, released: 0, reset: 0 })
  } finally {
    await harness.close()
  }
})
