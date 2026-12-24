import { toNative } from 'vue-facing-decorator'
import type { App, Component } from 'vue'
import type { Vue } from 'vue-facing-decorator'

import { isIOS, isMobile } from '@/utils'
import { IUserViewHandler } from '@/user_views/combined'

/* This defines an attribute, `UserView`, which is used on all user view components.
 * We use it to pass an optional constructor for LocalUserView descendant to an enclosing component `UserView.vue`.
 * LocalUserView contains all the state of this user view which must be passed between reloads, e.g. what rows are
 * currently selected. Enclosing component manages its lifetime and passes previous instances of local state
 * (`oldLocal` argument), from which current state can be re-initialized.
 *
 * To accomplish this we add an extra value, `localConstructor`, to the user view constructor object.
 */
export interface IUserViewOptions<
  ValueT,
  RowT,
  ViewT,
  T extends IUserViewHandler<ValueT, RowT, ViewT>,
> {
  handler?: T
  useLazyLoad?: boolean
}

export type IUserViewConstructor<
  V extends InstanceType<typeof Vue> = InstanceType<typeof Vue>,
> = Component<V> & {
  handler?: IUserViewHandler<any, any, any>
  useLazyLoad?: boolean
}

export const UserView = <
  ValueT,
  RowT,
  ViewT,
  T extends IUserViewHandler<ValueT, RowT, ViewT>,
>(
  opts?: IUserViewOptions<ValueT, RowT, ViewT, T>,
) => {
  return <VC extends new () => InstanceType<typeof Vue>>(constructor: VC) => {
    const constructorMut = toNative(constructor) as VC & IUserViewConstructor
    if (opts !== undefined) {
      if (opts.handler !== undefined) {
        constructorMut.handler = opts.handler
      }

      if (opts.useLazyLoad !== undefined) {
        constructorMut.useLazyLoad = opts.useLazyLoad
      }
    }
    return constructor
  }
}

export const VueIsMobile = {
  install(app: App) {
    Object.defineProperties(app.config.globalProperties, {
      $isMobile: { get: () => isMobile },
      $isIOS: { get: () => isIOS },
    })
  },
}

declare module 'vue' {
  interface ComponentCustomProperties {
    $isMobile: boolean
    $isIOS: boolean
  }
}
