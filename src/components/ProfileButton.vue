<i18n>
    {
        "en": {
            "account": "Account",
            "theme": "Theme",
            "studio_light": "Editorial Studio · Light",
            "studio_dark": "Editorial Studio · Dark",
            "invite_user": "Invite",
            "workspaces": "Workspaces",
            "documentation": "Documentation",
            "login": "Login",
            "logout": "Logout",
            "base_user_view_error": "Failed to perform an operation: {msg}",
            "forget_dismissed_help_pages": "Forget dismissed help pages",
            "enable_development_mode": "Enable development mode",
            "disable_development_mode": "Disable development mode",
            "development_mode_indicator": "Development mode is on",
            "change_language": "Language",
            "vertical_borders": "Vertical borders",
            "vertical_borders_on": "on",
            "vertical_borders_off": "off",
            "ui_animations": "Animations",
            "ui_animations_on": "on",
            "ui_animations_off": "off",
            "form_sub_block_monochrome": "Monochrome blocks",
            "form_sub_block_monochrome_on": "on",
            "form_sub_block_monochrome_off": "off",
            "en": "English",
            "es": "Spanish (Español)",
            "ru": "Russian (Русский)",
            "authed_link": "Copy link with authorization"
        },
        "ru": {
            "account": "Профиль",
            "theme": "Тема",
            "studio_light": "Editorial Studio · Светлая",
            "studio_dark": "Editorial Studio · Тёмная",
            "invite_user": "Пригласить",
            "workspaces": "Базы",
            "documentation": "Документация",
            "login": "Войти",
            "logout": "Выйти",
            "base_user_view_error": "Ошибка выполнения операции: {msg}",
            "forget_dismissed_help_pages": "Сбросить пропущенные страницы помощи",
            "enable_development_mode": "Включить режим разработки",
            "disable_development_mode": "Выключить режим разработки",
            "development_mode_indicator": "Включён режим разработки",
            "change_language": "Язык",
            "vertical_borders": "Вертикальные границы",
            "vertical_borders_on": "вкл",
            "vertical_borders_off": "выкл",
            "ui_animations": "Анимации",
            "ui_animations_on": "вкл",
            "ui_animations_off": "выкл",
            "form_sub_block_monochrome": "Однотонные блоки",
            "form_sub_block_monochrome_on": "вкл",
            "form_sub_block_monochrome_off": "выкл",
            "en": "Английский (English)",
            "es": "Испанский (Español)",
            "ru": "Русский",
            "authed_link": "Скопировать ссылку с авторизацией"
        },
        "es": {
            "account": "La cuenta",
            "theme": "El tema",
            "studio_light": "Editorial Studio · Clara",
            "studio_dark": "Editorial Studio · Oscura",
            "invite_user": "Invitar",
            "workspaces": "Espacios de Trabajo",
            "documentation": "La documentación",
            "login": "La sesión",
            "logout": "Cerrar la sesión",
            "error": "El error",
            "forget_dismissed_help_pages": "Olvidar de las páginas de ayuda",
            "enable_development_mode": "Habilitar el modo de desarrollo",
            "disable_development_mode": "Deshabilitar el modo de desarrollo",
            "development_mode_indicator": "El modo de desarrollo está activado",
            "change_language": "El idioma",
            "vertical_borders": "Bordes verticales",
            "vertical_borders_on": "activados",
            "vertical_borders_off": "desactivados",
            "ui_animations": "Animaciones",
            "ui_animations_on": "activadas",
            "ui_animations_off": "desactivadas",
            "form_sub_block_monochrome": "Bloques monocromáticos",
            "form_sub_block_monochrome_on": "activados",
            "form_sub_block_monochrome_off": "desactivados",
            "en": "Inglés (English)",
            "es": "Español",
            "ru": "Ruso (Русский)",
            "authed_link": "Copiar el enlace con autorización"
        }
    }
</i18n>

<template>
  <!-- eslint-disable vue/v-on-event-hyphenation -->
  <popper
    ref="popup"
    trigger="clickToOpen"
    transition="ozma-popover"
    enter-active-class="ozma-popover-enter-active"
    leave-active-class="ozma-popover-leave-active"
    :style="{ height: '2rem' }"
    :visible-arrow="false"
    :options="{
      placement: 'bottom-end',
      positionFixed: true,
      modifiers: {
        offset: { offset: '0, 25' },
        preventOverflow: { enabled: true, boundariesElement: 'viewport' },
        hide: { enabled: true },
      },
    }"
    :disabled="!show"
    :force-show="show"
    @document-click="show = false"
    @escape="show = false"
  >
    <div
      class="popper"
      :class="{
        'editorial-header-dropdown editorial-profile-dropdown':
          editorialDropdown,
      }"
    >
      <div class="profile-block">
        <Avatar round :size="2.625" :username="username" />
        <div class="user-info">
          <div v-if="showUsername" class="user-name">
            {{ username }}
          </div>
          <div class="user-email">
            {{ userEmail }}
          </div>
        </div>
      </div>
      <ButtonList :buttons="buttons" @goto="$emit('goto', $event)" />
    </div>
    <template #reference>
      <button
        type="button"
        class="profile-trigger material-button oz:rounded-[50%]! clear-option-button"
        :aria-label="$t('account').toString()"
        :aria-expanded="show ? 'true' : 'false'"
        :style="{ padding: 0 }"
        @click.capture="show = !show"
      >
        <Avatar round :username="username" />
      </button>
    </template>
  </popper>
</template>

<script lang="ts">
import { toNative, Component, Prop, Vue } from 'vue-facing-decorator'
import { namespace } from '@/state/decorators'
import Popper from '@/components/common/OzmaPopper.vue'

import * as Api from '@/api'
import { Button } from '@/components/buttons/buttons'
import { defaultVariantAttribute, IThemeRef } from '@/utils_colors'
import { darkEditorialTheme, isEditorialTheme } from '@/utils/glass2'
import { CurrentAuth, getAuthedLink, INoAuth } from '@/state/auth'
import { eventBus } from '@/eventBus'
import { CurrentSettings, DisplayMode } from '@/state/settings'
import ButtonList from '@/components/buttons/ButtonList.vue'
import Avatar from '@/components/Avatar.vue'

const auth = namespace('auth')
const settings = namespace('settings')

@Component({ emits: ['goto'], components: { ButtonList, Popper, Avatar } })
export class AppHeader extends Vue {
  @Prop({ type: Boolean, default: false }) editorialDropdown!: boolean
  @auth.State('current') currentAuth!: CurrentAuth | INoAuth | null
  @settings.State('current') currentSettings!: CurrentSettings
  @settings.Action('setCurrentTheme') setCurrentTheme!: (
    theme: IThemeRef,
  ) => Promise<void>
  @settings.Action('writeUserSettings') writeUserSettings!: (setting: {
    name: string
    value: string
  }) => Promise<void>
  @settings.State('userIsRoot') userIsRoot!: boolean
  @settings.Action('setDisplayMode') setDisplayMode!: (
    mode: DisplayMode,
  ) => Promise<void>
  @settings.Getter('developmentModeEnabled') developmentModeEnabled!: boolean
  @auth.Action('logout') logout!: () => Promise<void>
  @auth.Action('login') login!: () => Promise<void>

  show = false

  get username() {
    const currentAuth = this.currentAuth as CurrentAuth | null
    return currentAuth?.username ?? currentAuth?.email ?? null
  }

  get userEmail() {
    const currentAuth = this.currentAuth as CurrentAuth | null
    return currentAuth?.email ?? null
  }

  get showUsername() {
    return this.userEmail !== this.username
  }

  private get allowBusinessMode() {
    return this.currentSettings.getEntry('allow_business_mode', Boolean, false)
  }

  private get hasInvites() {
    return this.currentAuth?.refreshToken && Api.invitesServiceUrl !== undefined
  }

  private toggleDeveloperMode() {
    if (this.allowBusinessMode && this.userIsRoot) {
      void this.setDisplayMode(
        this.developmentModeEnabled ? 'business' : 'development',
      )
    }
  }

  private get themeButtons(): Button[] {
    const locale = this.$i18n.locale
    return Object.entries(this.currentSettings.themes).flatMap(
      ([schemaName, themesSchema]) => {
        return Object.entries(themesSchema).flatMap(([themeName, theme]) => {
          const ref = {
            schema: schemaName,
            name: themeName,
          }
          let name: string
          if (locale in theme.localized) {
            name = theme.localized[locale]
          } else if ('en' in theme.localized) {
            name = theme.localized['en']
          } else {
            name = `${schemaName}.${themeName}`
          }
          const options: Button[] = [
            {
              caption: name,
              variant: defaultVariantAttribute,
              type: 'callback',
              callback: () => {
                void this.setCurrentTheme(ref)
              },
            },
          ]
          if (isEditorialTheme(ref)) {
            options.push({
              caption: this.$t(
                themeName === darkEditorialTheme
                  ? 'studio_dark'
                  : 'studio_light',
              ).toString(),
              variant: defaultVariantAttribute,
              type: 'callback',
              callback: () => {
                void this.setCurrentTheme({ ...ref, appearance: 'studio' })
              },
            })
          }
          return options
        })
      },
    )
  }

  private get tableVerticalBordersEnabled(): boolean {
    return this.currentSettings.getEntry(
      'table_vertical_borders',
      Boolean,
      true,
    )
  }

  private toggleTableVerticalBorders() {
    const value = this.tableVerticalBordersEnabled ? 'false' : 'true'
    void this.writeUserSettings({
      name: 'table_vertical_borders',
      value,
    })
  }

  private get tableVerticalBordersCaption(): string {
    const stateText = this.$t(
      this.tableVerticalBordersEnabled
        ? 'vertical_borders_on'
        : 'vertical_borders_off',
    ).toString()
    return `${this.$t('vertical_borders')}: ${stateText}`
  }

  private get uiAnimationsEnabled(): boolean {
    return this.currentSettings.getEntry('ui_animations_enabled', Boolean, true)
  }

  private toggleUiAnimations() {
    const value = this.uiAnimationsEnabled ? 'false' : 'true'
    void this.writeUserSettings({
      name: 'ui_animations_enabled',
      value,
    })
  }

  private get uiAnimationsCaption(): string {
    const stateText = this.$t(
      this.uiAnimationsEnabled ? 'ui_animations_on' : 'ui_animations_off',
    ).toString()
    return `${this.$t('ui_animations')}: ${stateText}`
  }

  private get formSubBlockMonochromeEnabled(): boolean {
    return this.currentSettings.getEntry(
      'form_sub_block_monochrome',
      Boolean,
      false,
    )
  }

  private toggleFormSubBlockMonochrome() {
    const value = this.formSubBlockMonochromeEnabled ? 'false' : 'true'
    void this.writeUserSettings({ name: 'form_sub_block_monochrome', value })
  }

  private get formSubBlockMonochromeCaption(): string {
    const stateText = this.$t(
      this.formSubBlockMonochromeEnabled
        ? 'form_sub_block_monochrome_on'
        : 'form_sub_block_monochrome_off',
    ).toString()
    return `${this.$t('form_sub_block_monochrome')}: ${stateText}`
  }

  get buttons() {
    const buttons: Button[] = []

    if (this.currentAuth?.refreshToken) {
      buttons.push({
        caption: this.$t('account').toString(),
        type: 'link',
        link: { href: Api.accountUrl!, type: 'href', target: 'blank' },
        variant: defaultVariantAttribute,
      })

      buttons.push({
        type: 'divider',
        variant: defaultVariantAttribute,
      })
    }
    if (this.themeButtons.length > 0) {
      buttons.push({
        caption: this.$t('theme').toString(),
        type: 'button-group',
        buttons: this.themeButtons,
        variant: defaultVariantAttribute,
      })
      buttons.push({
        caption: this.tableVerticalBordersCaption,
        type: 'callback',
        callback: () => this.toggleTableVerticalBorders(),
        variant: defaultVariantAttribute,
      })
    }

    buttons.push({
      caption: this.uiAnimationsCaption,
      type: 'callback',
      callback: () => this.toggleUiAnimations(),
      variant: defaultVariantAttribute,
    })

    buttons.push({
      caption: this.formSubBlockMonochromeCaption,
      type: 'callback',
      callback: () => this.toggleFormSubBlockMonochrome(),
      variant: defaultVariantAttribute,
    })

    buttons.push({
      caption: this.$t('change_language').toString(),
      variant: defaultVariantAttribute,
      type: 'button-group',
      buttons: ['en', 'es', 'ru'].map((language) => ({
        caption: this.$t(language).toString(),
        variant: defaultVariantAttribute,
        type: 'callback',
        callback: () => {
          void this.writeUserSettings({ name: 'language', value: language })
        },
      })),
    })

    if (this.currentAuth?.refreshToken) {
      if (this.hasInvites) {
        buttons.push({
          caption: this.$t('invite_user').toString(),
          variant: defaultVariantAttribute,
          type: 'callback',
          callback: () => eventBus.emit('show-invite-user-modal'),
        })
      }

      if (this.allowBusinessMode && this.userIsRoot) {
        buttons.push({
          caption: this.$t(
            this.developmentModeEnabled
              ? 'disable_development_mode'
              : 'enable_development_mode',
          ).toString(),
          tooltip: 'Ctrl+Shift+D',
          type: 'callback',
          callback: () => this.toggleDeveloperMode(),
          variant: defaultVariantAttribute,
          keepButtonGroupOpened: true,
        })
      }

      if (this.developmentModeEnabled) {
        buttons.push({
          caption: this.$t('documentation').toString(),
          variant: defaultVariantAttribute,
          type: 'link',
          link: {
            type: 'href',
            href: 'https://wiki.ozma.io',
            target: 'blank',
          },
        })

        buttons.push({
          caption: this.$t('workspaces').toString(),
          variant: defaultVariantAttribute,
          type: 'link',
          link: {
            type: 'href',
            href: 'https://admin.ozma.io',
            target: 'blank',
          },
        })

        if (Api.developmentMode) {
          const currentAuth = this.currentAuth
          buttons.push({
            caption: this.$t('authed_link').toString(),
            variant: defaultVariantAttribute,
            type: 'callback',
            callback: () => {
              const link = getAuthedLink(currentAuth)
              void navigator.clipboard.writeText(link)
            },
          })
        }

        buttons.push({
          caption: this.$t('forget_dismissed_help_pages').toString(),
          variant: defaultVariantAttribute,
          type: 'callback',
          callback: () => {
            const allKeys = Object.keys(localStorage)
            const keys = [
              'dismissHelpPages',
              ...allKeys.filter((key) => key.startsWith('watchedHelpPage_')),
            ]
            for (const key of keys) {
              localStorage.removeItem(key)
            }
          },
        })
      }

      buttons.push({
        type: 'divider',
        variant: { type: 'existing', className: '' },
      })
      buttons.push({
        caption: this.$t('logout').toString(),
        type: 'callback',
        callback: () => void this.logout(),
        variant: defaultVariantAttribute,
      })
    } else {
      buttons.push({
        caption: this.$t('login').toString(),
        type: 'callback',
        callback: () => void this.login(),
        variant: defaultVariantAttribute,
      })
    }

    return buttons
  }
}

export default toNative(AppHeader)
</script>

<style lang="scss" scoped>
.popper {
  display: flex;
  flex-direction: column;
  box-shadow:
    0px 5px 12px 0px rgba(0, 0, 0, 0.08),
    0px 15px 30px -7px rgba(33, 35, 38, 0.12);
  border-radius: 0.5rem;
  padding: 1.25rem 0 0.75rem 0;
}

.profile-block {
  display: flex;
  justify-content: flex-start;
  gap: 0.5rem;
  padding: 0 1.5rem;
}

.user-info {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
}
.user-name {
  color: var(--default-foregroundColor);
  font-weight: 600;
  font-size: 0.875rem;
}
.user-email {
  color: var(--default-foregroundDarkerColor);
  font-weight: 500;
  font-size: 0.75rem;
}
</style>
