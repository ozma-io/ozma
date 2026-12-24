import type { ICombinedUserViewDataParams } from './combined'
import type { RealtimeSnapshot } from './realtime'

type ViewData = ICombinedUserViewDataParams
type Row = NonNullable<ViewData['rows']>[number]

export interface RowUpdate {
  cursor: string
  realtime: RealtimeSnapshot
  patch: Pick<
    ViewData,
    'attributes' | 'columnAttributes' | 'argumentAttributes'
  > & {
    length: number
    moves: [number, number][]
    rows: { index: number; row: Row }[]
  }
}

// All sources refer to the same immutable page, including when two rows swap places.
export function applyRowUpdate(
  base: ViewData,
  update: RowUpdate,
): ViewData | undefined {
  const { patch, realtime } = update
  const old = base.rows
  if (
    !old ||
    base.realtime?.cursor !== update.cursor ||
    base.realtime.schema !== realtime.schema ||
    !realtime.cursor ||
    !Number.isSafeInteger(patch.length) ||
    patch.length < 0 ||
    patch.length > old.length + patch.rows.length + patch.moves.length
  )
    return undefined
  const rows = old.slice(0, patch.length)
  const valid = (i: number) => Number.isInteger(i) && i >= 0 && i < patch.length
  for (const [to, from] of patch.moves) {
    if (!valid(to) || !old[from]) return undefined
    rows[to] = old[from]
  }
  for (const { index, row } of patch.rows) {
    if (!valid(index) || row.values.length !== base.info.columns.length)
      return undefined
    rows[index] = row
  }
  if (rows.length !== patch.length || rows.findIndex((row) => !row) !== -1)
    return undefined
  const limit = base.realtimeLimit
  return {
    ...base,
    realtime,
    rows,
    attributes: patch.attributes,
    columnAttributes: patch.columnAttributes,
    argumentAttributes: patch.argumentAttributes,
    deferredRequestLinesNumber: false,
    complete:
      base.args.source.type === 'named'
        ? limit === undefined || rows.length <= limit
        : limit !== undefined && rows.length < limit,
  }
}
