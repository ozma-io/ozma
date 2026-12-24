<i18n>
{
  "en": {
    "shared_section": "Shared section", "student_history": "Change history",
    "students": "Students", "students_import": "Import", "student_create": "New student",
    "more_actions": "More actions", "breadcrumb": "Breadcrumbs",
    "students_remove_filter": "Remove filter {label}", "yes": "yes", "no": "no",
    "save_record": "Save", "saving_record": "Saving…", "open_fullscreen": "Open full screen",
    "help": "Help"
  },
  "ru": {
    "shared_section": "общий блок", "student_history": "История изменений",
    "students": "Студенты", "students_import": "Импорт", "student_create": "Новый студент",
    "more_actions": "Ещё действия", "breadcrumb": "Хлебные крошки",
    "students_remove_filter": "Убрать фильтр «{label}»", "yes": "да", "no": "нет",
    "save_record": "Сохранить", "saving_record": "Сохранение…", "open_fullscreen": "Открыть на весь экран",
    "help": "Помощь"
  },
  "es": {
    "shared_section": "Sección compartida", "student_history": "Historial de cambios",
    "students": "Estudiantes", "students_import": "Importar", "student_create": "Nuevo estudiante",
    "more_actions": "Más acciones", "breadcrumb": "Ruta de navegación",
    "students_remove_filter": "Quitar filtro {label}", "yes": "sí", "no": "no",
    "save_record": "Guardar", "saving_record": "Guardando…", "open_fullscreen": "Abrir a pantalla completa",
    "help": "Ayuda"
  }
}
</i18n>

<template>
  <div
    ref="headerPanel"
    :class="[
      'header-panel',
      {
        'is-root': type === 'root',
        compact: useCompactLayout,
        'editorial-table-header': useEditorialTableLayout,
        'editorial-table-header--modal':
          useEditorialTableLayout && type === 'modal',
        'editorial-menu-header': useEditorialMenuLayout,
        'glass2-root': useGlass2RootLayout,
        'editorial-record-header': useEditorialRecordLayout,
        'editorial-record-header--create': useEditorialCreateLayout,
        'editorial-v2-record-header': useEditorialV2RecordLayout,
        'editorial-v2-record-header--admin':
          useEditorialV2RecordLayout && editorialRecordKind === 'wide',
        'editorial-section-header': useEditorialSectionLayout,
        'studio-compact-actions':
          (studioRecordActions || studioTableActions) && studioCompactActions,
      },
    ]"
  >
    <template v-if="useEditorialTableLayout || useEditorialMenuLayout">
      <div class="editorial-table-heading">
        <div class="editorial-table-heading-main">
          <div
            v-if="!studentsList && $slots['left-slot']"
            class="editorial-table-navigation"
          >
            <slot name="left-slot" />
          </div>
          <div class="editorial-table-heading-text">
            <nav
              v-if="tableCategory || (studentsList && !studioRootTable)"
              class="editorial-table-breadcrumb"
              :aria-label="$t('breadcrumb')"
            >
              <template v-if="tableCategory">
                <OzmaLink
                  v-if="tableCategory.directLink"
                  :link="tableCategory.directLink"
                  @goto="$emit('goto', $event)"
                >
                  {{ $ustOrEmpty(tableCategory.name) }}
                </OzmaLink>
                <span v-else>{{ $ustOrEmpty(tableCategory.name) }}</span>
                <AppIcon
                  class="editorial-table-crumb-arrow"
                  name="chevron_right"
                />
              </template>
              <span v-if="!studioRootTable" aria-current="page">{{
                tableHeading.title
              }}</span>
            </nav>
            <div v-if="isLoading && !title" class="title-placeholder" />
            <component
              :is="type === 'root' ? 'h1' : 'h2'"
              v-else
              class="editorial-table-title"
            >
              {{ tableHeading.title }}
              <span v-if="tableHeading.count !== null">
                {{ tableHeading.count }}
              </span>
            </component>
            <div v-if="description" class="editorial-table-description">
              {{ $ustOrEmpty(description) }}
            </div>
          </div>
        </div>
        <div class="editorial-table-actions">
          <template v-for="group in tableActionGroups" :key="group.kind">
            <StudioActionOverflow
              v-if="group.overflow"
              class="editorial-table-action--more"
              :actions="group.overflow"
              :label="$t('more_actions').toString()"
              @goto="$emit('goto', $event)"
            />
            <ButtonsPanel
              v-else
              :class="'editorial-table-action--' + group.kind"
              :buttons="group.buttons"
              @goto="$emit('goto', $event)"
            />
          </template>
          <slot name="right-slot" />
        </div>
      </div>
      <div
        v-if="
          useEditorialTableLayout ||
          (useEditorialMenuLayout &&
            (isEnableFilter || (argumentEditorProps && hasEditableArguments)))
        "
        class="editorial-table-toolbar"
      >
        <div class="editorial-table-query">
          <SearchPanel
            v-if="isEnableFilter"
            class="editorial-table-search"
            :filter-string="filterString"
            expanded
            editorial
            :placeholder="editorialSearchPlaceholder"
            :keyboard-shortcut="type === 'root'"
            @update:filter-string="$emit('update:filter-string', $event)"
          />
          <ArgumentEditor
            v-if="argumentEditorProps && hasEditableArguments"
            ref="tableArgumentEditor"
            editorial
            :userView="argumentEditorProps.userView"
            :applyArguments="argumentEditorProps.applyArguments"
            :initialArgumentsSnapshot="
              argumentEditorProps.initialArgumentsSnapshot
            "
          />
        </div>
        <template v-if="tableFilterChips.length">
          <span class="editorial-table-filter-divider" aria-hidden="true" />
          <span
            v-for="chip in tableFilterChips"
            :key="chip.name"
            class="editorial-table-filter-chip"
          >
            {{ chip.caption }}:
            <b
              ><TableFilterValue
                v-if="chip.entries"
                :value="chip.referenceValue"
                :entries="chip.entries"
              /><template v-else>{{ chip.value }}</template></b
            >
            <button
              type="button"
              :aria-label="
                $t('students_remove_filter', { label: chip.caption })
              "
              @click="removeTableFilter(chip.name)"
            >
              <AppIcon class="editorial-table-chip-close-icon" name="close" />
            </button>
          </span>
        </template>
        <div
          v-if="tableColumnsTarget"
          :id="tableColumnsTarget"
          class="editorial-table-columns-target"
        />
      </div>
    </template>
    <template v-else-if="useEditorialRecordLayout || useEditorialSectionLayout">
      <div class="editorial-panel-heading">
        <slot name="left-slot" />
        <div class="editorial-panel-title">
          <div v-if="isLoading && !title" class="title-placeholder" />
          <component
            :is="
              useEditorialV2RecordLayout ||
              (useEditorialRecordLayout && type === 'root')
                ? 'h1'
                : 'h2'
            "
            v-else-if="title"
            class="userview-title"
          >
            <span
              class="editorial-title-text"
              :title="useEditorialSectionLayout ? editorialTitle : undefined"
              >{{ editorialTitle }}</span
            >
          </component>
          <span
            v-if="
              useEditorialSectionLayout &&
              title &&
              !isLoading &&
              recordCount !== null
            "
            class="editorial-table-count"
            >{{ recordCount }}</span
          >
          <div
            v-if="inlineFormTarget && !useEditorialV2RecordLayout"
            :id="inlineFormTarget"
          />
        </div>
        <span v-if="editorialSharedSection" class="editorial-shared-label">
          {{ $t('shared_section') }}
        </span>
      </div>
      <div class="editorial-panel-actions">
        <SearchPanel
          v-if="isEnableFilter"
          class="search-panel"
          :filter-string="filterString"
          @update:filter-string="$emit('update:filter-string', $event)"
        />
        <ArgumentEditor
          v-if="argumentEditorProps && hasEditableArguments"
          :userView="argumentEditorProps.userView"
          :applyArguments="argumentEditorProps.applyArguments"
          :initialArgumentsSnapshot="
            argumentEditorProps.initialArgumentsSnapshot
          "
        />
        <ButtonsPanel
          v-for="group in editorialActionGroups"
          :key="group.kind"
          :class="`editorial-panel-${group.kind}`"
          :buttons="group.buttons"
          @goto="$emit('goto', $event)"
        />
        <ButtonsPanel
          v-if="editorialUtilityButtons.length"
          class="editorial-panel-utility"
          :buttons="editorialUtilityButtons"
          @goto="$emit('goto', $event)"
        />
        <StudioActionOverflow
          v-if="studioRecordOverflow.length"
          class="editorial-panel-utility"
          :actions="studioRecordOverflow"
          :label="$t('more_actions').toString()"
          @goto="$emit('goto', $event)"
        />
        <UiButton
          v-if="useEditorialCreateLayout"
          type="button"
          class="editorial-create-save editorial-panel-primary"
          variant="primary"
          :disabled="savingRecord"
          @click.stop="$emit('save')"
        >
          <AppIcon name="save" aria-hidden="true" />
          {{ $t(savingRecord ? 'saving_record' : 'save_record') }}
        </UiButton>
        <slot name="right-slot" />
      </div>
      <div
        v-if="inlineFormTarget && useEditorialV2RecordLayout"
        :id="inlineFormTarget"
        class="editorial-v2-toolbar"
      />
    </template>
    <template v-else-if="useGlass2RootLayout">
      <div class="glass2-page-header">
        <div class="glass2-page-header-left">
          <div v-if="$slots['left-slot']" class="left-slot">
            <slot name="left-slot" />
          </div>
          <div class="glass2-icon-tile">
            <AppIcon :name="icon || 'table'" />
          </div>
          <div class="glass2-title-block">
            <div class="glass2-title-row">
              <div v-if="isLoading" class="title-placeholder" />
              <h1 v-else class="userview-title glass2-page-title">
                {{ $ustOrEmpty(title) }}
              </h1>
              <span v-if="recordCount !== null" class="glass2-record-count">
                {{ recordCount }}
              </span>
            </div>
            <div v-if="description" class="glass2-page-subtitle">
              {{ $ustOrEmpty(description) }}
            </div>
            <div v-if="inlineFormTarget" :id="inlineFormTarget" />
          </div>
        </div>
        <div class="glass2-page-header-right">
          <div class="glass2-inline-tools">
            <ButtonsPanel
              v-if="glass2HelpButtons.length > 0"
              :buttons="glass2HelpButtons"
              @goto="$emit('goto', $event)"
            />
            <SearchPanel
              v-if="isEnableFilter"
              class="search-panel"
              :filter-string="filterString"
              @update:filter-string="$emit('update:filter-string', $event)"
            />
            <ArgumentEditor
              v-if="argumentEditorProps"
              :userView="argumentEditorProps.userView"
              :applyArguments="argumentEditorProps.applyArguments"
              :initialArgumentsSnapshot="
                argumentEditorProps.initialArgumentsSnapshot
              "
            />
            <ButtonsPanel
              v-if="glass2SecondaryButtons.length > 0"
              :buttons="glass2SecondaryButtons"
              @goto="$emit('goto', $event)"
            />
            <ButtonsPanel
              v-if="fullscreenButtons.length > 0"
              :buttons="fullscreenButtons"
              @goto="$emit('goto', $event)"
            />
          </div>
          <ButtonsPanel
            v-if="glass2PrimaryButtons.length > 0"
            class="glass2-cta-panel"
            :buttons="glass2PrimaryButtons"
            @goto="$emit('goto', $event)"
          />
          <ButtonsPanel
            class="glass2-inline-tools"
            :buttons="glass2ExtraButtons"
            @goto="$emit('goto', $event)"
          />
          <div v-if="$slots['right-slot']" class="right-slot">
            <slot name="right-slot" />
          </div>
        </div>
      </div>
    </template>
    <template v-else>
      <div class="first-row">
        <div class="left-part oz:flex! oz:items-center!">
          <div v-if="$slots['left-slot']" class="left-slot">
            <slot name="left-slot" />
          </div>
          <div v-if="title && type === 'root'" class="middle-part">
            <div v-if="isLoading" class="title-placeholder" />
            <!-- `tabindex` is required for closing tooltip on blur -->
            <h1
              v-else
              v-tooltip.click.blur.bottom.noninteractive.viewport
              tabindex="0"
              class="userview-title"
            >
              {{ $ustOrEmpty(title) }}
            </h1>
          </div>
          <div v-else class="userview-title-wrapper">
            <div v-if="isLoading" class="title-placeholder" />
            <h2
              v-else
              v-tooltip.click.blur.bottom.noninteractive.viewport
              tabindex="0"
              :title="$ustOrEmpty(title)"
              class="userview-title"
            >
              {{ $ustOrEmpty(title) }}
            </h2>
            <div v-if="inlineFormTarget" :id="inlineFormTarget" />
          </div>
        </div>

        <div class="right-part">
          <div v-if="isLoading && type === 'root'" class="placeholder-buttons">
            <div
              v-for="index in $isMobile ? 1 : 3"
              :key="index"
              class="placeholder-button"
            />
          </div>
          <ButtonsPanel
            v-if="helpButtons.length > 0"
            :buttons="helpButtons"
            @goto="$emit('goto', $event)"
          />
          <SearchPanel
            v-if="isEnableFilter"
            class="search-panel"
            :filter-string="filterString"
            @update:filter-string="$emit('update:filter-string', $event)"
          />
          <ArgumentEditor
            v-if="!useCompactLayout && argumentEditorProps"
            :userView="argumentEditorProps.userView"
            :applyArguments="argumentEditorProps.applyArguments"
            :initialArgumentsSnapshot="
              argumentEditorProps.initialArgumentsSnapshot
            "
          />
          <ButtonsPanel
            v-if="!useCompactLayout && headerButtons.length > 0"
            :buttons="headerButtons"
            @goto="$emit('goto', $event)"
          />
          <ButtonsPanel
            v-if="fullscreenButtons.length > 0"
            :buttons="fullscreenButtons"
            @goto="$emit('goto', $event)"
          />
          <ButtonsPanel :buttons="extraButtons" @goto="$emit('goto', $event)" />
          <div v-if="$slots['right-slot']" class="right-slot">
            <slot name="right-slot" />
          </div>
        </div>
      </div>
      <div
        v-if="
          useCompactLayout &&
          (headerButtons.length > 0 ||
            Object.keys(argumentEditorProps?.userView.argumentsMap ?? {})
              .length > 0)
        "
        class="second-row"
      >
        <ButtonsPanel
          class="second-row-button-panel"
          :buttons="headerButtons"
          @goto="$emit('goto', $event)"
        />
        <ArgumentEditor
          v-if="argumentEditorProps"
          :userView="argumentEditorProps.userView"
          :applyArguments="argumentEditorProps.applyArguments"
          :initialArgumentsSnapshot="
            argumentEditorProps.initialArgumentsSnapshot
          "
        />
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'
import { namespace } from '@/state/decorators'
import Popper from '@/components/common/OzmaPopper.vue'

import { debounceTillAnimationFrame } from '@/utils'
import type { IUserViewType } from '@/components/FormControl.vue'
import ButtonItem from '@/components/buttons/ButtonItem.vue'
import StudioActionOverflow from './StudioActionOverflow.vue'
import type { Button } from '@/components/buttons/buttons'
import { buttonsToPanelButtons } from '@/components/buttons/buttons'
import SearchPanel from '@/components/SearchPanel.vue'
import { themeVariantAttribute, interfaceButtonVariant } from '@/utils_colors'
import type { IThemeRef } from '@/utils_colors'
import {
  editorialTableColumnsTarget,
  isEditorialStudio,
  isEditorialTheme,
  isGlass2Theme,
  parseTableTitle,
} from '@/utils/glass2'
import {
  inlineFormHeaderTarget,
  editorialRecordLayout,
} from '@/components/views/form/inline_form'
import { formModes } from '@/components/views/form/form_modes'
import {
  UserString,
  isOptionalUserString,
  rawToUserString,
} from '@/state/translations'
import type { IBrandBarTab } from '@/state/main_menu'
import {
  deserializeValueFunction,
  fieldToValueType,
  valueToText,
} from '@/values'
import TableFilterValue from '@/components/panels/TableFilterValue.vue'
import { attrObjectToQuery } from '@/state/query'
import type { EntriesRef } from '@/state/entries'
import ArgumentEditor, {
  type ArgumentEditor as ArgumentEditorInstance,
  type IArgumentEditorProps,
} from '@/components/ArgumentEditor.vue'

const settings = namespace('settings')
const mainMenu = namespace('mainMenu')

const isHelpButton = (button: Button) => button.icon === 'help_outline'

const isMarkedPrimaryAction = (button: Button) =>
  (button.type === 'callback' ||
    button.type === 'link' ||
    button.type === 'location' ||
    button.type === 'button-group') &&
  (button.editorialRole === 'primary' ||
    (button.variant.type === 'existing' &&
      button.variant.className === 'primary'))

const isSelectionOnly = ({ display }: Button) =>
  display === 'selection_panel' || display === 'selectionPanel'

interface HeaderActionGroup {
  kind: string
  buttons: Button[]
  overflow?: Button[]
}

@Component({
  emits: ['goto', 'save', 'update:filter-string'],
  components: {
    SearchPanel,
    ButtonItem,
    StudioActionOverflow,
    Popper,
    ArgumentEditor,
    TableFilterValue,
  },
})
export class HeaderPanel extends Vue {
  @Prop({ validator: isOptionalUserString }) title!: UserString | undefined
  @Prop({ type: Array, required: true }) buttons!: Button[]
  @Prop({ type: Boolean, required: true }) isEnableFilter!: boolean
  @Prop({ type: Object }) view!: IUserViewType | undefined
  @Prop({ type: String, required: true }) filterString!: string
  @Prop({ type: Boolean, default: false }) isLoading!: boolean
  @Prop({ type: Object }) argumentEditorProps!: IArgumentEditorProps | null
  @Prop({ type: String }) type!:
    | 'root'
    | 'modal'
    | 'nested'
    | 'component'
    | undefined
  @Prop({ type: Boolean, default: false }) recordView!: boolean
  @Prop({ type: Boolean, default: false }) createRecord!: boolean
  @Prop({ type: Boolean, default: false }) savingRecord!: boolean
  @Prop({ type: Boolean, default: false }) tableView!: boolean
  @Prop({ type: Boolean, default: false }) menuView!: boolean
  @Prop({ type: Boolean, default: false }) studentsList!: boolean
  @Prop({ type: String }) inlineFormScope!: string | undefined
  // Glass2 page header extras (§4); ignored by the legacy branch.
  @Prop({ type: String, default: null }) icon!: string | null
  @Prop({ validator: isOptionalUserString }) description!:
    | UserString
    | undefined
  @Prop({ type: Number, default: null }) recordCount!: number | null

  @settings.State('currentThemeRef') currentThemeRef!: IThemeRef | null
  @mainMenu.State('tabs') mainMenuTabs!: IBrandBarTab[] | null

  get useEditorialTableLayout(): boolean {
    return (
      this.tableView &&
      (this.type === 'root' || this.type === 'modal') &&
      isEditorialTheme(this.currentThemeRef)
    )
  }

  get useEditorialMenuLayout(): boolean {
    return this.menuView && isEditorialTheme(this.currentThemeRef)
  }

  get studioRootTable(): boolean {
    return (
      this.type === 'root' &&
      this.useEditorialTableLayout &&
      isEditorialStudio(this.currentThemeRef)
    )
  }

  get tableColumnsTarget(): string | null {
    return this.inlineFormScope
      ? editorialTableColumnsTarget(this.inlineFormScope)
      : null
  }

  get editorialSearchPlaceholder(): string | undefined {
    const placeholder = rawToUserString(
      this.argumentEditorProps?.userView.attributes[
        'editorial_search_placeholder'
      ],
    )
    return placeholder === null ? undefined : this.$ustOrEmpty(placeholder)
  }

  get tableHeading(): { title: string; count: string | null } {
    const heading = parseTableTitle(this.$ustOrEmpty(this.title ?? ''))
    const count = this.recordCount ?? heading.count
    return {
      title: heading.title,
      count:
        count === null
          ? null
          : new Intl.NumberFormat(this.$i18n.locale).format(count),
    }
  }

  get tableCategory(): IBrandBarTab | undefined {
    const current =
      this.argumentEditorProps?.userView.args.source ?? this.view?.args.source
    if (current?.type !== 'named') return undefined
    return this.mainMenuTabs?.find((tab) =>
      tab.entries.some(({ link }) => {
        if (link.type !== 'query') return false
        const source = link.query.args.source
        return (
          source.type === 'named' &&
          source.ref.schema === current.ref.schema &&
          source.ref.name === current.ref.name
        )
      }),
    )
  }

  get tableActionGroups(): HeaderActionGroup[] {
    const actions = this.buttons.filter((button) => !isSelectionOnly(button))
    if (this.studioTableActions) {
      return this.studioTableActionGroups(actions)
    }
    if (!this.studentsList) {
      const primary = actions.find(
        (button) =>
          button.icon === 'add' &&
          (button.type === 'link' ||
            button.type === 'callback' ||
            button.type === 'button-group'),
      )
      const { panelButtons, extraButton } = buttonsToPanelButtons(
        actions.filter((button) => button !== primary),
      )
      const groups = [
        {
          kind: 'secondary',
          buttons: [...panelButtons, ...this.fullscreenButtons],
        },
        {
          kind: 'more',
          buttons: extraButton.disabled
            ? []
            : [
                {
                  ...extraButton,
                  icon: 'more_horiz',
                  tooltip: this.$t('more_actions').toString(),
                },
              ],
        },
        {
          kind: 'primary',
          buttons: primary
            ? [{ ...primary, variant: themeVariantAttribute('primary') }]
            : [],
        },
      ]
      return groups.filter(({ buttons }) => buttons.length > 0)
    }

    const create = actions.find((button) => button.icon === 'add')
    const importStudents =
      actions.find((button) => button.editorialRole === 'import') ??
      actions.find(
        (button) =>
          button.type === 'upload-file' && button.icon === 'file_upload',
      )
    const rest = actions.filter(
      (button) => button !== create && button !== importStudents,
    )
    const groups: { kind: string; buttons: Button[] }[] = []
    if (importStudents) {
      groups.push({
        kind: 'import',
        buttons: [
          {
            ...importStudents,
            caption: importStudents.editorialCaption ?? importStudents.caption,
          },
        ],
      })
    }
    if (rest.length) {
      groups.push({
        kind: 'more',
        buttons: [
          {
            type: 'button-group',
            icon: 'more_horiz',
            tooltip: this.$t('more_actions').toString(),
            variant: interfaceButtonVariant,
            buttons: rest,
          },
        ],
      })
    }
    if (create) {
      groups.push({
        kind: 'primary',
        buttons: [
          {
            ...create,
            caption:
              rawToUserString(
                this.argumentEditorProps?.userView.attributes[
                  'editorial_create_caption'
                ],
              ) ?? create.caption,
            variant: themeVariantAttribute('primary'),
          },
        ],
      })
    }
    return groups
  }

  private studioTableActionGroups(actions: Button[]): HeaderActionGroup[] {
    const create = actions.find(
      (button) =>
        button.icon === 'add' &&
        (button.type === 'link' ||
          button.type === 'callback' ||
          button.type === 'button-group'),
    )
    const primary = actions.find(isMarkedPrimaryAction) ?? create
    const rest = actions
      .filter((button) => button !== primary)
      .map((button) => ({
        ...button,
        caption: button.editorialCaption ?? button.caption,
        display:
          button.editorialPromote || button.editorialRole === 'import'
            ? ('all' as const)
            : button.display,
      }))
    const groups: HeaderActionGroup[] = []
    const { panelButtons, extraButton } = buttonsToPanelButtons(rest)
    const overflow =
      extraButton.type === 'button-group' ? extraButton.buttons : []
    const visible = this.studioCompactActions ? [] : panelButtons
    const hidden = this.studioCompactActions
      ? [...overflow, ...panelButtons]
      : overflow
    if (visible.length || this.fullscreenButtons.length)
      groups.push({
        kind: 'secondary',
        buttons: [...visible, ...this.fullscreenButtons],
      })
    if (hidden.length)
      groups.push({ kind: 'more', buttons: [], overflow: hidden })
    if (primary) {
      const createCaption = rawToUserString(
        this.argumentEditorProps?.userView.attributes[
          'editorial_create_caption'
        ],
      )
      groups.push({
        kind: 'primary',
        buttons: [
          {
            ...primary,
            caption:
              primary.editorialCaption ??
              (primary === create
                ? (createCaption ?? primary.caption)
                : primary.caption),
            variant: themeVariantAttribute('primary'),
          },
        ],
      })
    }
    return groups
  }

  get tableFilterChips(): {
    name: string
    caption: string
    value: string
    referenceValue?: number | number[]
    entries?: EntriesRef
  }[] {
    const view = this.argumentEditorProps?.userView
    if (!view || !view.args.args) return []

    const args = view.args.args
    return view.info.arguments.flatMap((argument) => {
      const { name } = argument
      const attributes = view.argumentAttributes[name]
      const raw = args[name]
      if (
        !argument.optional ||
        attributes?.['visible'] === false ||
        raw === null ||
        raw === undefined ||
        raw === ''
      )
        return []

      const type = fieldToValueType(argument.argType)
      const parse = deserializeValueFunction(type)
      const value = raw && parse ? parse(raw) : raw
      const text =
        typeof value === 'boolean'
          ? this.$t(value ? 'yes' : 'no').toString()
          : valueToText(type, value)
      const caption = this.$ustOrEmpty(
        rawToUserString(attributes?.['caption']) ?? name,
      )
      const field = argument.argType
      const reference = field.type === 'array' ? field.subtype : field
      const referenceValue =
        reference.type === 'reference' &&
        (typeof value === 'number' ||
          (Array.isArray(value) &&
            value.every((item) => typeof item === 'number')))
          ? (value as number | number[])
          : undefined
      const optionsView =
        attrObjectToQuery(attributes?.['options_view']) ??
        (field.type === 'reference'
          ? (attrObjectToQuery(attributes?.['entries_view']) ??
            attrObjectToQuery(attributes?.['constraint_view']))
          : null)
      const entries: EntriesRef | undefined =
        reference.type !== 'reference' || referenceValue === undefined
          ? undefined
          : optionsView
            ? {
                fetchBy: 'options_view',
                optionsView,
                referencedTo: reference.entity,
              }
            : { fetchBy: 'entity', entity: reference.entity }
      return text
        ? [{ name, caption, value: text, referenceValue, entries }]
        : []
    })
  }

  removeTableFilter(name: string) {
    const editor = this.$refs.tableArgumentEditor as
      | ArgumentEditorInstance
      | undefined
    const defaults = editor?.defaultArguments
    const applied = editor?.initialArguments
    if (editor && defaults && applied) {
      editor.applyArguments({
        defaultArguments: defaults,
        currentArguments: { ...defaults, ...applied, [name]: null },
      })
    }
  }

  get useGlass2RootLayout(): boolean {
    return (
      isGlass2Theme(this.currentThemeRef) &&
      this.type === 'root' &&
      !this.useEditorialTableLayout &&
      !this.useEditorialMenuLayout &&
      !this.useEditorialRecordLayout
    )
  }

  get useEditorialRecordLayout(): boolean {
    return this.recordView && isEditorialTheme(this.currentThemeRef)
  }

  get useEditorialCreateLayout(): boolean {
    return this.useEditorialRecordLayout && this.createRecord
  }

  get useEditorialV2RecordLayout(): boolean {
    return this.useEditorialRecordLayout && this.editorialRecordKind !== null
  }

  get editorialRecordKind() {
    return editorialRecordLayout(this.argumentEditorProps?.userView.attributes)
  }

  get editorialTitle(): string {
    const title = this.$ustOrEmpty(this.title ?? '')
    return this.useEditorialV2RecordLayout &&
      typeof this.argumentEditorProps?.userView.attributes[
        'editorial_title'
      ] === 'string'
      ? String(this.argumentEditorProps.userView.attributes['editorial_title'])
      : title
  }

  get useEditorialSectionLayout(): boolean {
    return this.type === 'component' && isEditorialTheme(this.currentThemeRef)
  }

  get editorialIsDesktop(): boolean {
    return !this.$isMobile && !this.useCompactLayout
  }

  get editorialPrimaryButton(): Button | null {
    if (!this.useEditorialRecordLayout) return null
    if (this.studioRecordActions) {
      return this.useEditorialCreateLayout
        ? null
        : (this.buttons.find(
            (button) =>
              !isSelectionOnly(button) && isMarkedPrimaryAction(button),
          ) ?? null)
    }
    return (
      this.buttons.find(
        (button) =>
          button.type === 'link' &&
          button.link.type === 'href' &&
          /^(https:\/\/t\.me\/|tg:\/\/user\?)/i.test(button.link.href),
      ) ?? null
    )
  }

  get hasEditableArguments(): boolean {
    const view = this.argumentEditorProps?.userView
    if (view === undefined) return false
    const modeArgument = formModes(view)?.argument
    return view.info.arguments.some(
      ({ name }) =>
        name !== modeArgument &&
        name !== 'id' &&
        view.argumentAttributes[name]?.['visible'] !== false,
    )
  }

  get editorialSharedSection(): boolean {
    return Boolean(
      this.useEditorialSectionLayout &&
        this.argumentEditorProps?.userView.attributes[
          'editorial_shared_section'
        ] === true,
    )
  }

  private get editorialPanelButtons() {
    const buttons = this.buttons.flatMap<Button>((button) => {
      if (button === this.editorialPrimaryButton) return []
      if (this.studioRecordActions && isSelectionOnly(button)) return []
      if (this.useEditorialRecordLayout && isHelpButton(button)) {
        // It goes into the overflow menu, where an icon alone reads as blank.
        return [
          {
            ...button,
            caption: button.caption ?? this.$t('help').toString(),
            display: undefined,
          },
        ]
      }
      const promoted =
        button.editorialPromote &&
        (this.useEditorialSectionLayout ||
          (this.useEditorialRecordLayout && this.editorialIsDesktop))
      return [
        {
          ...button,
          caption: button.editorialCaption ?? button.caption,
          display: promoted ? ('all' as const) : button.display,
        },
      ]
    })
    return buttonsToPanelButtons(buttons)
  }

  get editorialUtilityButtons(): Button[] {
    if (this.studioRecordActions) return this.fullscreenButtons
    const { extraButton } = this.editorialPanelButtons
    return [
      ...this.fullscreenButtons,
      ...(extraButton.disabled ? [] : [extraButton]),
    ]
  }

  get studioRecordOverflow(): Button[] {
    if (!this.studioRecordActions) return []
    const { panelButtons, extraButton } = this.editorialPanelButtons
    const overflow =
      extraButton.type === 'button-group' ? extraButton.buttons : []
    return this.studioCompactActions ? [...overflow, ...panelButtons] : overflow
  }

  get editorialActionGroups() {
    const secondary = {
      kind: 'secondary',
      buttons:
        this.studioRecordActions && this.studioCompactActions
          ? []
          : this.editorialPanelButtons.panelButtons,
    }
    const primaryButton = this.editorialPrimaryButton
    const primary = {
      kind: 'primary',
      buttons: primaryButton
        ? [
            this.studioRecordActions
              ? {
                  ...primaryButton,
                  caption:
                    primaryButton.editorialCaption ?? primaryButton.caption,
                }
              : primaryButton,
          ]
        : [],
    }
    const groups =
      this.useEditorialV2RecordLayout && this.editorialRecordKind === 'wide'
        ? [primary, secondary]
        : [secondary, primary]
    return groups.filter(({ buttons }) => buttons.length > 0)
  }

  get inlineFormTarget(): string | null {
    return this.inlineFormScope && isEditorialTheme(this.currentThemeRef)
      ? inlineFormHeaderTarget(this.inlineFormScope)
      : null
  }

  // §4: the view's primary action — the create button UserViewCommon builds
  // with icon 'add' (or an equivalent DB-provided one). Rendered as the CTA
  // pill and removed from the toolbar sets below.
  get glass2PrimaryButton(): Button | null {
    if (!this.useGlass2RootLayout) return null
    if (isEditorialTheme(this.currentThemeRef)) {
      const telegram = this.buttons.find(
        (button) =>
          button.type === 'link' &&
          button.link.type === 'href' &&
          /^(https:\/\/t\.me\/|tg:\/\/user\?)/i.test(button.link.href),
      )
      if (telegram) return telegram
    }
    return (
      this.buttons.find(
        (button) =>
          button.icon === 'add' &&
          (button.type === 'link' ||
            button.type === 'callback' ||
            button.type === 'button-group'),
      ) ?? null
    )
  }

  get glass2PrimaryButtons(): Button[] {
    return this.glass2PrimaryButton ? [this.glass2PrimaryButton] : []
  }

  private get glass2PanelButtons() {
    const primary = this.glass2PrimaryButton
    const rest =
      primary === null
        ? this.buttons
        : this.buttons.filter((button) => button !== primary)
    return buttonsToPanelButtons(rest)
  }

  get glass2HelpButtons(): Button[] {
    return this.glass2PanelButtons.panelButtons.filter(isHelpButton)
  }

  get glass2SecondaryButtons(): Button[] {
    return this.glass2PanelButtons.panelButtons.filter(
      (button) => !isHelpButton(button),
    )
  }

  get glass2ExtraButtons(): Button[] {
    return [this.glass2PanelButtons.extraButton]
  }

  get extraButtons() {
    return [buttonsToPanelButtons(this.buttons).extraButton]
  }
  get fullscreenButtons() {
    return this.fullscreenButton ? [this.fullscreenButton] : []
  }
  // We want help button in a different place so we separate it from the rest.
  get helpButtons() {
    return buttonsToPanelButtons(this.buttons).panelButtons.filter(isHelpButton)
  }
  get headerButtons() {
    return buttonsToPanelButtons(this.buttons).panelButtons.filter(
      (button) => !isHelpButton(button),
    )
  }

  private get fullscreenButton(): Button | null {
    if (!this.view) {
      return null
    }
    return {
      type: 'link',
      variant: interfaceButtonVariant,
      icon: 'fullscreen',
      ...(isEditorialStudio(this.currentThemeRef)
        ? { tooltip: this.$t('open_fullscreen').toString() }
        : {}),
      link: {
        type: 'query',
        target: this.type === 'modal' ? 'top' : 'root',
        query: this.view,
      },
    }
  }

  private panelWidth = Number.POSITIVE_INFINITY

  get useCompactLayout() {
    return this.panelWidth < 480
  }

  get studioRecordActions() {
    return (
      this.useEditorialRecordLayout && isEditorialStudio(this.currentThemeRef)
    )
  }

  get studioTableActions() {
    return (
      this.useEditorialTableLayout && isEditorialStudio(this.currentThemeRef)
    )
  }

  get studioCompactActions() {
    return this.panelWidth < 920
  }

  private panelResizeObserver: ResizeObserver | null = null
  private onPanelResize() {
    const ref = this.$refs['headerPanel'] as HTMLElement | undefined
    const wasCompact = this.studioCompactActions
    this.panelWidth = ref?.offsetWidth ?? Number.POSITIVE_INFINITY
    if (
      this.studioCompactActions === wasCompact ||
      !(this.studioTableActions || this.studioRecordActions) ||
      !ref?.contains(document.activeElement)
    )
      return

    const selector = this.studioCompactActions
      ? '.studio-action-overflow__trigger'
      : '.editorial-panel-secondary :is(a[href], button:not(:disabled)), .editorial-table-action--secondary :is(a[href], button:not(:disabled))'
    void this.$nextTick(() => {
      if (document.activeElement === document.body) {
        ref.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
      }
    })
  }
  mounted() {
    if (this.$refs['headerPanel']) {
      this.onPanelResize()
      if (typeof ResizeObserver !== 'undefined') {
        /* eslint-disable-next-line @typescript-eslint/unbound-method */
        this.panelResizeObserver = new ResizeObserver(
          debounceTillAnimationFrame(() => this.onPanelResize()),
        )
        this.panelResizeObserver.observe(
          this.$refs['headerPanel'] as HTMLElement,
        )
      }
    }
  }

  beforeUnmount() {
    this.panelResizeObserver?.disconnect()
  }
}

export default toNative(HeaderPanel)
</script>

<style lang="scss" scoped>
.editorial-table-query {
  display: contents;
}

.header-panel {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.5rem;
  padding-top: 0.65rem;
  padding-right: 0.25rem; /* Other 0.25rem is from .buttons-panel margins, otherwise outline on click shows incorrectly */
  width: 100%;
  &.compact {
    padding: 0.5rem 0 0.5rem 0;
  }

  /* Root header spacing is tunable through the `header_padding_top` and
     `header_padding_bottom` settings; unset ones keep the values above. */
  &.is-root {
    padding-top: var(--HeaderPaddingTop, 0.65rem);
    padding-bottom: var(--HeaderPaddingBottom, 0.5rem);

    &.compact {
      padding-top: var(--HeaderPaddingTop, 0.5rem);
      padding-bottom: var(--HeaderPaddingBottom, 0.5rem);
    }
  }
}
.first-row {
  display: flex;
  flex-grow: 1;
  flex-direction: row;
  justify-content: space-between;
  align-items: stretch;
  overflow-x: hidden;
  color: var(--default-foregroundColor);
}
.second-row {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0 0.75rem;

  .second-row-button-panel {
    flex: 1;
    overflow-x: auto;
    overflow-y: hidden;

    :deep(.button-element) {
      flex-grow: 0;
      flex-shrink: 0;

      &:first-child {
        margin-left: auto;
      }
    }
  }
}

.left-part {
  flex: 1 0 13rem;
  overflow: hidden;
  .compact & {
    flex: 1 0 0;
  }

  > .left-slot {
    flex-shrink: 0;
    /* Looks like it should be a padding, but due to `overflow-hidden` mechanic it must be margin,
         see https://foobartel.com/tilrs/overflow-x-and-borders */
    margin: 0.25rem;
    margin-left: 0.5rem;
  }
}

.middle-part {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem;
  overflow-x: hidden;
  .compact & {
    padding-left: 0;
  }

  .userview-title {
    flex: 0 1 auto;
  }
}

.right-part {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-right: 0.75rem;
  padding-left: 0.25rem;
  overflow-x: auto;
  overflow-y: hidden;

  .compact & {
    overflow-x: hidden;
  }

  :deep(.button-element) {
    flex-shrink: 0;
  }

  .search-panel {
    flex-shrink: 0;
  }

  /* ArgumentEditor's selector */
  > :deep(span) {
    flex-shrink: 0;
  }
}

:deep(.buttons-panel) {
  flex-shrink: 0;
}

.userview-title-wrapper {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
  padding-right: 0.25rem;
  overflow-x: hidden;
}

.title-placeholder {
  margin: 0.5rem;
  margin-right: auto;
  border-radius: 1.8125rem;
  background: #efefef;
  width: 15rem;
  max-width: 100%;
  height: 1.25rem;
}

.userview-title {
  margin: 0.5rem;
  margin-right: auto;
  margin-left: 0;
  overflow: hidden;
  color: var(--MainTextColor);
  font-weight: 600;
  font-size: 1.25rem;
  font-family:
    Manrope,
    -apple-system,
    BlinkMacSystemFont,
    'SF Pro Display',
    'SF Pro Text',
    Inter,
    'Segoe UI',
    Roboto,
    'Helvetica Neue',
    Arial,
    sans-serif;
  text-overflow: ellipsis;
  white-space: pre;

  /* Same deal as the paddings above: `header_title_font_size` overrides the
     root title size only, nested and modal headers keep their own scale. */
  .header-panel.is-root & {
    font-size: var(--HeaderTitleFontSize, 1.25rem);
  }

  .header-panel:not(.is-root) & {
    padding-left: 0.7rem;
    white-space: nowrap;
  }
}

.fullscreen_button {
  cursor: pointer;
  border: none;
  background: none;
  color: var(--MainTextColor);
}

.placeholder-buttons {
  display: flex;
  gap: 0.5rem;
}
.placeholder-button {
  border-radius: 0.5rem;
  background-color: var(--default-backgroundDarker1Color);
  width: 5rem;
  height: 2rem;
}
</style>
