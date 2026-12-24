import assert from 'node:assert/strict'
import test from 'node:test'

import action from '../ozmadb/studio-reversible-update.mjs'

const entity = { schema: 'example', name: 'records' }

const operation = (id, fields) => ({ entity, id, fields })
const reversal = (id, expected, restore) => ({ entity, id, expected, restore })

const column = (type, overrides = {}) => ({
  fieldType: { type },
  access: { select: true, update: true },
  hasUpdateTriggers: false,
  isImmutable: false,
  isNullable: true,
  ...overrides,
})

const run = async ({
  args,
  rows = {},
  columns = {},
  readError,
  writeError,
} = {}) => {
  const calls = []
  const storage = structuredClone(rows)
  const FormerApiError = globalThis.OzmaDBError
  const formerApi = globalThis.OzmaDB
  globalThis.OzmaDBError = class extends Error {
    constructor(error) {
      super(error)
      this.error = error
    }
  }
  const formerRender = globalThis.formatOzmaQLName
  globalThis.formatOzmaQLName = (name) => `"${name.replaceAll('"', '""')}"`
  globalThis.OzmaDB = {
    getEntityInfo: async () => ({
      access: { select: true },
      columnFields: { title: column('string'), ...columns },
    }),
    getUserView: async ({ query }, { row_id: id }) => {
      calls.push(['read', id])
      if (readError) throw new globalThis.OzmaDBError(readError)
      const match =
        /^\{ \$row_id int \}: select (.+) from only "example"\."records" where id = \$row_id$/.exec(
          query,
        )
      assert.ok(match, query)
      const fields = match[1].split(', ').map((name) => name.slice(1, -1))
      const source = storage[id]
      return {
        result: {
          rows: source
            ? [{ values: fields.map((name) => ({ value: source[name] })) }]
            : [],
        },
      }
    },
    updateEntity: async (ref, id, fields) => {
      assert.deepEqual(ref, entity)
      calls.push(['write', id])
      if (writeError && id === 2) throw writeError
      Object.assign(storage[id], fields)
      return id
    },
  }

  try {
    return { result: await action(args), calls, storage }
  } finally {
    globalThis.OzmaDB = formerApi
    globalThis.OzmaDBError = FormerApiError
    globalThis.formatOzmaQLName = formerRender
  }
}

test('capability probe declares bounds without reading or writing rows', async () => {
  const { result, calls } = await run({ args: { mode: 'capabilities' } })
  assert.deepEqual(result, {
    status: 'available',
    version: 1,
    maxRows: 100,
    maxFields: 500,
  })
  assert.deepEqual(calls, [])
})

test('apply captures database values around the write and groups by row', async () => {
  const { result, calls, storage } = await run({
    args: {
      mode: 'apply',
      operations: [
        operation(2, { title: 'new', assignee: 42 }),
        operation(1, { title: 'same' }),
      ],
    },
    rows: { 1: { title: 'same' }, 2: { title: 'previous', assignee: null } },
    columns: { assignee: column('reference') },
  })
  assert.deepEqual(result, {
    status: 'applied',
    results: [
      { type: 'update', id: 2 },
      { type: 'update', id: 1 },
    ],
    undo: [
      reversal(
        2,
        { title: 'new', assignee: 42 },
        { title: 'previous', assignee: null },
      ),
    ],
  })
  assert.deepEqual(calls, [
    ['read', 2],
    ['read', 1],
    ['write', 2],
    ['write', 1],
    ['read', 2],
    ['read', 1],
  ])
  assert.deepEqual(storage[2], { title: 'new', assignee: 42 })
})

test('restore rejects the entire packet when another edit changed any field', async () => {
  const { result, calls, storage } = await run({
    args: {
      mode: 'restore',
      operations: [
        reversal(1, { title: 'new' }, { title: 'old' }),
        reversal(2, { title: 'new' }, { title: 'old' }),
      ],
    },
    rows: { 1: { title: 'new' }, 2: { title: 'other edit' } },
  })
  assert.deepEqual(result, { status: 'conflict' })
  assert.deepEqual(calls, [
    ['read', 1],
    ['read', 2],
  ])
  assert.deepEqual(storage, { 1: { title: 'new' }, 2: { title: 'other edit' } })
})

test('restore writes the earlier values after each current value matches', async () => {
  const { result, calls, storage } = await run({
    args: {
      mode: 'restore',
      operations: [
        reversal(1, { title: 'new' }, { title: null }),
        reversal(2, { title: 'new' }, { title: 'old' }),
      ],
    },
    rows: { 1: { title: 'new' }, 2: { title: 'new' } },
  })
  assert.deepEqual(result, { status: 'restored' })
  assert.deepEqual(calls.slice(0, 4), [
    ['read', 1],
    ['read', 2],
    ['write', 1],
    ['write', 2],
  ])
  assert.deepEqual(storage, { 1: { title: null }, 2: { title: 'old' } })
})

test('apply leaves unsupported batches untouched even when previous rows are eligible', async () => {
  for (const field of [
    column('string', { hasUpdateTriggers: true }),
    column('string', { access: { select: false, update: true } }),
    column('decimal'),
  ]) {
    const { result, calls } = await run({
      args: {
        mode: 'apply',
        operations: [
          operation(1, { title: 'x' }),
          operation(2, { unsupported: 'x' }),
        ],
      },
      columns: { unsupported: field },
    })
    assert.deepEqual(result, { status: 'unsupported' })
    assert.deepEqual(calls, [])
  }
})

test('restore reports the same conflict for missing and unreadable rows', async () => {
  for (const readError of [undefined, 'accessDenied']) {
    const { result, calls } = await run({
      args: {
        mode: 'restore',
        operations: [reversal(123, { title: 'new' }, { title: 'old' })],
      },
      readError,
    })
    assert.deepEqual(result, { status: 'conflict' })
    assert.deepEqual(calls, [['read', 123]])
  }
})

test('apply enforces row and field limits before accessing rows', async () => {
  for (const operations of [
    Array.from({ length: 101 }, (_, i) => operation(i + 1, { title: 'x' })),
    [
      operation(
        1,
        Object.fromEntries(
          Array.from({ length: 501 }, (_, i) => [`field_${i}`, 'x']),
        ),
      ),
    ],
  ]) {
    const { result, calls } = await run({ args: { mode: 'apply', operations } })
    assert.deepEqual(result, { status: 'unsupported' })
    assert.deepEqual(calls, [])
  }
})

test('a write failure escapes the action so OzmaDB rolls back the request', async () => {
  const writeError = Error('write denied')
  await assert.rejects(
    run({
      args: {
        mode: 'apply',
        operations: [
          operation(1, { title: 'a' }),
          operation(2, { title: 'b' }),
        ],
      },
      rows: { 1: { title: 'old' }, 2: { title: 'old' } },
      writeError,
    }),
    (error) => error === writeError,
  )
})
