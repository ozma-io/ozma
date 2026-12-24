import { fileURLToPath } from 'node:url'
import { createServer, type Plugin, type ViteDevServer } from 'vite'

const mainStub = fileURLToPath(new URL('main-stub.ts', import.meta.url))

// Modules that import the app's store from src/main.ts get a stub instead.
const stubMain: Plugin = {
  name: 'harness-main-stub',
  enforce: 'pre',
  resolveId(source) {
    // Vite resolves the `@` alias before this plugin runs.
    if (/\/src\/main(\.ts)?$/.test(source)) return mainStub
  },
}

// Serves the pages in e2e/harness with the project's own Vite config, so a
// test can mount real components and styles from src in a real browser.
export async function startHarness(): Promise<{
  url: (page: string) => string
  close: () => Promise<void>
}> {
  const server: ViteDevServer = await createServer({
    logLevel: 'error',
    plugins: [stubMain],
    server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false },
    // Pre-bundle only what the harness pages import, not the whole app.
    optimizeDeps: { entries: ['e2e/harness/*.html'] },
  })
  await server.listen()
  const base = server.resolvedUrls?.local[0]
  if (!base) throw new Error('The harness server has no local URL')
  return {
    url: (page) => new URL(`e2e/harness/${page}`, base).href,
    close: () => server.close(),
  }
}
