import type FunDBAPI from '@ozma-io/ozmadb-js/client'
import type {
  ITransaction,
  ITransactionResult,
  IUpdateEntityOp,
} from '@ozma-io/ozmadb-js/client'
import { z } from 'zod'

const actionRef = { schema: 'funapp', name: 'studio_reversible_update' }
const capabilitiesSchema = z.object({
  status: z.literal('available'),
  version: z.literal(1),
  maxRows: z.number().int().positive(),
  maxFields: z.number().int().positive(),
})
const wireValue = z.union([z.string(), z.boolean(), z.number(), z.null()])
const undoFields = z.record(z.string(), wireValue)
const undoOperation = z.object({
  entity: z.object({ schema: z.string(), name: z.string() }),
  id: z.number().int(),
  expected: undoFields,
  restore: undoFields,
})
const applyResponse = z.discriminatedUnion('status', [
  z.object({ status: z.literal('unsupported') }),
  z.object({
    status: z.literal('applied'),
    results: z.array(
      z.object({ type: z.literal('update'), id: z.number().int() }),
    ),
    undo: z.array(undoOperation),
  }),
])
const restoreResponse = z.object({
  status: z.enum(['restored', 'conflict', 'unsupported']),
})
type UndoOperations = z.infer<typeof undoOperation>[]
type Capability = z.infer<typeof capabilitiesSchema>

export interface StudioUndoEntry {
  id: number
  owner: string
  operations: UndoOperations
}

let capabilityCache: {
  owner: string
  expires: number
  result: Promise<Capability | null>
} | null = null

function loadCapabilities(
  api: FunDBAPI,
  owner: string,
): Promise<Capability | null> {
  if (
    capabilityCache?.owner === owner &&
    capabilityCache.expires > Date.now()
  ) {
    return capabilityCache.result
  }
  const result = api.runAction(actionRef, { mode: 'capabilities' }).then(
    ({ result: response }) => {
      const parsed = capabilitiesSchema.safeParse(response)
      return parsed.success ? parsed.data : null
    },
    () => null,
  )
  capabilityCache = { owner, expires: Date.now() + 60_000, result }
  return result
}

export async function saveStudioUpdates(
  api: FunDBAPI,
  transaction: ITransaction,
  owner: string | null,
): Promise<{ result: ITransactionResult; undo: UndoOperations }> {
  const { operations } = transaction
  if (
    owner &&
    operations.every(
      (operation): operation is IUpdateEntityOp & { id: number } =>
        operation.type === 'update' && typeof operation.id === 'number',
    )
  ) {
    const capability = await loadCapabilities(api, owner)
    const totalFields = operations.reduce(
      (total, operation) => total + Object.keys(operation.fields).length,
      0,
    )
    if (
      capability &&
      operations.length <= capability.maxRows &&
      totalFields <= capability.maxFields
    ) {
      const answer = applyResponse.parse(
        (
          await api.runAction(actionRef, {
            mode: 'apply',
            operations: operations.map(({ entity, id, fields }) => ({
              entity,
              id,
              fields,
            })),
          })
        ).result,
      )
      if (answer.status === 'applied') {
        if (
          operations.length !== answer.results.length ||
          operations.some(
            (operation, index) => operation.id !== answer.results[index].id,
          )
        ) {
          throw new Error('Unexpected Studio update response')
        }
        return { result: { results: answer.results }, undo: answer.undo }
      }
    }
  }
  return { result: await api.runTransaction(transaction), undo: [] }
}

export async function restoreStudioUpdates(
  api: FunDBAPI,
  entry: StudioUndoEntry,
) {
  const response = await api.runAction(actionRef, {
    mode: 'restore',
    operations: entry.operations,
  })
  return restoreResponse.parse(response.result).status
}
