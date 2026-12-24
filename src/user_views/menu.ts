import type { Link } from '@/links'
import type { UserString } from '@/state/translations'
import type { ColorVariantAttribute } from '@/utils_colors'
import {
  themeVariantAttribute,
  colorVariantFromAttribute,
} from '@/utils_colors'

interface IMenuBase {
  name: UserString
  size?: number
}

interface IMenuBadge {
  value: unknown
  variant: ColorVariantAttribute
}

export interface IMenuLink extends IMenuBase {
  icon?: string
  link: Link
  badge?: IMenuBadge
}

export interface IMenuCategory extends IMenuBase {
  content: MenuValue[]
}

export type MenuValue = IMenuLink | IMenuCategory

export const parseMenuBadge = (badge: unknown): IMenuBadge | undefined => {
  if (typeof badge !== 'object' || badge === null || !('value' in badge)) {
    return undefined
  }

  return {
    value: badge.value,
    variant: colorVariantFromAttribute(
      'variant' in badge ? badge.variant : undefined,
      themeVariantAttribute('danger'),
    ),
  }
}
