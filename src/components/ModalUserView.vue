<i18n>
    {
        "en": {
            "new_entry": "New entry",
            "error": "Error",
            "saved": "All changes saved",
        "show_errors": "Show errors",
        "staging_error": "Error while submitting changes: {msg}",
        "save_scoped": "Save scoped",
        "save_and_select_scoped": "Save and select",
        "disable_background_blur": "Disable background blur",
        "enable_background_blur": "Enable background blur",
        "queue_stayed": "The record stayed open. Finish saving to continue."
      },
      "ru": {
            "new_entry": "Новая запись",
            "error": "Ошибка",
            "saved": "Все изменения сохранены",
            "show_errors": "Показать ошибки",
            "staging_error": "Ошибка сохранения изменений: {msg}",
            "save_scoped": "Сохранить вложенное",
            "save_and_select_scoped": "Сохранить и выбрать",
            "disable_background_blur": "Выключить размытие фона",
            "enable_background_blur": "Включить размытие фона",
            "queue_stayed": "Запись осталась открыта. Завершите сохранение, чтобы перейти дальше."
        },
        "es": {
            "new_entry": "La nueva entrada",
            "error": "El error",
            "saved": "Todos los cambios están guardados",
            "show_errors": "Mostrar  los errores",
            "staging_error": "El error al enviar cambios: {msg}",
            "save_scoped": "Guardar con el ámbito",
            "save_and_select_scoped": "Guardar y seleccionar",
            "disable_background_blur": "Desactivar desenfoque de fondo",
            "enable_background_blur": "Activar desenfoque de fondo",
            "queue_stayed": "El registro sigue abierto. Termina de guardar para continuar."
        }
    }
</i18n>

<template>
  <ModalPortal
    to="tabbed-modal"
    :autofocus="autofocus"
    :view="view"
    :overlay-blur-enabled="overlayBlurEnabled"
    :record="isFormView"
    :pending="isUserViewLoading"
    :title="titleOrNewEntry ?? undefined"
    @close="$emit('close')"
    @go-back="$emit('go-back')"
  >
    <template #header>
      <HeaderPanel
        :type="'modal'"
        :record-view="isFormView"
        :create-record="view.args.args === null"
        :saving-record="savingRecord"
        :table-view="isTableView"
        :menu-view="isMenuView"
        :inline-form-scope="uid"
        :title="titleOrNewEntry ?? undefined"
        :buttons="headerButtons"
        :is-enable-filter="enableFilter"
        :filter-string="filterString"
        :view="view"
        :is-loading="isUserViewLoading"
        :argument-editor-props="argumentEditorProps"
        :record-count="rowCount"
        @update:filter-string="filterString = $event"
        @goto="$emit('goto', $event)"
        @save="$emit('save')"
      >
        <template #left-slot>
          <ButtonsPanel
            v-if="!$isMobile"
            class="main-buttons"
            :buttons="mainButtons"
          />
        </template>
        <template v-if="recordQueue && queuePosition !== -1" #right-slot>
          <StudioRecordQueue
            :position="queuePosition"
            :count="recordQueue.entries.length"
            :selection="recordQueue.fromSelection"
            :busy="queueMoving || isUserViewLoading || savingRecord"
            @move="moveQueuedRecord"
          />
        </template>
      </HeaderPanel>
    </template>

    <section
      class="section-modal"
      :class="{ 'section-modal--editorial-table': useEditorialTableLayout }"
    >
      <div class="view-container">
        <UserView
          ref="userViewRef"
          is-root
          in-container
          :args="view.args"
          :default-values="view.defaultValues"
          :selection-mode="selectionMode"
          :scope="uid"
          :filter="filterWords"
          :filter-string="filterString"
          @update:buttons="buttons = $event"
          @update:enable-filter="enableFilter = $event"
          @update:is-loading="isUserViewLoading = $event"
          @update:is-form-view="isFormView = $event"
          @update:is-table-view="isTableView = $event"
          @update:is-menu-view="isMenuView = $event"
          @update:row-count="rowCount = $event"
          @update:title="title = $event"
          @goto="$emit('goto', $event)"
          @goto-previous="$emit('goto-previous')"
          @select="$emit('select', $event)"
          @update:argument-editor-props="argumentEditorProps = $event"
        />
      </div>
    </section>
  </ModalPortal>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'
import { hideToast, toast } from '@/components/ui/overlays/services'
import { namespace } from '@/state/decorators'

import type { IQuery, QueryWindowKey } from '@/state/query'
import { queryLocation } from '@/state/query'
import {
  CurrentChanges,
  ISubmitResult,
  ScopeName,
} from '@/state/staging_changes'
import ModalPortal from '@/components/modal/ModalPortal'
import { router } from '@/modules'
import type { Button } from '@/components/buttons/buttons'
import HeaderPanel from '@/components/panels/HeaderPanel.vue'
import ButtonsPanel from '@/components/panels/ButtonsPanel.vue'
import { interfaceButtonVariant } from '@/utils_colors'
import { convertToWords } from '@/utils'
import type { IThemeRef } from '@/utils_colors'
import { isEditorialStudio, isEditorialTheme } from '@/utils/glass2'
import StudioRecordQueue from '@/components/modal/StudioRecordQueue.vue'
import {
  studioRecordQueueIndex,
  type StudioRecordQueue as RecordQueue,
} from '@/state/studio_record_queue'
import type { UserView } from '@/components/UserView.vue'
import { ErrorKey } from '@/state/errors'
import { UserString } from '@/state/translations'
import { IArgumentEditorProps } from './ArgumentEditor.vue'

const staging = namespace('staging')
const errors = namespace('errors')
const auth = namespace('auth')
const settings = namespace('settings')
const query = namespace('query')

@Component({
  components: { ModalPortal, HeaderPanel, ButtonsPanel, StudioRecordQueue },
  emits: ['close', 'go-back', 'goto', 'goto-previous', 'save', 'select'],
})
export class ModalUserView extends Vue {
  @query.Action('moveStudioRecord') navigateQueuedRecord!: (step: {
    key: QueryWindowKey
    from: number
    to: number
  }) => Promise<boolean>
  @auth.State('protectedCalls') protectedCalls!: number
  @settings.State('currentThemeRef') currentThemeRef!: IThemeRef | null
  @staging.State('current') changes!: CurrentChanges
  @staging.Action('submit') submitChanges!: (_: {
    scope?: ScopeName
    preReload?: () => Promise<void>
    errorOnIncomplete?: boolean
  }) => Promise<ISubmitResult>
  @staging.Action('clearAdded') clearAdded!: (_: {
    scope?: ScopeName
    onlyUntouched?: boolean
  }) => Promise<void>
  @errors.State('errors') rawErrors!: Record<ErrorKey, string[]>
  @Prop({ type: Boolean, default: false }) selectionMode!: boolean
  @Prop({ type: Object, required: true }) view!: IQuery
  @Prop({ type: Boolean, default: false }) autofocus!: boolean
  @Prop({ type: Boolean, default: false }) savingRecord!: boolean
  @Prop({ type: Number }) queryWindowKey?: QueryWindowKey
  @Prop({ type: Object }) recordQueue?: RecordQueue

  title: UserString | null = null
  buttons: Button[] = []

  enableFilter = false
  filterString = ''
  isUserViewLoading = true
  isFormView = false
  isTableView = false
  isMenuView = false
  rowCount: number | null = null
  queueMoving = false

  get queuePosition(): number {
    return this.recordQueue &&
      this.isFormView &&
      isEditorialStudio(this.currentThemeRef)
      ? studioRecordQueueIndex(this.recordQueue, this.view)
      : -1
  }

  async moveQueuedRecord(step: -1 | 1) {
    const from = this.queuePosition
    const key = this.queryWindowKey
    if (
      key === undefined ||
      from === -1 ||
      !this.recordQueue?.entries[from + step] ||
      this.queueMoving ||
      this.isUserViewLoading ||
      this.savingRecord ||
      !this.finishFieldEditing()
    )
      return

    const stay = () => {
      toast(this.$t('queue_stayed').toString(), {
        variant: 'warning',
        autoHideDelay: 5000,
      })
    }
    this.queueMoving = true
    try {
      if (!(await this.navigateQueuedRecord({ key, from, to: from + step }))) {
        stay()
      }
    } catch {
      stay()
    } finally {
      this.queueMoving = false
    }
  }

  get useEditorialTableLayout(): boolean {
    return this.isTableView && isEditorialTheme(this.currentThemeRef)
  }

  finishFieldEditing(): boolean {
    const view = this.$refs.userViewRef as UserView | undefined
    return view?.finishFieldEditing() ?? true
  }

  argumentEditorProps: IArgumentEditorProps | null = null
  overlayBlurEnabled = true

  private savedRecently: { show: boolean; timeoutId: NodeJS.Timeout | null } = {
    show: false,
    timeoutId: null,
  }

  private get isSaving(): boolean {
    return this.protectedCalls > 0
  }

  get errors() {
    return Object.entries(this.rawErrors).flatMap(([key, keyErrors]) =>
      keyErrors.map((error) => {
        return this.$t(`${key}_error`, { msg: error })
      }),
    )
  }

  private makeErrorToast() {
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

  get titleOrNewEntry(): string | null {
    if (this.view.args.args === null) {
      return this.$t('new_entry').toString()
    } else {
      return this.title ? this.$ustOrEmpty(this.title) : null
    }
  }

  get filterWords() {
    const value = this.filterString
    if (value !== '') {
      return Array.from(new Set(convertToWords(value.toString())))
    }
    return []
  }

  private get blurInMenu(): boolean {
    return (
      this.isFormView &&
      !this.$isMobile &&
      isEditorialTheme(this.currentThemeRef)
    )
  }

  private get blurButton(): Button {
    return {
      type: 'callback',
      icon: this.overlayBlurEnabled ? 'blur_off' : 'blur_on',
      tooltip: this.$t(
        this.overlayBlurEnabled
          ? 'disable_background_blur'
          : 'enable_background_blur',
      ).toString(),
      variant: interfaceButtonVariant,
      callback: () => {
        this.overlayBlurEnabled = !this.overlayBlurEnabled
      },
    }
  }

  get headerButtons(): Button[] {
    return this.blurInMenu
      ? [
          ...this.buttons,
          { ...this.blurButton, caption: this.blurButton.tooltip },
        ]
      : this.buttons
  }

  get mainButtons(): Button[] {
    const backButton: Button = {
      type: 'callback',
      icon: 'arrow_back',
      variant: interfaceButtonVariant,
      callback: () => this.$emit('go-back'),
    }
    return this.blurInMenu ? [backButton] : [backButton, this.blurButton]
  }

  private openFullscreen() {
    void router.push(queryLocation(this.view))
  }

  private unmounted() {
    void this.clearAdded({ scope: this.uid })
  }
}

export default toNative(ModalUserView)
</script>

<style lang="scss" scoped>
.main-buttons {
  flex-shrink: 0;
  margin-right: 0.25rem;
  margin-left: 0.25rem;
}

.section-modal {
  display: flex;
  position: relative;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
}

.view-container {
  height: 100%;
  overflow: auto;
}

.fullscreen-button {
  cursor: pointer;
}

.save-cluster {
  display: flex;
  position: absolute;
  right: 1rem;
  bottom: 1rem;
  flex-direction: column;
  align-items: center;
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

.save-cluster-indicator {
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 50%;
  width: 3rem;
  height: 3rem;
  color: var(--default-backgroundDarker2Color);

  .material-icons {
    font-size: 2rem;
  }
}

.show-errors-button {
  margin-bottom: 0.5rem;
  background-color: #df4151;
  width: 3rem;
  height: 3rem;
  color: #831721;
}

.save-button {
  color: var(--StateTextColor);

  &.save {
    background-color: #39ac00;
  }
}

.saving-spinner {
  opacity: 0.5;
  border-width: 0.5rem;
  border-color: #39ac00;
  border-right-color: transparent;
  width: 3rem;
  height: 3rem;
}
</style>
