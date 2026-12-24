import { Module, ActionContext } from 'vuex'
import * as R from 'ramda'
import FunDBAPI, {
  ITransaction,
  ITransactionResult,
  IEntityRef,
  IFieldRef,
  IEntity,
  RowId,
  SchemaName,
  FieldName,
  EntityName,
  IInsertEntityOp,
  IUpdateEntityOp,
  IDeleteEntityOp,
  IInsertEntityResult,
  IUpdateEntityResult,
  IDeleteEntityResult,
  TransactionOp,
} from '@ozma-io/ozmadb-js/client'

import { RecordSet, deepClone, mapMaybe, waitTimeout } from '@/utils'
import {
  IUpdatedValue,
  IFieldInfo,
  valueFromRaw,
  valueEquals,
  serializeValue,
} from '@/values'
import { findErrorUserData } from '@/api'
import { i18n } from '@/modules'
import { eventBus } from '@/eventBus'
import { attrToLink, linkHandler } from '@/links'
import type { IButtonConfirm } from '@/components/buttons/buttons'
import { clearPageMemo } from '@/session_cache'
import { hideToast, toast } from '@/components/ui/overlays/services'
import {
  restoreStudioUpdates,
  saveStudioUpdates,
  type StudioUndoEntry,
} from './studio_undo'
import { studioUndoOwner } from './studio_undo_owner'

export type ScopeName = string

export type AddedValues = Record<FieldName, IUpdatedValue>
export type UpdatedValues = Record<FieldName, IUpdatedValue>

export type AddedRowId = number

export interface IAddedEntry {
  // Scopes are used to split adds between different "windows" which can be closed separately,
  // dropping only unfinished entries bound to that particular scope.
  scope: ScopeName
  values: AddedValues
}

export type AutoSaveLock = number

export interface IAddedPosition {
  type: 'added'
  id: number
}

// Transient entries are entries which were just added, and we need to keep them in place
// till user view is closed. They might actually be gone, or not shown in current user
// view because of `WHERE` clause, or have a different ordering.
export interface ITransientPosition {
  type: 'transient'
  id: number
}

const maxNextAddedId = 2 ** 32

export interface IEntityChanges {
  // Reflected everywhere.
  updated: Record<RowId, UpdatedValues>
  // Reflected (in CombinedUserView) only in the user view where they were initially added.
  added: Record<AddedRowId, IAddedEntry>
  // Reflected in user views with FOR INSERT INTO "this entity"
  // (in future, possibly, also with FOR UPDATE OF as a relaxed variant).
  deleted: RecordSet<RowId>
}

const emptyUpdates: IEntityChanges = {
  updated: {},
  added: {},
  deleted: {},
}

export interface IInternalInsertEntityOp extends IInsertEntityOp {
  internalId: number
  entityInfo: IEntity
}

export interface IInternalUpdateEntityOp extends IUpdateEntityOp {
  entityInfo: IEntity
}

export interface ICombinedInsertEntityResult
  extends IInternalInsertEntityOp,
    IInsertEntityResult {}

export interface ICombinedUpdateEntityResult
  extends IInternalUpdateEntityOp,
    IUpdateEntityResult {
  id: RowId
}

export interface ICombinedDeleteEntityResult
  extends IDeleteEntityOp,
    IDeleteEntityResult {}

export type CombinedTransactionResult =
  | ICombinedInsertEntityResult
  | ICombinedUpdateEntityResult
  | ICombinedDeleteEntityResult

type InternalTransactionOp =
  | IInternalInsertEntityOp
  | IInternalUpdateEntityOp
  | IDeleteEntityOp

export interface IScope {
  addedCount: number
  locked: boolean // Locked scope can't be submitted until unlocked.
}

export class CurrentChanges {
  changes: Record<SchemaName, Record<EntityName, IEntityChanges>> = {}
  // Needed for determining whether there are changes for a given scope.
  scopes: Record<ScopeName, IScope> = {}
  // Needed for quick checking whether any entries are updated or deleted.
  updatedCount = 0
  deletedCount = 0

  get isEmpty() {
    return Object.entries(this.changes).length === 0
  }

  get addedCount() {
    return Object.values(this.scopes).reduce(
      (prev, scope) => prev + scope.addedCount,
      0,
    )
  }

  isScopeEmpty(scope: ScopeName) {
    return (
      this.updatedCount === 0 &&
      this.deletedCount === 0 &&
      (this.scopes[scope]?.addedCount ?? 0) === 0
    )
  }

  getOrCreateChanges(ref: IEntityRef): IEntityChanges {
    let entities = this.changes[ref.schema]
    if (entities === undefined) {
      entities = {}
      this.changes[ref.schema] = entities
    }

    let entity = entities[ref.name]
    if (entity === undefined) {
      entity = deepClone(emptyUpdates)
      entities[ref.name] = entity
    }

    return entity
  }

  resetUpdatedEntryValue(entityChanges: IEntityChanges, id: RowId) {
    const entry = entityChanges.updated[id]
    delete entityChanges.updated[id]
  }

  cleanupEntity(ref: IEntityRef, entityChanges: IEntityChanges) {
    if (
      Object.keys(entityChanges.updated).length === 0 &&
      Object.keys(entityChanges.added).length === 0 &&
      Object.keys(entityChanges.deleted).length === 0
    ) {
      const schemaChanges = this.changes[ref.schema]
      delete schemaChanges[ref.name]
      if (Object.keys(schemaChanges).length === 0) {
        delete this.changes[ref.schema]
      }
    }
  }

  changesForEntity(ref: IEntityRef): IEntityChanges {
    const entities = this.changes[ref.schema]
    if (entities === undefined) {
      return emptyUpdates
    }
    const changes = entities[ref.name]
    if (changes === undefined) {
      return emptyUpdates
    }
    return changes
  }
}

// Event handler which is notified about user view changes.
export interface IStagingEventHandler {
  updateField(
    fieldRef: IFieldRef,
    id: RowId,
    value: IUpdatedValue,
    meta?: unknown,
  ): void
  addEntry(entityRef: IEntityRef, id: AddedRowId, meta?: unknown): void
  setAddedField(
    fieldRef: IFieldRef,
    id: AddedRowId,
    value: IUpdatedValue,
    meta?: unknown,
  ): void
  deleteEntry(entityRef: IEntityRef, id: RowId, meta?: unknown): void
  resetUpdatedField(fieldRef: IFieldRef, id: RowId, meta?: unknown): void
  resetAddedEntry(entityRef: IEntityRef, id: AddedRowId, meta?: unknown): void
  resetDeleteEntry(entityRef: IEntityRef, id: RowId, meta?: unknown): void
  // Called after an added entry has been commited and assigned a database id.
  commitAddedEntry(
    entityRef: IEntityRef,
    id: AddedRowId,
    newId: RowId,
    meta?: unknown,
  ): void
}

export type StagingKey = string

export interface ISubmitResult {
  autoSave: boolean
  results: CombinedTransactionResult[]
}

export interface IStagingState {
  current: CurrentChanges
  nextAddedId: AddedRowId
  // Current submit promise
  currentSubmit: Promise<ISubmitResult> | null
  autoSaveTimeout: number | null
  autoSaveTimeoutId: NodeJS.Timeout | null
  lastAutoSaveLock: AutoSaveLock
  autoSaveLocks: Record<AutoSaveLock, null>
  handlers: Record<StagingKey, IStagingEventHandler>
  // Pending confirmations from fields marked with the `save_confirm` attribute.
  // Keyed by field and row, so editing the same cell twice asks only once.
  saveConfirms: Record<string, IButtonConfirm>
  // Auto-save is held back while a confirmation is pending: a dialog popping up
  // on its own a few seconds after the value was typed is the worst possible moment.
  saveConfirmLock: AutoSaveLock | null
  studioUndoHistory: StudioUndoEntry[]
  studioUndoPending: Promise<void> | null
  nextStudioUndoId: number
}

const askOnClose = (e: BeforeUnloadEvent) => {
  e.preventDefault()
  const msg = i18n.t('confirm_reset')
  e.returnValue = msg
  return msg
}

const stopAutoSave = ({ state, commit }: ActionContext<IStagingState, {}>) => {
  if (state.autoSaveTimeoutId !== null) {
    clearTimeout(state.autoSaveTimeoutId)
    commit('clearAutoSaveHandler')
  }
}

const startAutoSave = (context: ActionContext<IStagingState, {}>) => {
  const { state, commit, dispatch } = context
  stopAutoSave(context)

  if (state.autoSaveTimeout !== null) {
    const timeoutId = setTimeout(() => {
      void dispatch('submit', { autoSave: true })
    }, state.autoSaveTimeout)
    commit('setAutoSaveHandler', timeoutId)
  }
}

const checkAutoSave = (context: ActionContext<IStagingState, {}>) => {
  const { state } = context
  if (
    state.currentSubmit === null &&
    Object.keys(state.autoSaveLocks).length === 0
    //  && state.current.addedCount === 0 // disable autosave for new records
  ) {
    startAutoSave(context)
  } else {
    stopAutoSave(context)
  }
}

const checkCounters = async (context: ActionContext<IStagingState, {}>) => {
  const { state } = context
  if (state.current.isEmpty) {
    await context.dispatch('reset')
  } else {
    window.addEventListener('beforeunload', askOnClose)
    checkAutoSave(context)
  }
}

const validateValue = (
  info: IFieldInfo,
  value: unknown,
  allowSignedGroupedNumber?: boolean,
): IUpdatedValue => {
  return {
    rawValue: value,
    value: valueFromRaw(info, value, allowSignedGroupedNumber),
    ...(allowSignedGroupedNumber ? { allowSignedGroupedNumber } : {}),
  }
}

const getEntityInfo = async (
  context: ActionContext<IStagingState, {}>,
  ref: IEntityRef,
): Promise<IEntity> => {
  return context.dispatch('entities/getEntity', ref, { root: true })
}

const getFieldInfo = async (
  context: ActionContext<IStagingState, {}>,
  ref: IFieldRef,
): Promise<IFieldInfo> => {
  const entityInfo = await getEntityInfo(context, ref.entity)
  const fieldInfo = entityInfo.columnFields[ref.name]
  if (fieldInfo === undefined) {
    throw new Error(
      `No field info for field ${ref.entity.schema}.${ref.entity.name}.${ref.name}`,
    )
  }
  return fieldInfo
}

const getEmptyValues = (scope: ScopeName, entity: IEntity): UpdatedValues => {
  return Object.fromEntries(
    Object.entries(entity.columnFields)
      .filter(
        ([name, info]) => !(info.isNullable || info.defaultValue !== undefined),
      )
      .map(([name, info]) => {
        const value = { value: undefined, rawValue: '' }
        return [name, value]
      }),
  )
}

const entityChangesToOperations = async (
  context: ActionContext<IStagingState, {}>,
  scope: ScopeName | null,
  errorOnIncomplete: boolean,
): Promise<InternalTransactionOp[]> => {
  const nestedOps = await Promise.all(
    Object.entries(context.state.current.changes).map(
      async ([schemaName, entities]) => {
        const ret = await Promise.all(
          Object.entries(entities).map(async ([entityName, entityChanges]) => {
            try {
              const entity = {
                schema: schemaName,
                name: entityName,
              }
              const entityInfo = await getEntityInfo(context, entity)
              const updated = mapMaybe(([updatedIdStr, updatedFields]) => {
                const fields = mapMaybe(([name, change]) => {
                  if (change.value === undefined) {
                    if (!errorOnIncomplete) {
                      return undefined
                    } else {
                      throw new Error(
                        `Value for ${name} didn't pass validation`,
                      )
                    }
                  } else {
                    return [name, change.value]
                  }
                }, Object.entries(updatedFields))
                return {
                  type: 'update',
                  entity,
                  id: Number(updatedIdStr),
                  fields: Object.fromEntries(fields),
                  entityInfo,
                } as InternalTransactionOp
              }, Object.entries(entityChanges.updated))
              const added = mapMaybe(([addedIdStr, addedFields]) => {
                if (scope && scope !== addedFields.scope) {
                  return undefined
                }
                for (const [name, value] of Object.entries(
                  addedFields.values,
                )) {
                  if (value.value === undefined) {
                    if (!errorOnIncomplete) {
                      return undefined
                    } else {
                      throw new Error(
                        `Value for ${name} didn't pass validation`,
                      )
                    }
                  }
                }
                const fields = Object.entries(addedFields.values).map(
                  ([name, value]) => [name, value.value],
                )
                return {
                  type: 'insert',
                  entity,
                  internalId: Number(addedIdStr),
                  fields: Object.fromEntries(fields),
                  entityInfo,
                } as InternalTransactionOp
              }, Object.entries(entityChanges.added))
              const deleted = Object.keys(entityChanges.deleted).map(
                (deletedIdStr) => {
                  return {
                    type: 'delete',
                    entity,
                    id: Number(deletedIdStr),
                  } as InternalTransactionOp
                },
              )
              return [...updated, ...added, ...deleted]
            } catch (e) {
              throw new Error(
                `Invalid value for ${schemaName}.${entityName}: ${e}`,
              )
            }
          }),
        )
        return ret.flat(1)
      },
    ),
  )
  return nestedOps.flat(1)
}

const serializeValues = (
  entityInfo: IEntity,
  entries: Record<FieldName, unknown>,
): Record<FieldName, unknown> => {
  return Object.fromEntries(
    Object.entries(entries).map(([name, value]) => [
      name,
      serializeValue(entityInfo.columnFields[name].fieldType, value),
    ]),
  )
}

const internalOpToTransactionOp = (
  op: InternalTransactionOp,
): TransactionOp => {
  if (op.type === 'insert') {
    return {
      type: 'insert',
      entity: op.entity,
      fields: serializeValues(op.entityInfo, op.fields),
    }
  } else if (op.type === 'update') {
    return {
      type: 'update',
      entity: op.entity,
      id: op.id,
      fields: serializeValues(op.entityInfo, op.fields),
    }
  } else {
    return op
  }
}

const errorKey = 'staging'
const studioUndoToastId = 'studio-latest-update'

// App.vue handles the confirmation request and resolves the user's choice.
// If nobody listens (a stray context without the app shell), saving proceeds:
// hanging forever on an unanswered promise would lose the user's changes.
const askSaveConfirmation = (confirms: IButtonConfirm[]): Promise<boolean> => {
  const listeners = eventBus.all.get('confirm-save')
  if (!listeners || listeners.length === 0) {
    return Promise.resolve(true)
  }

  return new Promise((resolve) => {
    eventBus.emit('confirm-save', { confirms, resolve })
  })
}

const stagingModule: Module<IStagingState, {}> = {
  namespaced: true,
  state: {
    current: new CurrentChanges(),
    nextAddedId: 0,
    currentSubmit: null,
    lastAutoSaveLock: 0,
    autoSaveTimeout: null,
    autoSaveTimeoutId: null,
    autoSaveLocks: {},
    handlers: {},
    saveConfirms: {},
    saveConfirmLock: null,
    studioUndoHistory: [],
    studioUndoPending: null,
    nextStudioUndoId: 0,
  },
  mutations: {
    clear: (state) => {
      state.saveConfirms = {}
      if (state.saveConfirmLock !== null) {
        delete state.autoSaveLocks[state.saveConfirmLock]
        state.saveConfirmLock = null
      }
      state.current = new CurrentChanges()
    },
    setAutoSaveHandler: (state, timeoutId: NodeJS.Timeout) => {
      state.autoSaveTimeoutId = timeoutId
    },
    clearAutoSaveHandler: (state) => {
      state.autoSaveTimeoutId = null
    },
    setAutoSaveTimeout: (state, timeout: number | null) => {
      state.autoSaveTimeout = timeout
    },
    addAutoSaveLock: (state) => {
      state.autoSaveLocks[state.lastAutoSaveLock] = null
      state.lastAutoSaveLock++
    },
    removeAutoSaveLock: (state, lock: AutoSaveLock) => {
      delete state.autoSaveLocks[lock]
    },
    addSaveConfirm: (
      state,
      params: { key: string; confirm: IButtonConfirm },
    ) => {
      state.saveConfirms[params.key] = params.confirm
    },
    clearSaveConfirms: (state) => {
      state.saveConfirms = {}
    },
    setSaveConfirmLock: (state, lock: AutoSaveLock | null) => {
      state.saveConfirmLock = lock
    },
    startSubmit: (state, submit: Promise<ISubmitResult>) => {
      state.currentSubmit = submit
    },
    finishSubmit: (state) => {
      state.currentSubmit = null
    },

    lockScope: (state, scope: ScopeName) => {
      if (!state.current.scopes[scope]) return

      state.current.scopes[scope] = {
        ...state.current.scopes[scope],
        locked: true,
      }
    },

    unlockScope: (state, scope: ScopeName) => {
      if (!state.current.scopes[scope]) return

      state.current.scopes[scope] = {
        ...state.current.scopes[scope],
        locked: false,
      }
    },

    updateField: (
      state,
      params: {
        fieldRef: IFieldRef
        id: RowId
        value: unknown
        fieldInfo: IFieldInfo
        allowSignedGroupedNumber?: boolean
        studioUndoOwner?: string
      },
    ) => {
      const { fieldRef, id, value, fieldInfo, allowSignedGroupedNumber } =
        params

      const entityChanges = state.current.getOrCreateChanges(fieldRef.entity)
      let fields = entityChanges.updated[id]
      if (fields === undefined) {
        if (id in entityChanges.deleted) {
          throw new Error('Cannot update fields in deleted entry')
        }
        fields = {}
        entityChanges.updated[id] = fields
        state.current.updatedCount += 1
      }
      fields[fieldRef.name] = validateValue(
        fieldInfo,
        value,
        allowSignedGroupedNumber,
      )
      if (params.studioUndoOwner) {
        fields[fieldRef.name].studioUndoOwner = params.studioUndoOwner
      }
    },
    addEntry: (
      state,
      params: { scope: ScopeName; entityRef: IEntityRef; entityInfo: IEntity },
    ) => {
      const { scope, entityRef, entityInfo } = params

      const entityChanges = state.current.getOrCreateChanges(entityRef)
      const newEntry = {
        values: getEmptyValues(scope, entityInfo),
        scope,
      }

      const id = state.nextAddedId
      state.nextAddedId = (state.nextAddedId + 1) % maxNextAddedId
      entityChanges.added[id] = newEntry

      let scopeInfo = state.current.scopes[scope]
      if (scopeInfo === undefined) {
        scopeInfo = {
          addedCount: 0,
          locked: false,
        }
        state.current.scopes[scope] = scopeInfo
      }
      scopeInfo.addedCount += 1
    },
    setAddedField: (
      state,
      params: {
        fieldRef: IFieldRef
        id: AddedRowId
        value: unknown
        fieldInfo: IFieldInfo
        allowSignedGroupedNumber?: boolean
      },
    ) => {
      const { fieldRef, id, value, fieldInfo, allowSignedGroupedNumber } =
        params

      const entityChanges = state.current.getOrCreateChanges(fieldRef.entity)
      const added = entityChanges.added[id]
      if (added === undefined) {
        throw new Error(`New entity id ${id} is not found`)
      }
      added.values[fieldRef.name] = validateValue(
        fieldInfo,
        value,
        allowSignedGroupedNumber,
      )
    },
    deleteEntry: (state, params: { entityRef: IEntityRef; id: RowId }) => {
      const { entityRef, id } = params
      const entityChanges = state.current.getOrCreateChanges(entityRef)
      const deleted = entityChanges.deleted[id]
      if (deleted === undefined) {
        entityChanges.deleted[id] = null
        if (id in entityChanges.updated) {
          state.current.resetUpdatedEntryValue(entityChanges, id)
        }
        state.current.deletedCount += 1
      }
    },
    resetUpdatedField: (state, params: { fieldRef: IFieldRef; id: RowId }) => {
      const { fieldRef, id } = params

      if (state.currentSubmit !== null) {
        throw new Error('Resetting changes is forbidden while submitting')
      }

      const entityChanges = state.current.getOrCreateChanges(fieldRef.entity)
      const fieldUpdates = entityChanges.updated[id]
      if (fieldUpdates === undefined) {
        return
      }
      const update = fieldUpdates[fieldRef.name]
      if (update !== undefined) {
        delete fieldUpdates[fieldRef.name]
        if (Object.keys(fieldUpdates).length === 0) {
          state.current.resetUpdatedEntryValue(entityChanges, id)
          state.current.cleanupEntity(fieldRef.entity, entityChanges)
        }
        state.current.updatedCount -= 1
      }
    },
    resetAddedEntry: (
      state,
      params: { entityRef: IEntityRef; id: AddedRowId },
    ) => {
      const { entityRef, id } = params

      if (state.currentSubmit !== null) {
        throw new Error('Resetting changes is forbidden while submitting')
      }

      const entityChanges = state.current.getOrCreateChanges(entityRef)
      const entry = entityChanges.added[id]
      if (entry === undefined) {
        // Next line is workaround for some compex case with submitting on route change.
        state.current.cleanupEntity(entityRef, entityChanges)
        return
      }
      delete entityChanges.added[id]

      const scope = state.current.scopes[entry.scope]
      scope.addedCount -= 1
      if (scope.addedCount === 0) {
        delete state.current.scopes[entry.scope]
      }
      state.current.cleanupEntity(entityRef, entityChanges)
    },
    resetDeleteEntry: (
      state,
      { entityRef, id }: { entityRef: IEntityRef; id: RowId },
    ) => {
      if (state.currentSubmit !== null) {
        throw new Error('Resetting changes is forbidden while submitting')
      }

      const entityChanges = state.current.getOrCreateChanges(entityRef)
      if (id in entityChanges.deleted) {
        delete entityChanges.deleted[id]
        state.current.cleanupEntity(entityRef, entityChanges)
        state.current.deletedCount -= 1
      }
    },

    setHandler: (
      state,
      { key, handler }: { key: StagingKey; handler: IStagingEventHandler },
    ) => {
      state.handlers[key] = handler
    },
    removeHandler: (state, key: StagingKey) => {
      delete state.handlers[key]
    },
    keepStudioUndo: (state, entry: Omit<StudioUndoEntry, 'id'>) => {
      const ownHistory = state.studioUndoHistory.filter(
        (item) => item.owner === entry.owner,
      )
      state.studioUndoHistory = [
        { ...entry, id: ++state.nextStudioUndoId },
        ...ownHistory.slice(0, 9),
      ]
    },
    forgetStudioUndo: (state, id: number) => {
      state.studioUndoHistory = state.studioUndoHistory.filter(
        (entry) => entry.id !== id,
      )
    },
    setStudioUndoPending: (state, pending: Promise<void> | null) => {
      state.studioUndoPending = pending
    },
  },
  actions: {
    updateField: async (
      context,
      args: {
        fieldRef: IFieldRef
        id: RowId
        value: unknown
        allowSignedGroupedNumber?: boolean
        studioUndo?: boolean
        meta?: unknown
      },
    ) => {
      const { state, commit } = context
      const fieldInfo = await getFieldInfo(context, args.fieldRef)
      const owner = args.studioUndo ? studioUndoOwner(context.rootState) : null
      commit('updateField', { ...args, fieldInfo, studioUndoOwner: owner })
      await checkCounters(context)

      // Vuex is stupid, so we need to re-fetch the value.
      const value = state.current.getOrCreateChanges(args.fieldRef.entity)
        .updated[args.id][args.fieldRef.name]
      Object.values(state.handlers).forEach((handler) =>
        handler.updateField(args.fieldRef, args.id, value, args.meta),
      )
    },
    addEntry: async (
      context,
      args: {
        scope: ScopeName
        entityRef: IEntityRef
        meta?: unknown
      },
    ): Promise<AddedRowId> => {
      const { state, commit } = context
      const entityInfo = await getEntityInfo(context, args.entityRef)
      commit('addEntry', { ...args, entityInfo })
      // UGH. We'd like to return new id from `addEntry` instead.
      const newId =
        state.nextAddedId === 0 ? maxNextAddedId : state.nextAddedId - 1
      await checkCounters(context)

      Object.values(state.handlers).forEach((handler) =>
        handler.addEntry(args.entityRef, newId, args.meta),
      )

      return newId
    },
    setAddedField: async (
      context,
      args: {
        fieldRef: IFieldRef
        id: AddedRowId
        value: unknown
        allowSignedGroupedNumber?: boolean
        meta?: unknown
      },
    ) => {
      const { state, commit } = context
      const fieldInfo = await getFieldInfo(context, args.fieldRef)
      commit('setAddedField', { ...args, fieldInfo })
      await checkCounters(context)

      // Vuex is stupid, so we need to re-fetch the value.
      const value = state.current.getOrCreateChanges(args.fieldRef.entity)
        .added[args.id].values[args.fieldRef.name]
      Object.values(state.handlers).forEach((handler) =>
        handler.setAddedField(args.fieldRef, args.id, value, args.meta),
      )
    },
    deleteEntry: async (
      context,
      args: { entityRef: IEntityRef; id: RowId; meta?: unknown },
    ) => {
      const { state, commit } = context
      commit('deleteEntry', args)
      await checkCounters(context)

      // Vuex is stupid, so we need to re-fetch the value.
      Object.values(state.handlers).forEach((handler) =>
        handler.deleteEntry(args.entityRef, args.id, args.meta),
      )
    },
    askAndReset: async ({ state, dispatch }) => {
      if (state.current.isEmpty) {
        return true
      }

      const msg = i18n.t('confirm_reset')
      // eslint-disable-next-line
      if (confirm(msg)) {
        await dispatch('reset')
        return true
      } else {
        return false
      }
    },
    reset: (context) => {
      const { state, commit } = context

      for (const [schemaName, schemaChanges] of Object.entries(
        state.current.changes,
      )) {
        for (const [entityName, entityChanges] of Object.entries(
          schemaChanges,
        )) {
          const entityRef = {
            schema: schemaName,
            name: entityName,
          }

          for (const [rawId, updated] of Object.entries(
            entityChanges.updated,
          )) {
            for (const fieldName of Object.keys(updated)) {
              const fieldRef = {
                entity: entityRef,
                name: fieldName,
              }
              const id = Number(rawId)
              Object.values(state.handlers).forEach((handler) =>
                handler.resetUpdatedField(fieldRef, id),
              )
            }
          }

          for (const rawId of Object.keys(entityChanges.added)) {
            const id = Number(rawId)
            Object.values(state.handlers).forEach((handler) =>
              handler.resetAddedEntry(entityRef, id),
            )
          }

          for (const rawId of Object.keys(entityChanges.deleted)) {
            const id = Number(rawId)
            Object.values(state.handlers).forEach((handler) =>
              handler.resetDeleteEntry(entityRef, id),
            )
          }
        }
      }

      commit('clear')
      stopAutoSave(context)
      window.removeEventListener('beforeunload', askOnClose)
    },
    // `dontNotify` is used to avoid notifying user views that changes were reset.
    // It is used after a reload, because there is a period between a successful submit and user view reload
    // when there are no changes in the store, but user view should maintain changed values until
    // reloaded.
    // For updates and deletes this is easy enough -- just don't notify about a reset.
    // For inserts this is more difficult -- we need to explicitly tell a user view about inserted
    // entry, so that further field updates in that period are indeed reported as updates to the new
    // inserted entry.
    resetUpdatedField: async (
      context,
      args: {
        fieldRef: IFieldRef
        id: RowId
        dontNotify?: boolean
        meta?: unknown
      },
    ) => {
      const { commit, state } = context
      if (!args.dontNotify) {
        Object.values(state.handlers).forEach((handler) =>
          handler.resetUpdatedField(args.fieldRef, args.id, args.meta),
        )
      }
      commit('resetUpdatedField', args)
      await checkCounters(context)
    },
    resetAddedEntry: async (
      context,
      args: {
        entityRef: IEntityRef
        id: AddedRowId
        dontNotify?: boolean
        meta?: unknown
      },
    ) => {
      const { commit, state } = context
      if (!args.dontNotify) {
        Object.values(state.handlers).forEach((handler) =>
          handler.resetAddedEntry(args.entityRef, args.id, args.meta),
        )
      }
      commit('resetAddedEntry', args)
      await checkCounters(context)
    },
    resetDeleteEntry: async (
      context,
      args: {
        entityRef: IEntityRef
        id: RowId
        dontNotify?: boolean
        meta?: unknown
      },
    ) => {
      const { commit, state } = context
      if (!args.dontNotify) {
        Object.values(state.handlers).forEach((handler) =>
          handler.resetDeleteEntry(args.entityRef, args.id, args.meta),
        )
      }
      commit('resetDeleteEntry', args)
      await checkCounters(context)
    },
    clearAdded: async (
      { state, dispatch },
      params: {
        scope?: ScopeName // If specified, clears only entries which have this scope.
      },
    ) => {
      const { scope } = params
      for (const [schema, entities] of Object.entries(state.current.changes)) {
        for (const [entity, entityChanges] of Object.entries(entities)) {
          for (const [addedIdStr, addedEntry] of Object.entries(
            entityChanges.added,
          )) {
            if (scope === undefined || scope === addedEntry.scope) {
              // Not sure about safety of parallel "resetAddedEntry" dispatches
              // and they are almost instant anyway, so awaits in loop are fine.
              // eslint-disable-next-line
              await dispatch('resetAddedEntry', {
                entityRef: { schema, name: entity },
                id: Number(addedIdStr),
              })
            }
          }
        }
      }
    },
    clearUnchanged: async (context, ops: CombinedTransactionResult[]) => {
      const { state, dispatch } = context
      await Promise.all(
        ops.map(async (op) => {
          const entityChanges =
            state.current.changes[op.entity.schema][op.entity.name]
          if (op.type === 'insert') {
            if (op.id !== null) {
              Object.values(state.handlers).forEach((handler) =>
                handler.commitAddedEntry(op.entity, op.internalId, op.id!),
              )
              const addedValues = entityChanges.added[op.internalId]
              await Promise.all(
                Object.entries(addedValues.values).map(
                  async ([fieldName, newValue]) => {
                    const maybeOldValue = op.fields[fieldName]
                    const valueType =
                      op.entityInfo.columnFields[fieldName].valueType
                    if (
                      !valueEquals(valueType, maybeOldValue, newValue.value)
                    ) {
                      await dispatch('updateField', {
                        fieldRef: { entity: op.entity, name: fieldName },
                        id: op.id,
                        value: newValue.rawValue,
                        allowSignedGroupedNumber:
                          newValue.allowSignedGroupedNumber,
                      })
                    }
                  },
                ),
              )
              await dispatch('resetAddedEntry', {
                entityRef: op.entity,
                id: op.internalId,
                dontNotify: true,
              })
            } else {
              // This means some trigger cancelled INSERT operation. We can't do much here -- be honest
              // and just report that the entry is gone.
              await dispatch('resetAddedEntry', {
                entityRef: op.entity,
                id: op.internalId,
              })
            }
          } else if (op.type === 'update') {
            const updatedValues = entityChanges.updated[op.id]
            await Promise.all(
              Object.entries(updatedValues).map(
                async ([fieldName, newValue]) => {
                  const maybeOldValue = op.fields[fieldName]
                  const valueType =
                    op.entityInfo.columnFields[fieldName].valueType
                  if (valueEquals(valueType, maybeOldValue, newValue.value)) {
                    await dispatch('resetUpdatedField', {
                      fieldRef: { entity: op.entity, name: fieldName },
                      id: op.id,
                      dontNotify: true,
                    })
                  }
                },
              ),
            )
          } else if (op.type === 'delete') {
            await dispatch('resetDeleteEntry', {
              entityRef: op.entity,
              id: op.id,
              dontNotify: true,
            })
          }
        }),
      )
    },

    registerSaveConfirm: (
      context,
      params: { key: string; confirm: IButtonConfirm },
    ) => {
      const { state, commit } = context
      if (state.saveConfirms[params.key] !== undefined) {
        return
      }

      commit('addSaveConfirm', params)
      if (state.saveConfirmLock === null) {
        // Must stay synchronous: a concurrent call has to see the lock, or it takes
        // a second one that nobody releases.
        const lock = state.lastAutoSaveLock
        commit('addAutoSaveLock')
        commit('setSaveConfirmLock', lock)
        checkAutoSave(context)
      }
    },
    releaseSaveConfirms: async (context) => {
      const { state, commit, dispatch } = context
      commit('clearSaveConfirms')
      if (state.saveConfirmLock !== null) {
        const lock = state.saveConfirmLock
        commit('setSaveConfirmLock', null)
        await dispatch('removeAutoSaveLock', lock)
      }
    },
    addAutoSaveLock: (context) => {
      const id = context.state.lastAutoSaveLock
      context.commit('addAutoSaveLock')
      checkAutoSave(context)
      return id
    },
    removeAutoSaveLock: (context, id: AutoSaveLock) => {
      context.commit('removeAutoSaveLock', id)
      checkAutoSave(context)
    },
    submitIfNeeded: async (
      context,
      params: {
        scope?: ScopeName
        autoSave?: boolean
        preReload?: () => Promise<void>
        errorOnIncomplete?: boolean
      },
    ): Promise<ISubmitResult> => {
      const { state, dispatch } = context
      if (state.current.isEmpty) {
        const autoSave = params.autoSave ?? false
        return { autoSave, results: [] }
      }
      return dispatch('submit', params)
    },
    undoStudioUpdate: async (
      { state, rootState, commit, dispatch },
      id?: number,
    ) => {
      const owner = studioUndoOwner(rootState)
      if (!owner || state.studioUndoPending) return
      const latest = state.studioUndoHistory.find(
        (entry) => entry.owner === owner,
      )
      if (!latest || (id !== undefined && latest.id !== id)) return
      if (!state.current.isEmpty || state.currentSubmit) {
        toast(i18n.t('studio_undo_pending'), { variant: 'warning' })
        return
      }

      const pending = (async () => {
        try {
          const status = await dispatch(
            'callApi',
            { func: (api: FunDBAPI) => restoreStudioUpdates(api, latest) },
            { root: true },
          )
          commit('forgetStudioUndo', latest.id)
          hideToast(studioUndoToastId)
          toast(
            i18n.t(
              status === 'restored'
                ? 'studio_undo_done'
                : 'studio_undo_conflict',
            ),
            {
              variant: status === 'restored' ? 'success' : 'warning',
            },
          )
          void dispatch('reload', undefined, { root: true })
        } catch {
          toast(i18n.t('studio_undo_failed'), { variant: 'danger' })
        }
      })()
      commit('setStudioUndoPending', pending)
      try {
        await pending
      } finally {
        commit('setStudioUndoPending', null)
      }
    },
    submit: async (
      context,
      params: {
        scope?: ScopeName
        autoSave?: boolean
        preReload?: () => Promise<void>
        errorOnIncomplete?: boolean
      },
    ): Promise<ISubmitResult> => {
      const { state, commit, dispatch, rootState } = context
      const autoSave = params.autoSave ?? false

      if (params.scope && state.current.scopes[params.scope]?.locked) {
        return { autoSave, results: [] }
      }
      if (state.studioUndoPending) await state.studioUndoPending

      if (state.currentSubmit !== null) {
        try {
          await state.currentSubmit
        } catch (e) {
          // pass
        }
      }

      commit('errors/resetErrors', errorKey, { root: true })

      let ops: InternalTransactionOp[]
      try {
        ops = await entityChangesToOperations(
          context,
          params.scope ?? null,
          params.errorOnIncomplete ?? false,
        )
      } catch (e) {
        commit(
          'errors/pushError',
          { key: errorKey, error: String(e) },
          { root: true },
        )
        throw e
      }
      if (ops.length === 0) {
        if (params.preReload) {
          await params.preReload()
        }
        return { autoSave, results: [] }
      }

      // Fields marked with `save_confirm` ask before the transaction goes out.
      // Declining keeps the changes in the form: the user can fix the value
      // instead of losing what was typed.
      const saveConfirms = Object.values(state.saveConfirms)
      if (saveConfirms.length > 0) {
        const confirmed = await askSaveConfirmation(saveConfirms)
        if (!confirmed) {
          return { autoSave, results: [] }
        }
        await dispatch('releaseSaveConfirms')
      }

      const action: ITransaction = {
        operations: ops.map(internalOpToTransactionOp),
      }
      const owner =
        saveConfirms.length === 0 ? studioUndoOwner(rootState) : null
      const mayRecordUndo =
        owner &&
        ops.every((operation) => {
          if (operation.type !== 'update' || typeof operation.id !== 'number') {
            return false
          }
          const fields =
            state.current.changes[operation.entity.schema]?.[
              operation.entity.name
            ]?.updated[operation.id]
          const names = Object.keys(operation.fields)
          return (
            names.length > 0 &&
            names.every((name) => fields?.[name]?.studioUndoOwner === owner)
          )
        })

      let preReloadError: unknown

      const submit = (async (): Promise<ISubmitResult> => {
        await waitTimeout() // Delay promise so that it gets saved to `pending` first.
        let result: ITransactionResult | Error
        let undo: StudioUndoEntry['operations'] = []
        try {
          const saved: Awaited<ReturnType<typeof saveStudioUpdates>> =
            await dispatch(
              'callApi',
              {
                func: (api: FunDBAPI) =>
                  saveStudioUpdates(api, action, mayRecordUndo ? owner : null),
              },
              { root: true },
            )
          result = saved.result
          undo = saved.undo
        } catch (e) {
          if (e instanceof Error) {
            result = e
          } else {
            throw e
          }
        }

        if (!(result instanceof Error)) {
          commit('errors/resetErrors', errorKey, { root: true })
          eventBus.emit('close-all-toasts')
          clearPageMemo()

          try {
            if (params.preReload) {
              await params.preReload()
            }
          } catch (e) {
            console.error('Error while commiting', e)
            preReloadError = e
          }
        }

        commit('finishSubmit')
        if (!(result instanceof Error)) {
          const opResults = R.zipWith(
            (op, res) => ({ ...op, ...res }) as CombinedTransactionResult,
            ops,
            result.results,
          )
          await dispatch('clearUnchanged', opResults)

          if (owner && undo.length > 0) {
            commit('keepStudioUndo', { owner, operations: undo })
            const id = state.nextStudioUndoId
            toast(i18n.t('studio_undo_saved'), {
              id: studioUndoToastId,
              action: {
                label: i18n.t('studio_undo_action'),
                handler: () => void dispatch('undoStudioUpdate', id),
              },
            })
          }

          return { autoSave, results: opResults }
        } else {
          const retLink = attrToLink(findErrorUserData(result), {
            defaultTarget: 'root',
            defaultToastTitle: i18n.t('exception_in_action'),
          })
          if (retLink !== null) {
            const handler = linkHandler(retLink, {
              // Break save cycles in this way.
              resetChangesOnGoto: true,
            })
            // Wait till we finish with the current submit.
            void (async () => {
              try {
                await state.currentSubmit
              } catch (e) {
                // pass
              }
              await handler.handler()
            })()
          } else {
            commit(
              'errors/setError',
              { key: errorKey, error: result.message },
              { root: true },
            )
          }
          throw result
        }
      })()
      commit('startSubmit', submit)

      const ret = await submit
      if (preReloadError) {
        throw preReloadError
      }
      return ret
    },
  },
}

export default stagingModule
