import type { Link } from '@/links'
import type { IQuery } from './query'

export interface StudioRecordQueue {
  entries: IQuery[]
  fromSelection: boolean
}

function recordIdentity(query: IQuery) {
  const { source, args } = query.args
  const id = args?.id
  return source.type === 'named' &&
    ((typeof id === 'number' && Number.isSafeInteger(id)) ||
      (typeof id === 'string' && id.length > 0))
    ? { schema: source.ref.schema, name: source.ref.name, id }
    : null
}

export function studioRecordLink(link: Link | null): IQuery | null {
  if (
    link?.type !== 'query' ||
    (link.target !== 'modal' && link.target !== 'modal-auto')
  ) {
    return null
  }
  return recordIdentity(link.query) ? link.query : null
}

export function studioRecordQueueIndex(
  queue: StudioRecordQueue,
  query: IQuery,
): number {
  return queue.entries.findIndex((entry) => sameStudioRecord(entry, query))
}

export function sameStudioRecord(entry: IQuery, query: IQuery): boolean {
  const current = recordIdentity(query)
  const identity = recordIdentity(entry)
  return Boolean(
    current &&
      identity?.schema === current.schema &&
      identity.name === current.name &&
      identity.id === current.id,
  )
}

export function makeStudioRecordQueue(
  opened: IQuery,
  rows: Iterable<IQuery>,
  fromSelection: boolean,
): StudioRecordQueue | null {
  const current = recordIdentity(opened)
  if (!current) return null
  const records = new Map<string | number, IQuery>()
  for (const entry of rows) {
    const identity = recordIdentity(entry)
    if (identity?.schema !== current.schema || identity.name !== current.name) {
      continue
    }
    if (!records.has(identity.id)) {
      records.set(identity.id, identity.id === current.id ? opened : entry)
    }
  }
  return records.size > 1 && records.has(current.id)
    ? { entries: [...records.values()], fromSelection }
    : null
}
