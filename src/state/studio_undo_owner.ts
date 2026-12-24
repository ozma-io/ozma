import { apiUrl, instanceName } from '@/api'
import { isEditorialStudio } from '@/utils/glass2'
import type { IThemeRef } from '@/utils_colors'
import { CurrentAuth, type INoAuth } from './auth'

export function studioUndoOwner(rootState: unknown): string | null {
  const { auth, settings } = rootState as {
    auth: { current: CurrentAuth | INoAuth | null }
    settings: { currentThemeRef: IThemeRef | null }
  }
  const identity =
    auth.current instanceof CurrentAuth ? auth.current.decodedIdToken : null
  return identity?.sub && isEditorialStudio(settings.currentThemeRef)
    ? JSON.stringify([apiUrl, instanceName, identity.iss, identity.sub])
    : null
}
