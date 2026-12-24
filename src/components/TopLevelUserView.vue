<i18n>
    {
        "en": {
            "new_entry": "New entry",
            "pending_changes": "Saving",
            "loading": "Now loading",
            "save": "Save (Ctrl+S)",
            "saved": "All changes saved",
            "auto_save_disabled": "Auto-save disabled. Data will be saved on manual save or on jump to different user view.",
            "show_errors": "Show errors",
            "clear_changes": "Reset changes after last save",
            "clear_changes_confirm": "Reset changes after last save?",
            "clear_changes_ok": "Clear",
            "cancel": "Cancel",
            "settings_error": "Failed to fetch settings: {msg}",
            "select_user_view_error": "Failed to select an entry: {msg}",
            "base_user_view_error": "Failed to perform an operation: {msg}",
            "error": "Error",
            "development_mode_indicator": "Development mode is on"
        },
        "ru": {
            "new_entry": "Новая запись",
            "pending_changes": "Сохраняется",
            "loading": "Загрузка данных",
            "save": "Сохранить (Ctrl+S)",
            "saved": "Все изменения сохранены",
            "auto_save_disabled": "Автосохранение отключено. Данные сохранятся при ручном сохранении или при переходе на другое представление.",
            "show_errors": "Показать ошибки",
            "clear_changes": "Сбросить все изменения",
            "clear_changes_confirm": "Сбросить все изменения с последнего сохранения?",
            "clear_changes_ok": "Сбросить",
            "cancel": "Отмена",
            "settings_error": "Ошибка получения настроек: {msg}",
            "select_user_view_error": "Ошибка выбора записи: {msg}",
            "base_user_view_error": "Ошибка выполнения операции: {msg}",
            "error": "Ошибка",
            "development_mode_indicator": "Включён режим разработки"
        },
        "es": {
            "new_entry": "La nueva entrada",
            "pending_changes": "La grabación",
            "loading": "Ahora está cargando",
            "save": "Guarder (Ctrl+S)",
            "saved": "Todos los cambios estuvieron guardados",
            "auto_save_disabled": "El guardado automático desactivado. Los datos se guardarán en el guardado manual o en el salto a una vista de usuario diferente",
            "show_errors": "Mostrar los  errores",
            "clear_changes": "Restablecer los cambios después del último guardado",
            "clear_changes_confirm": "¿Restablecer los cambios después del último guardado?",
            "clear_changes_ok": "Eliminar",
            "cancel": "Cancelar",
            "settings_error": "El error al recuperar la configuración: {msg}",
            "select_user_view_error": "El error al seleccionar una entrada: {msg}",
            "base_user_view_error": "El error al realizar una operación: {msg}",
            "error": "El error",
            "development_mode_indicator": "El modo de desarrollo está activado"
        }
    }
</i18n>

<template>
  <div class="main-div">
    <template v-if="query !== null">
      <ModalUserView
        v-for="window in query.windows"
        ref="modalUserViews"
        :key="window.key"
        is-root
        :view="window.query"
        :query-window-key="window.key"
        :record-queue="window.recordQueue"
        :autofocus="query.selectedWindow === window.key"
        :saving-record="savingInProgress || Boolean(autoSaveInProgress)"
        @close="closeWindow(window.key)"
        @goto-previous="goBack(window.key)"
        @go-back="$router.back()"
        @goto="push({ ...$event, key: window.key })"
        @save="saveView"
      />
    </template>

    <BrandBar v-if="showBrandBar" @goto="push({ ...$event, key: null })" />

    <div
      class="userview-upper-div"
      :class="{
        'editorial-table-page': useEditorialTablePage,
        'editorial-menu-page': useEditorialMenuPage,
        'editorial-students-list': useEditorialStudentsList,
      }"
    >
      <HeaderPanel
        class="header-panel"
        type="root"
        :record-view="isFormView"
        :create-record="query?.root.args.args === null"
        :saving-record="savingInProgress || Boolean(autoSaveInProgress)"
        :table-view="isTableView"
        :menu-view="isMenuView"
        inline-form-scope="root"
        :students-list="useEditorialStudentsList"
        :title="titleOrNewEntry ?? undefined"
        :buttons="buttons"
        :is-enable-filter="enableFilter"
        :filter-string="query?.root.search ?? ''"
        :argumentEditorProps="argumentEditorProps"
        :is-loading="uvLoading"
        :icon="viewIcon"
        :description="description ?? undefined"
        :record-count="rowCount"
        @update:filter-string="replaceSearch({ key: null, search: $event })"
        @goto="push({ ...$event, key: null })"
        @save="saveView"
      >
        <template #left-slot>
          <ButtonsPanel
            :buttons="navigationButtons"
            @goto="push({ ...$event, key: null })"
          />
        </template>

        <template #right-slot>
          <div v-if="!showBrandBar" class="profile-button-wrapper">
            <ProfileButton />
          </div>
        </template>
      </HeaderPanel>

      <AlertBanner />

      <div
        :class="['userview-div', { 'userview-div--iframe-only': iframeOnly }]"
      >
        <UserView
          v-if="query"
          ref="userViewRef"
          is-root
          is-top-level
          in-container
          :args="query.root.args"
          :filter="filterWords"
          :default-values="query.root.defaultValues"
          scope="root"
          @goto="push({ ...$event, key: null })"
          @goto-previous="goBack(null)"
          @update:buttons="buttons = $event"
          @update:enable-filter="enableFilter = $event"
          @update:body-style="userViewStyle = $event"
          @update:title="title = $event"
          @update:description="description = $event"
          @update:url="url = $event"
          @update:is-loading="uvLoading = $event"
          @update:iframe-only="iframeOnly = $event"
          @update:is-form-view="isFormView = $event"
          @update:is-table-view="isTableView = $event"
          @update:is-menu-view="isMenuView = $event"
          @update:current-page="replacePage({ key: null, page: $event })"
          @update:icon="viewIcon = $event"
          @update:row-count="rowCount = $event"
          @update:argument-editor-props="argumentEditorProps = $event"
        />
      </div>
    </div>
    <div
      :class="[
        'save-cluster',
        {
          'is-mobile': $isMobile,
        },
      ]"
      :style="saveClusterStyle"
    >
      <transition name="fade-2">
        <button
          v-if="canClearUnsavedChanges"
          v-tooltip.hover.d1000.right.noninteractive="{
            title: $t('clear_changes').toString(),
            disabled: $isMobile,
          }"
          class="save-cluster-button reset-changes-button"
          @click="resetChanges"
        >
          <AppIcon class="md-36" name="restart_alt" />
        </button>
      </transition>

      <transition name="fade-2">
        <button
          v-if="errors.length > 0"
          v-tooltip.hover.d1000.right.noninteractive="{
            title: $t('show_errors').toString(),
            disabled: $isMobile,
          }"
          class="save-cluster-button show-errors-button"
          @click="makeErrorToast"
        >
          <AppIcon class="md-36" name="help_outline" />
        </button>
      </transition>

      <transition name="fade-2" mode="out-in">
        <div
          v-if="(autoSaveInProgress || savingInProgress) && errors.length === 0"
          class="save-cluster-button saving-indicator"
        >
          <div class="ui-spinner saving-indicator-spinner" />
        </div>
        <div v-else-if="isLoading" class="ui-spinner loading-spinner" />
        <div v-else-if="!changes.isEmpty">
          <button
            v-tooltip.hover.d1000.right.noninteractive="{
              title: $t('save').toString(),
              disabled: $isMobile,
            }"
            class="save-cluster-button save-button save"
            @click.capture.stop="saveView"
          >
            <AppIcon class="md-36" name="save" />
          </button>
        </div>
      </transition>

      <div
        v-if="allowBusinessMode && !settingsPending && developmentModeEnabled"
        v-tooltip.hover.d1000.right.noninteractive="{
          title: $t('development_mode_indicator').toString(),
        }"
        class="development-mode-indicator"
      >
        <AppIcon class="md-36" name="developer_mode" />
      </div>
    </div>
    <QRCodeScannerModal
      ref="scanner"
      multi-scan
      :link="currentQRCodeLink"
      @before-handler="currentQRCodeLink = null"
    />
  </div>
</template>

<script lang="ts">
import type { RouteLocationNormalizedLoaded as Route } from 'vue-router'
import { toNative, Component, Vue, Watch } from 'vue-facing-decorator'
import { confirm, hideToast, toast } from '@/components/ui/overlays/services'
import { eventBus } from '@/eventBus'
import { namespace } from '@/state/decorators'

import { setHeadTitle, setHeadMeta } from '@/elements'
import { ErrorKey } from '@/state/errors'
import {
  CombinedTransactionResult,
  CurrentChanges,
  ISubmitResult,
  ScopeName,
} from '@/state/staging_changes'
import ModalUserView from '@/components/ModalUserView.vue'
import type UserView from '@/components/UserView.vue'
import ProgressBar from '@/components/ProgressBar.vue'
import { CurrentAuth, INoAuth } from '@/state/auth'
import {
  IQuery,
  ICurrentQueryHistory,
  QueryKey,
  QueryWindowKey,
} from '@/state/query'
import { convertToWords, homeLink } from '@/utils'
import { interfaceButtonVariant } from '@/utils_colors'
import { Link } from '@/links'
import type { Button } from '@/components/buttons/buttons'
import HeaderPanel from '@/components/panels/HeaderPanel.vue'
import { CurrentSettings, DisplayMode } from '@/state/settings'
import QRCodeScannerModal from './qrcode/QRCodeScannerModal.vue'
import { UserString } from '@/state/translations'
import { IArgumentEditorProps } from './ArgumentEditor.vue'
import ProfileButton from './ProfileButton.vue'
import { topWindowZIndex } from './modal/overlayLayers'
import AlertBanner from './AlertBanner.vue'
import BrandBar from './BrandBar.vue'
import {
  isEditorialFeaturedList,
  isEditorialTheme,
  isGlass2Theme,
} from '@/utils/glass2'
import type { IThemeRef } from '@/utils_colors'

const auth = namespace('auth')
const staging = namespace('staging')
const settings = namespace('settings')
const query = namespace('query')
const errors = namespace('errors')

@Component({
  components: {
    ModalUserView,
    ProgressBar,
    QRCodeScannerModal,
    HeaderPanel,
    ProfileButton,
    AlertBanner,
    BrandBar,
  },
  options: {
    /* Two hooks below catches only browser navigation buttons,
     * other ways of changing current page are handled in query module.
     */
    async beforeRouteUpdate(
      this: TopLevelUserView,
      to: Route,
      from: Route,
      next: any,
    ) {
      try {
        await this.submitChanges({ errorOnIncomplete: true })
        next()
      } catch (_) {
        next(false)
      }
    },
    async beforeRouteLeave(
      this: TopLevelUserView,
      to: Route,
      from: Route,
      next: any,
    ) {
      try {
        await this.submitChanges({ errorOnIncomplete: true })
        next()
      } catch (_) {
        next(false)
      }
    },
  },
})
export class TopLevelUserView extends Vue {
  @auth.State('current') currentAuth!: CurrentAuth | INoAuth | null
  @auth.State('pending') authPending!: Promise<void> | null
  @auth.State('protectedCalls') protectedCalls!: number
  @auth.Action('login') login!: () => Promise<void>
  @auth.Action('logout') logout!: () => Promise<void>
  @staging.State('current') changes!: CurrentChanges
  @staging.State('currentSubmit') autoSaveInProgress!: true | null
  @staging.Action('submit') submitChanges!: (_: {
    scope?: ScopeName
    preReload?: () => Promise<void>
    errorOnIncomplete?: boolean
  }) => Promise<ISubmitResult>
  @staging.Action('reset') clearChanges!: () => Promise<void>
  @query.State('current') query!: ICurrentQueryHistory | null
  @query.Action('resetRoute') resetRoute!: (_: Route) => void
  @query.Action('replaceSearch') replaceSearch!: (_: {
    search: string
    key: QueryKey
  }) => Promise<void>
  @query.Action('replacePage') replacePage!: (_: {
    page: number | null
    key: QueryKey
  }) => Promise<void>
  @query.Action('closeWindow') closeWindow!: (
    _: QueryWindowKey,
  ) => Promise<void>
  @query.Action('push') push!: (_: {
    key: QueryKey
    query: IQuery
    replace?: boolean
  }) => Promise<void>
  @query.Action('goBack') goBack!: (key: QueryKey) => Promise<void>
  @errors.Mutation('removeError') removeError!: (params: {
    key: ErrorKey
    index: number
  }) => void
  @errors.Mutation('reset') resetErrors!: () => void
  @errors.State('errors') rawErrors!: Record<ErrorKey, string[]>
  @errors.State('silent') silentErrors!: boolean
  @settings.State('current') currentSettings!: CurrentSettings
  @settings.State('currentThemeRef') currentThemeRef!: IThemeRef | null
  @settings.State('pending') settingsPending!: Promise<CurrentSettings> | null
  @settings.State('userIsRoot') userIsRoot!: boolean
  @settings.Getter('developmentModeEnabled') developmentModeEnabled!: boolean
  @staging.State('autoSaveLocks') autoSaveLocks!: Object | null
  @settings.Action('setDisplayMode') setDisplayMode!: (
    mode: DisplayMode,
  ) => Promise<void>
  @settings.Action('writeUserSettings') writeUserSettings!: (setting: {
    name: string
    value: string
  }) => Promise<void>

  enableFilter = false
  private styleNode!: HTMLStyleElement
  userViewStyle: string | null = null
  iframeOnly = false
  isFormView = false
  isTableView = false
  isMenuView = false
  private finalSettingsStyle: string | null = null
  title: UserString | null = null
  description: UserString | null = null
  viewIcon: string | null = null
  rowCount: number | null = null
  url: UserString | null = null
  uvLoading = true

  buttons: Button[] = []
  argumentEditorProps: IArgumentEditorProps | null = null

  currentQRCodeLink: Link | null = null

  private get isSaving(): boolean {
    return this.protectedCalls > 0
  }

  get navigationButtons(): Button[] {
    const back: Button = {
      type: 'callback',
      icon: 'arrow_back',
      variant: interfaceButtonVariant,
      callback: () => this.$router.back(),
    }
    if (this.useEditorialMenuPage && this.isMainMenu) return [back]

    return [
      back,
      {
        type: 'link',
        icon: 'home',
        variant: interfaceButtonVariant,
        link: homeLink,
      },
    ]
  }

  get showBrandBar(): boolean {
    return isGlass2Theme(this.currentThemeRef)
  }

  get useEditorialStudentsList(): boolean {
    return isEditorialFeaturedList(
      this.currentThemeRef,
      this.argumentEditorProps?.userView.attributes,
    )
  }

  get useEditorialTablePage(): boolean {
    return this.isTableView && isEditorialTheme(this.currentThemeRef)
  }

  get useEditorialMenuPage(): boolean {
    return this.isMenuView && isEditorialTheme(this.currentThemeRef)
  }

  private get isMainMenu(): boolean {
    const source = this.query?.root.args.source
    return (
      source?.type === 'named' &&
      source.ref.schema === 'user' &&
      source.ref.name === 'main'
    )
  }

  get titleOrNewEntry(): string | null {
    if (this.query === null) {
      return null
    }
    if (this.query.root.args.args === null) {
      return this.$t('new_entry').toString()
    } else {
      return this.title ? this.$ustOrEmpty(this.title) : null
    }
  }

  get stringTitle(): string | null {
    return this.title ? this.$ustOrEmpty(this.title) : null
  }

  mounted() {
    /* eslint-disable @typescript-eslint/unbound-method */
    eventBus.on('open-qrcode-scanner', this.openQRCodeScanner)
    document.addEventListener('keydown', this.onKeydown)
    /* eslint-enable @typescript-eslint/unbound-method */
  }

  unmounted() {
    this.styleNode.remove()

    /* eslint-disable @typescript-eslint/unbound-method */
    eventBus.off('open-qrcode-scanner', this.openQRCodeScanner)
    document.removeEventListener('keydown', this.onKeydown)
    /* eslint-enable @typescript-eslint/unbound-method */
  }

  private onKeydown(event: KeyboardEvent) {
    // 83 is code for `s`/`ы` key.
    if (
      (event.ctrlKey || event.metaKey) &&
      (event.key === 's' || event.keyCode === 83)
    ) {
      event.preventDefault()
      void this.saveView()
    }

    if (event.ctrlKey && event.key === 'D') {
      event.preventDefault()

      this.toggleDeveloperMode()
    }
  }

  private openQRCodeScanner(link: Link | null) {
    if (link !== null) {
      this.currentQRCodeLink = link
      ;(this.$refs.scanner as InstanceType<typeof QRCodeScannerModal>).scan()
    }
  }

  get errors() {
    if (this.silentErrors) {
      return []
    } else {
      return Object.entries(this.rawErrors).flatMap(([key, keyErrors]) =>
        keyErrors.map((error) => {
          const translationKey = `${key}_error`
          if (this.$te(translationKey)) {
            return this.$t(translationKey, { msg: error })
          } else {
            return error
          }
        }),
      )
    }
  }

  get isLoading(): boolean {
    return this.authPending !== null || this.protectedCalls > 0
  }

  get filterWords() {
    const value = this.query!.root.search
    if (value !== undefined) {
      return Array.from(new Set(convertToWords(value.toString())))
    }
    return []
  }

  makeErrorToast() {
    hideToast()
    this.errors.forEach((error) => {
      toast(error.toString(), {
        title: this.$t('error').toString(),
        variant: 'danger',
        solid: true,
        autoHideDelay: 10000,
      })
    })
  }

  // Saves changes from open modal windows too, so it stays above them.
  get saveClusterStyle() {
    const windowZIndex = topWindowZIndex.value
    return windowZIndex === null ? undefined : { zIndex: windowZIndex + 1 }
  }

  get canClearUnsavedChanges() {
    return this.errors.length !== 0 && !this.changes.isEmpty
  }

  private lastRoutePath: string | null = null

  @Watch('$route', { deep: true, immediate: true })
  private onRouteChanged() {
    /* uvLoading does not fire on every navigation (cached views), which
       would leak the previous view's icon/count into the new header. */
    this.viewIcon = null
    this.rowCount = null

    /* Toasts are mounted in a global toaster outside `router-view`, so one
       raised on this screen would otherwise follow the user to every next
       one. Query changes (filters, paging, modal windows) stay on the same
       screen, so only an actual path change clears them. */
    const { path } = this.$route
    if (this.lastRoutePath !== null && this.lastRoutePath !== path) {
      hideToast()
    }
    this.lastRoutePath = path

    this.resetRoute(this.$route)
  }

  @Watch('errors')
  private errorsChanged() {
    if (this.errors.length > 0) {
      this.makeErrorToast()
    }
  }

  @Watch('uvLoading')
  private onUvLoadingChanged(loading: boolean) {
    if (loading) {
      this.viewIcon = null
      this.rowCount = null
    }
  }

  @Watch('description', { immediate: true })
  private updateDescription(description: UserString | null) {
    if (description) {
      const descriptionString = `${this.$ustOrEmpty(description)}`
      setHeadMeta('name', 'description', descriptionString)
      setHeadMeta('property', 'og:description', descriptionString)
      setHeadMeta('property', 'twitter:description', descriptionString)
    }
  }

  @Watch('stringTitle', { immediate: true })
  private updateTitle(title: string | null) {
    let titleString = 'ozma.io'
    if (title) {
      titleString = `${title} - ozma.io`
    }
    setHeadTitle(titleString)
    setHeadMeta('property', 'og:title', titleString)
    setHeadMeta('property', 'twitter:title', titleString)
  }

  private created() {
    this.styleNode = document.createElement('style')
    this.onFinalStyleChanged()
    document.head.appendChild(this.styleNode)
  }

  async resetChanges() {
    try {
      const confirmed = await confirm(
        this.$t('clear_changes_confirm').toString(),
        {
          okTitle: this.$t('clear_changes_ok').toString(),
          cancelTitle: this.$t('cancel').toString(),
          okVariant: 'danger',
          cancelVariant: 'outline-secondary',
          frameClass: 'glass-confirm-modal',
          shellClass: 'glass-confirm-dialog',
          contentClass: 'glass-confirm-content',
          bodyClass: 'glass-confirm-body',
          footerClass: 'glass-confirm-footer',
          centered: true,
        },
      )
      if (confirmed !== true) return
    } catch (e) {
      return
    }
    await this.clearChanges()
    this.resetErrors()
    hideToast()
  }

  private async saveChanges(): Promise<CombinedTransactionResult[]> {
    const scopes = Object.keys(this.changes.scopes)
    if (scopes.length === 0) {
      const ret = await this.submitChanges({ errorOnIncomplete: true })
      return ret.results
    } else {
      const results: CombinedTransactionResult[] = []
      for (const scope of scopes) {
        // eslint-disable-next-line no-await-in-loop
        const ret = await this.submitChanges({
          scope,
          errorOnIncomplete: true,
        })
        results.push(...ret.results)
      }
      return results
    }
  }

  savingInProgress = false
  async saveView() {
    if (this.savingInProgress) return
    const view = this.$refs.userViewRef as
      | InstanceType<typeof UserView>
      | undefined
    const modals = this.$refs.modalUserViews as
      | InstanceType<typeof ModalUserView>[]
      | undefined
    if (
      view?.finishFieldEditing() === false ||
      modals?.some((modal) => !modal.finishFieldEditing())
    ) {
      return
    }

    this.savingInProgress = true
    try {
      await this.saveChanges()
    } finally {
      this.savingInProgress = false
    }

    if (this.errors.length === 0) {
      hideToast()
    }
  }

  get allowBusinessMode() {
    return this.currentSettings.getEntry('allow_business_mode', Boolean, false)
  }

  private toggleDeveloperMode() {
    if (this.allowBusinessMode && this.userIsRoot) {
      void this.setDisplayMode(
        this.developmentModeEnabled ? 'business' : 'development',
      )
    }
  }

  private get settingsStyle(): string {
    return this.currentSettings.getEntry('custom_css', String, '')
  }

  private get uiAnimationsEnabled(): boolean {
    return this.currentSettings.getEntry('ui_animations_enabled', Boolean, true)
  }

  // async to import additional sanitizeCSS module
  @Watch('settingsStyle', { deep: true, immediate: true })
  private async customStyle(styleString: string): Promise<void> {
    if (styleString !== '') {
      try {
        // import sanitizeCSS from file custom_css to avoid import for all users
        const { sanitizeCSS } = await import('@/sanitize_css')
        this.finalSettingsStyle = sanitizeCSS(styleString)
      } catch (error) {
        console.error('Invalid custom_css setting:', error)
      }
    }
  }

  @Watch('finalStyle', { deep: true, immediate: true })
  private onFinalStyleChanged() {
    if (this.styleNode) {
      this.styleNode.innerHTML = this.finalStyle
    }
  }

  @Watch('uiAnimationsEnabled', { immediate: true })
  private onUiAnimationsEnabledChanged(enabled: boolean) {
    document.documentElement.setAttribute(
      'data-ui-animations',
      enabled ? 'on' : 'off',
    )
  }

  private get finalStyle() {
    return this.finalSettingsStyle ?? '' + this.userViewStyle ?? ''
  }

  get isMainView() {
    return (
      this.$route.params.schema === 'user' && this.$route.params.name === 'main'
    )
  }
}

export default toNative(TopLevelUserView)
</script>

<style lang="scss" scoped>
.profile-button-wrapper {
  display: flex;
  align-items: center;
  padding-right: 1.75rem;
  padding-left: 1rem;
  @include mobile {
    padding-right: 0.25rem;
    padding-left: 0;
  }
}

.header-panel {
  border-bottom: 1px solid var(--userview-background-color);
}

.main-div {
  display: flex;
  flex-direction: column;
  padding: 0;
  height: 100%;
  overflow: auto;
}

.userview-div {
  flex: 1;
  width: 100%;
  min-height: 0;
  overflow: auto;
  &--iframe-only {
    height: 100%;
    overflow: hidden;
  }
}

.userview-upper-div {
  display: flex;
  position: relative;
  flex-direction: column;
  z-index: 0; /* вся страница, кроме низа */
  height: inherit;
  overflow: hidden;
}

.save-cluster {
  display: flex;
  position: absolute;
  right: 2rem;
  bottom: 3rem;
  flex-direction: column;
  align-items: center;
  /* saveClusterStyle raises it above open modal windows. */
  z-index: 1000;

  &.is-mobile {
    right: 1rem;
    bottom: 1rem;
  }
}

.save-cluster-button {
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 50%;
  width: 3rem;
  height: 3rem;
}

.reset-changes-button {
  margin-bottom: 0.5rem;
  background-color: var(--default-backgroundDarker1Color);
  color: var(--default-foregroundDarkerColor);
}

.show-errors-button {
  margin-bottom: 0.5rem;
  background-color: var(--default-backgroundDarker1Color);
  color: var(--default-foregroundDarkerColor);
}

.save-button {
  background-color: #2361ff;
  color: white;
}

.saving-indicator {
  background-color: #2361ff;
  color: white;
}

.loading-spinner {
  opacity: 0.5;
  border-width: 0.5rem;
  border-right-color: transparent;
  width: 3rem;
  height: 3rem;

  &.saving-spinner {
    border-color: #2361ff;
    border-right-color: transparent;
  }
}

.development-mode-indicator {
  position: fixed;
  bottom: 1rem;
  left: 1rem;
  opacity: 0.75;
  color: var(--default-foregroundDarkerColor);
}

@media screen and (max-aspect-ratio: 13/9) {
  @media screen and (max-device-width: 480px) {
    .head-menu_back-button,
    .head-menu_main-menu-button {
      display: inline-block;
      vertical-align: bottom;
      box-sizing: content-box;
      height: 1em;
      text-align: left;
    }
  }
}
</style>
