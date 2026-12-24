<i18n>
  {
    "en": {
      "invalid_create_mode": "Menu doesn't support create mode",
      "invalid_new_menu_value": "Invalid array-style menu value",
      "invalid_menu": "Invalid data format for menu"
    },
    "ru": {
      "invalid_create_mode": "Меню не поддерживает режим создания",
      "invalid_new_menu_value": "Неверное значение меню-массива",
      "invalid_menu": "Неверный формат данных для меню"
    },
    "es": {
      "invalid_create_mode": "El menú no admite el modo de creación",
      "invalid_new_menu_value": "El valor de menú de estilo de matriz no está válido",
      "invalid_menu": "El formato de datos no está válido para el menú"
    }
  }
</i18n>

<template>
  <div
    :class="[
      'menu_container',
      {
        menu_container__centered: isCentered && !editorialMenu,
        'editorial-menu': editorialMenu,
        'editorial-menu--centered':
          isCentered && editorialMenu && !useEditorialGrid,
        'is-mobile': $isMobile,
      },
    ]"
  >
    <UiContainer class="menu-b-container">
      <UiRow
        :class="{
          'oz:justify-center!': isCentered && !useEditorialGrid,
          'editorial-menu-grid': useEditorialGrid,
          'editorial-menu-panel-row': editorialMenu && !useEditorialGrid,
        }"
      >
        <UiCol v-if="typeof entriesOrError === 'string'" cols="12">
          <span>
            {{ entriesOrError }}
          </span>
        </UiCol>
        <MenuEntry
          v-for="(entry, index) in entriesOrError"
          v-else
          :key="index"
          :entry="entry"
          :editorial-menu="editorialMenu"
          :editorial-grid="useEditorialGrid"
          @goto="$emit('goto', $event)"
        />
      </UiRow>
    </UiContainer>
  </div>
</template>

<script lang="ts">
import { toNative, Component } from 'vue-facing-decorator'
import * as R from 'ramda'

import { tryDicts, mapMaybe } from '@/utils'
import type { IThemeRef } from '@/utils_colors'
import { isEditorialTheme } from '@/utils/glass2'
import { UserView } from '@/components'
import { namespace } from '@/state/decorators'
import BaseUserView, {
  type IBaseValueExtra,
  type IBaseRowExtra,
  type IBaseViewExtra,
} from '@/components/BaseUserView'
import MenuEntry from '@/components/views/menu/MenuEntry.vue'
import type { IMenuLink, MenuValue } from '@/user_views/menu'
import { parseMenuBadge } from '@/user_views/menu'
import { attrToLink, IAttrToLinkOpts } from '@/links'
import { currentValue, valueToPunnedText } from '@/user_views/combined'
import { rawToUserString, UserString } from '@/state/translations'

const settings = namespace('settings')

@UserView()
@Component({ emits: ['goto'], components: { MenuEntry } })
export class UserViewMenu extends BaseUserView<
  IBaseValueExtra,
  IBaseRowExtra,
  IBaseViewExtra
> {
  @settings.State('currentThemeRef') currentThemeRef!: IThemeRef | null

  get editorialMenu(): boolean {
    return isEditorialTheme(this.currentThemeRef)
  }

  get useEditorialGrid(): boolean {
    const source = this.uv.args.source
    return (
      this.editorialMenu &&
      source.type === 'named' &&
      source.ref.schema === 'user' &&
      source.ref.name === 'main'
    )
  }

  get linkOpts(): IAttrToLinkOpts {
    return {
      homeSchema: this.uv.homeSchema ?? undefined,
      defaultTarget: 'root',
    }
  }

  get isCentered(): boolean {
    if (this.$isMobile) {
      return false
    }
    const isCentered = R.pathOr(false, ['attributes', 'menu_centered'], this.uv)
    if (typeof isCentered === 'boolean') {
      return isCentered
    }
    return false
  }

  private convertNewMenuEntries(entries: unknown[]): MenuValue[] {
    return mapMaybe((entry) => {
      if (typeof entry !== 'object' || entry === null) {
        return undefined
      }
      const ret = this.convertNewMenuEntry(entry as Record<string, unknown>)
      if (ret === null) {
        return undefined
      } else {
        return ret
      }
    }, entries)
  }

  private convertNewMenuEntry(
    entry: Record<string, unknown>,
  ): MenuValue | null {
    const name = rawToUserString(entry.name)
    if (name === null) {
      return null
    }
    const base: { name: UserString; size?: number } = { name }
    if ('size' in entry) {
      const size = Number(entry.size)
      if (!Number.isNaN(size)) {
        base.size = size
      }
    }

    if ('content' in entry) {
      if (!(entry.content instanceof Array)) {
        return null
      }
      const content = this.convertNewMenuEntries(entry.content)
      return { ...base, content }
    } else {
      const ref = attrToLink(entry, this.linkOpts)
      if (ref === null) return null

      let icon
      if (typeof entry.icon === 'string') {
        icon = entry.icon
      }

      return { ...base, icon, badge: parseMenuBadge(entry.badge), link: ref }
    }
  }

  private buildNewMenu(): MenuValue[] | string {
    if (this.uv.info.columns[0].valueType.type !== 'json') {
      return this.$t('invalid_new_menu_value').toString()
    }
    return this.uv
      .mapVisibleRows((row) => {
        const rawMenu = currentValue(row.values[0])
        if (rawMenu instanceof Array) {
          return this.convertNewMenuEntries(rawMenu)
        } else if (typeof rawMenu === 'object' && rawMenu !== null) {
          const ret = this.convertNewMenuEntry(
            rawMenu as Record<string, unknown>,
          )
          if (ret === null) {
            return []
          } else {
            return [ret]
          }
        } else {
          return []
        }
      })
      .flat()
  }

  private buildOldMenu(): MenuValue[] | string {
    const viewAttrs = this.uv.attributes

    const categoryColumnInfo = this.uv.info.columns[0]
    const categoriesAttrs = this.uv.columnAttributes[0]
    const buttonColumnInfo = this.uv.info.columns[1]
    const buttonsAttrs = this.uv.columnAttributes[1]

    const categories = new Map<
      string,
      { index: number; content: IMenuLink[] }
    >()
    this.uv.rows!.forEach((row, rowI) => {
      if (row.deleted) {
        return
      }

      const rowAttrs = row.attributes === undefined ? {} : row.attributes
      const getRowAttr = (name: string) => tryDicts(name, rowAttrs, viewAttrs)

      const categoryCell = row.values[0]
      const categoryName = valueToPunnedText(
        categoryColumnInfo.valueType,
        categoryCell,
      )
      let category = categories.get(categoryName)
      if (category === undefined) {
        category = {
          index: rowI,
          content: [],
        }
        categories.set(categoryName, category)
      }

      const buttonCell = row.values[1]
      const buttonName = valueToPunnedText(
        buttonColumnInfo.valueType,
        buttonCell,
      )
      const buttonAttrs = buttonCell.attributes || {}
      const getButtonAttr = (name: string) =>
        tryDicts(name, buttonAttrs, buttonsAttrs, rowAttrs, viewAttrs)

      const toQuery = attrToLink(getButtonAttr('link'), this.linkOpts)
      if (toQuery === null) {
        return
      }

      const button: IMenuLink = {
        name: buttonName,
        link: toQuery,
      }
      category.content.push(button)
    })
    return Array.from(categories.entries())
      .sort(([nameA, a], [nameB, b]) => a.index - b.index)
      .map(([name, x]) => ({ name, content: x.content }))
  }

  get entriesOrError(): MenuValue[] | string {
    if (this.uv.rows === null) {
      return this.$t('invalid_create_mode').toString()
    } else if (this.uv.info.columns.length === 1) {
      return this.buildNewMenu()
    } else if (this.uv.info.columns.length === 2) {
      return this.buildOldMenu()
    } else {
      return this.$t('invalid_menu').toString()
    }
  }
}

export default toNative(UserViewMenu)
</script>

<style lang="scss" scoped>
.menu_container {
  background-color: var(--userview-background-color);
  padding: 3rem 4rem 0 4rem;
  max-height: 100%;
  overflow-y: auto;

  &.is-mobile {
    padding: 2rem 1rem 0 1rem;

    :deep(.layout-row) {
      margin: 0;
    }
  }
}

.menu_container__centered {
  display: flex;
  justify-content: center;
  align-items: center;
  padding-bottom: 39px; /* To compensate header's height */
  width: 100%;
  height: 100%;

  :deep(.layout-container) {
    margin: auto 0;
  }
}

.menu-b-container {
  padding: 0%;
  max-width: 100%;
}

.layout-row {
  display: flex;
  flex-wrap: wrap;
}

@media screen and (orientation: portrait) {
  @media screen and (max-width: 575px) {
    .menu_container {
      margin-top: 0;
    }
  }
}

#app .editorial-menu {
  padding: 8px 24px 24px;
  width: 100%;

  .menu-b-container {
    width: 100%;
  }

  &.editorial-menu--centered .menu-b-container {
    max-width: 1200px;
  }

  .editorial-menu-panel-row {
    row-gap: 10px;
    margin: 0;
  }

  .editorial-menu-grid {
    --menu-grid-gap: 14px;
    --menu-track-min: max(286px, calc((100% - 3 * var(--menu-grid-gap)) / 4));

    display: grid;
    grid-template-columns: repeat(
      auto-fit,
      minmax(min(100%, var(--menu-track-min)), 1fr)
    );
    align-items: start;
    gap: var(--menu-grid-gap);
    margin: 0;
  }

  @media (width < 920px) {
    padding-inline: 16px;
  }

  @media (width < 600px) {
    padding-inline: 12px;

    .editorial-menu-grid {
      --menu-grid-gap: 10px;
    }
  }
}
</style>
