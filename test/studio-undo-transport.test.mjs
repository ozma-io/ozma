import assert from 'node:assert/strict'
import test from 'node:test'
import {
  restoreStudioUpdates,
  saveStudioUpdates,
} from '../src/state/studio_undo.ts'

const entity = { schema: 'fixtures', name: 'notes' }
const transaction = {
  operations: [{ type: 'update', entity, id: 1, fields: { text: 'after' } }],
}
const results = [{ type: 'update', id: 1 }]
const undo = [
  { entity, id: 1, expected: { text: 'after' }, restore: { text: 'before' } },
]
const capabilities = {
  status: 'available',
  version: 1,
  maxRows: 100,
  maxFields: 500,
}

function fixture(apply) {
  const calls = []
  const client = {
    async runAction(_ref, args) {
      calls.push(args.mode)
      if (args.mode === 'capabilities') return { result: capabilities }
      if (args.mode === 'restore') {
        assert.deepEqual(args.operations, undo)
        return { result: { status: 'conflict' } }
      }
      assert.deepEqual(args.operations, [
        { entity, id: 1, fields: { text: 'after' } },
      ])
      return { result: await apply() }
    },
    async runTransaction(input) {
      calls.push('transaction')
      assert.deepEqual(input, transaction)
      return { results }
    },
  }
  return { client, calls }
}

test('Studio saves capture the journal only from the committed action response', async () => {
  const { client, calls } = fixture(() => ({
    status: 'applied',
    results,
    undo,
  }))
  assert.deepEqual(await saveStudioUpdates(client, transaction, 'success'), {
    result: { results },
    undo,
  })
  assert.deepEqual(calls, ['capabilities', 'apply'])
  assert.equal(
    await restoreStudioUpdates(client, {
      id: 1,
      owner: 'success',
      operations: undo,
    }),
    'conflict',
  )
})

test('unsupported operations fall back to the ordinary transaction exactly once', async () => {
  const { client, calls } = fixture(() => ({ status: 'unsupported' }))
  assert.deepEqual(
    await saveStudioUpdates(client, transaction, 'unsupported'),
    {
      result: { results },
      undo: [],
    },
  )
  assert.deepEqual(calls, ['capabilities', 'apply', 'transaction'])
})

test('an ambiguous apply failure never replays the update through the ordinary API', async () => {
  const { client, calls } = fixture(() => {
    throw new Error('connection closed after request')
  })
  await assert.rejects(
    saveStudioUpdates(client, transaction, 'disconnected'),
    /connection closed/,
  )
  assert.deepEqual(calls, ['capabilities', 'apply'])
})

test('an unexpected commit response leaves the staging caller with an error', async () => {
  const { client, calls } = fixture(() => ({
    status: 'applied',
    results: [{ type: 'update', id: 2 }],
    undo,
  }))
  await assert.rejects(
    saveStudioUpdates(client, transaction, 'wrong-id'),
    /Unexpected Studio update response/,
  )
  assert.deepEqual(calls, ['capabilities', 'apply'])
})
