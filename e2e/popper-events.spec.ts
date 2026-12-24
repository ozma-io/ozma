import { expect, test } from '@playwright/test'
import { createServer } from 'vite'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

// A popper that was never opened must not report `hide`: the calendar turns it
// into `blur`, which closes the table cell editor as soon as it is mounted.
test('popper reports only real visibility changes on mount', async () => {
  const server = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  // The template reads the global animation flag from the document.
  Object.assign(globalThis, {
    document: { documentElement: { getAttribute: () => 'off' } },
  })
  try {
    const { default: popper } = await server.ssrLoadModule(
      '/src/components/common/OzmaPopper.vue',
    )
    const mountEvents = async (props: Record<string, unknown>) => {
      const events: string[] = []
      await renderToString(
        createSSRApp({
          render: () =>
            h(popper, {
              ...props,
              onShow: () => events.push('show'),
              onHide: () => events.push('hide'),
            }),
        }),
      )
      return events
    }

    expect(await mountEvents({})).toEqual([])
    expect(await mountEvents({ forceShow: true })).toEqual(['show'])
  } finally {
    Reflect.deleteProperty(globalThis, 'document')
    await server.close()
  }
})
