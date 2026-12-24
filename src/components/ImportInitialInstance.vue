<i18n>
    {
        "en": {
            "import_message": "Hi, this database doesn't have a main view yet. Do you want to import our admin panel?",
            "import_button": "Import"
        },
        "ru": {
            "import_message": "Привет, у этой базы ещё нет главного отображения. Хотите импортировать нашу панель администрирования?",
            "import_button": "Импортировать"
        }
    }
</i18n>

<template>
  <UiContainer v-if="!inProgress">
    <UiRow class="oz:mt-4! oz:mb-4!">
      <UiCol>
        <h5>{{ $t('import_message') }}</h5>
      </UiCol>
    </UiRow>
    <UiRow>
      <UiCol>
        <UiButton @click="importInitialInstance">{{
          $t('import_button')
        }}</UiButton>
      </UiCol>
    </UiRow>
  </UiContainer>

  <LoadingIndicator v-else wide />
</template>

<script lang="ts">
import { toNative, Vue, Component } from 'vue-facing-decorator'
import type FunDBAPI from '@ozma-io/ozmadb-js/client'
import type { ITransaction, IViewExprResult } from '@ozma-io/ozmadb-js/client'
import { Action, namespace } from '@/state/decorators'

import type { ICallApi } from '@/state/auth'
import LoadingIndicator from '@/components/LoadingIndicator.vue'
import { ErrorKey } from '@/state/errors'
import { snapshotColorThemes, reinjectMissingColorThemes } from '@/utils_colors'

const errors = namespace('errors')

const initialInstance = 'https://x-admin.api.ozma.org'

// Project defaults for `funapp.settings`: the global font size and the
// userview header geometry (title size and vertical paddings, in pixels).
const defaultSettings: Record<string, string> = {
  font_size: '14',
  header_title_font_size: '20',
  header_padding_top: '10',
  header_padding_bottom: '4',
}

@Component({ components: { LoadingIndicator } })
export class ImportInitialInstance extends Vue {
  @Action('callApi') callApi!: ICallApi
  @Action('reload') reload!: () => Promise<void>
  @errors.Mutation('pushError') pushError!: ({
    key,
    error,
  }: {
    key: ErrorKey
    error: string
  }) => void

  inProgress = false

  async importInitialInstance() {
    this.inProgress = true
    try {
      // First, fetch a dump of the initial instance.
      const dumpResponse = await fetch(
        `${initialInstance}/layouts?skip_preloaded=true`,
      )
      if (dumpResponse.status !== 200) {
        throw new Error(
          `Failed to fetch initial instance dump: ${dumpResponse.statusText}`,
        )
      }
      const dump = await dumpResponse.blob()

      // Restoring the dump recreates the funapp schema and drops its color
      // themes — snapshot them first, then re-inject whatever the dump didn't
      // bring back so seeded themes (e.g. the glass ones) survive the import.
      const themesSnapshot = await snapshotColorThemes()

      await this.callApi({
        func: (api) => api.restoreSchemas(dump),
      })

      await reinjectMissingColorThemes(themesSnapshot)

      // The restore wipes funapp.settings; put the project defaults back so a
      // freshly-imported instance isn't 16px with an untuned header.
      await this.ensureDefaultSettings()

      await this.reload()
      // Now, upload it to our instance.
    } catch (e) {
      this.pushError({ key: 'import_initial_instance', error: String(e) })
    } finally {
      this.inProgress = false
    }
  }

  // Force the project defaults into funapp.settings.
  // Best-effort: a failure just leaves the frontend fallbacks in place.
  private async ensureDefaultSettings() {
    const entity = { schema: 'funapp', name: 'settings' }
    try {
      const res = (await this.callApi({
        func: (api: FunDBAPI) =>
          api.getAnonymousUserView('select id, name from funapp.settings'),
      })) as IViewExprResult
      const idCol = res.info.columns.findIndex((c) => c.name === 'id')
      const nameCol = res.info.columns.findIndex((c) => c.name === 'name')
      const existingIds = new Map<string, number>(
        res.result.rows.map((row) => [
          row.values[nameCol].value as string,
          row.values[idCol].value as number,
        ]),
      )

      const operations: ITransaction['operations'] = Object.entries(
        defaultSettings,
      ).map(([name, value]) => {
        const id = existingIds.get(name)
        return id === undefined
          ? { type: 'insert', entity, fields: { name, value } }
          : { type: 'update', entity, id, fields: { value } }
      })

      await this.callApi({
        func: (api: FunDBAPI) => api.runTransaction({ operations }),
      })
    } catch {
      // Ignore — non-critical.
    }
  }
}

export default toNative(ImportInitialInstance)
</script>
