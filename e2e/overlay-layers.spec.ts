import { expect, test } from '@playwright/test'
import { createServer } from 'vite'

// The page save button saves changes made in modal windows too. It is placed
// right above the topmost modal window, so it must stay clickable over that
// window and below dialogs and poppers opened after it.
test('save button fits between a modal window and later overlays', async () => {
  const server = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  try {
    const layers = await server.ssrLoadModule(
      '/src/components/modal/overlayLayers.ts',
    )
    expect(layers.topWindowZIndex.value).toBeNull()

    const window = layers.createOverlayLayer(undefined, { window: true })
    const windowZIndex = layers.openOverlayLayer(window)
    const saveZIndex = layers.topWindowZIndex.value + 1
    expect(saveZIndex).toBeGreaterThan(windowZIndex)

    const dialog = layers.createOverlayLayer(window)
    expect(layers.openOverlayLayer(dialog)).toBeGreaterThan(saveZIndex)
    expect(layers.topWindowZIndex.value).toBe(windowZIndex)

    const nested = layers.createOverlayLayer(dialog, { window: true })
    expect(layers.openOverlayLayer(nested)).toBe(layers.topWindowZIndex.value)

    layers.closeOverlayLayer(nested)
    layers.closeOverlayLayer(dialog)
    layers.closeOverlayLayer(window)
    expect(layers.topWindowZIndex.value).toBeNull()
  } finally {
    await server.close()
  }
})
