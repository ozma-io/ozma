import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { brotliCompress, constants, gzip } from 'node:zlib'
import vue from '@vitejs/plugin-vue'
import vueI18n from '@intlify/unplugin-vue-i18n/vite'
import tailwindcss from '@tailwindcss/vite'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig, type Plugin } from 'vite'

const compressBrotli = promisify(brotliCompress)
const compressGzip = promisify(gzip)
const defaults = {
  __API_AUTH_URL__: 'undefined',
  __AUTH_CLIENT_ID__: 'undefined',
  __DISABLE_AUTH__: false,
  __DEVELOPMENT_MODE__: false,
  __DOCUMENT_GENERATOR_URL__: 'undefined',
  __INVITES_SERVICE_URL__: 'undefined',
}

function embeddedBundle(): Plugin {
  return {
    name: 'ozma-embedded-bundle',
    apply: 'build',
    async generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'ozma-embedded.min.js',
        source: await readFile(
          new URL(import.meta.resolve('@ozma-io/ozma-embedded/embedded')),
        ),
      })
    },
  }
}

function precompressedAssets(): Plugin {
  return {
    name: 'ozma-precompressed-assets',
    apply: 'build',
    generateBundle: {
      order: 'post',
      async handler(_options, bundle) {
        for (const item of Object.values(bundle)) {
          if (
            !/\.(?:js|mjs|css|html|svg|json|txt|map|wasm)$/.test(item.fileName)
          ) {
            continue
          }

          const source = Buffer.from(
            item.type === 'chunk' ? item.code : item.source,
          )
          if (source.length < 1024) {
            continue
          }

          const [brotli, gzip] = await Promise.all([
            compressBrotli(source, {
              params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
            }),
            compressGzip(source, { level: 9 }),
          ])
          for (const [extension, compressed] of [
            ['br', brotli],
            ['gz', gzip],
          ] as const) {
            if (compressed.length / source.length <= 0.9) {
              this.emitFile({
                type: 'asset',
                fileName: `${item.fileName}.${extension}`,
                source: compressed,
              })
            }
          }
        }
      },
    },
  }
}

function buildConfig(values: Record<string, string | boolean>): Plugin {
  const id = 'virtual:ozma-config'
  return {
    name: 'ozma-build-config',
    resolveId(source) {
      if (source === id) {
        return `\0${id}`
      }
    },
    load(source) {
      if (source === `\0${id}`) {
        return Object.entries(values)
          .map(([name, value]) => `export const ${name} = ${value}`)
          .join('\n')
      }
    },
  }
}

export default defineConfig(async ({ command }) => {
  const configName =
    process.env.CONFIG ||
    process.env.NODE_ENV ||
    (command === 'build' ? 'production' : 'development')
  const config = JSON.parse(
    await readFile(
      new URL(`./config/${configName}.json`, import.meta.url),
      'utf8',
    ),
  )

  return {
    plugins: [
      vue(),
      vueI18n({ compositionOnly: false, fullInstall: true }),
      tailwindcss(),
      buildConfig({ ...defaults, ...config }),
      embeddedBundle(),
      precompressedAssets(),
      ...(process.env.ANALYZE ? [visualizer()] : []),
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: '@use "sass:math"; @import "@/styles/mixins.scss";',
          quietDeps: true,
        },
      },
    },
    build: {
      assetsDir: 'static',
      assetsInlineLimit: (path) =>
        /\.(?:woff2?|ttf|otf|eot)$/.test(path) ? false : undefined,
      outDir: process.env.OUTDIR || 'dist',
    },
  }
})
