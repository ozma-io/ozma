import { expect, test } from '@playwright/test'

// Run against a local UI with authentication disabled. All view writes are simulated.
test('nested views share a socket and opt out of data changes independently', async ({
  page,
}) => {
  test.skip(!process.env.E2E_REALTIME, 'Requires a local UI without login')
  let schema = 1
  let revision = 0
  let socket
  let connections = 0
  const snapshot = () => ({ schema, topics: { users: revision } })

  await page.route('**/views/realtime-ticket', (route) =>
    route.fulfill({ json: { ticket: 'local-test' } }),
  )
  await page.routeWebSocket('**/views/realtime', (ws) => {
    connections++
    ws.onMessage((message) => {
      if (message === 'local-test') return
      expect(JSON.parse(message)).toEqual(['users'])
      socket = ws
      ws.send(JSON.stringify(snapshot()))
    })
  })
  await page.route('**/views/by_name/rt_test/*/entries', (route) => {
    const name = route.request().url().split('/').at(-2)
    const parent = name === 'nested'
    const columns = parent ? ['live', 'paused'] : ['label']
    const values = columns.map((column) => ({
      value: parent
        ? { ref: { schema: 'rt_test', name: column }, args: {} }
        : name + revision,
    }))
    return route.fulfill({
      json: {
        realtime: snapshot(),
        info: {
          arguments: [],
          attributeTypes: {},
          rowAttributeTypes: {},
          domains: { 0: {} },
          columns: columns.map((column) => ({
            name: column,
            valueType: { type: parent ? 'json' : 'string' },
            attributeTypes: {},
            cellAttributeTypes: {},
          })),
        },
        result: {
          attributes: parent
            ? { type: 'form' }
            : {
                type: 'table',
                ...(name === 'paused' ? { realtime: false } : {}),
              },
          columnAttributes: columns.map(() =>
            parent ? { control: 'user_view' } : {},
          ),
          argumentAttributes: {},
          rows: [{ values, domainId: 0 }],
        },
      },
    })
  })
  await page.goto('/views/rt_test/nested')
  await expect(page.getByText('paused0', { exact: true })).toBeVisible()
  await expect(page.getByText('live0', { exact: true })).toBeVisible()
  await expect.poll(() => !!socket).toBe(true)
  revision++
  socket.send(JSON.stringify(snapshot()))
  await expect(page.locator('td[data-realtime-change]')).toContainText('live1')
  await expect(page.getByText('paused0', { exact: true })).toBeVisible()
  expect(connections).toBe(1)

  // A missed commit must be detected from the first snapshot after reconnect.
  socket.close()
  revision++
  await expect(page.getByText('live2', { exact: true })).toBeVisible()
  await expect(page.getByText('paused0', { exact: true })).toBeVisible()
  schema++
  socket.send(JSON.stringify(snapshot()))
  await expect(page.getByText('paused2', { exact: true })).toBeVisible()
})

test('socket patches update, move and remove rows without fetching the page again', async ({
  page,
}) => {
  test.skip(!process.env.E2E_REALTIME, 'Requires a local UI without login')
  const snapshot = (revision) => ({
    schema: 1,
    topics: { users: revision },
    cursor: 'page-' + revision,
  })
  const row = (value) => ({ domainId: 0, values: [{ value }] })
  const attrs = {
    attributes: { type: 'table' },
    columnAttributes: [{}],
    argumentAttributes: {},
  }
  let reads = 0
  let socket
  let cursor
  await page.route('**/views/realtime-ticket', (route) =>
    route.fulfill({ json: { ticket: 'test' } }),
  )
  await page.routeWebSocket('**/views/realtime', (ws) => {
    ws.onMessage((message) => {
      if (message === 'test') return
      const request = JSON.parse(message)
      socket = ws
      cursor = request.cursors[0]
    })
  })
  await page.route('**/views/by_name/rt_test/delta/entries', (route) => {
    expect(route.request().postDataJSON().realtimeRows).toBe(true)
    reads++
    return route.fulfill({
      json: {
        realtime: snapshot(reads === 1 ? 0 : 3),
        info: {
          arguments: [],
          attributeTypes: {},
          rowAttributeTypes: {},
          domains: { 0: {} },
          columns: [
            {
              name: 'label',
              valueType: { type: 'string' },
              attributeTypes: {},
              cellAttributeTypes: {},
            },
          ],
        },
        result: {
          ...attrs,
          rows: reads === 1 ? [row('first'), row('second')] : [row('restored')],
        },
      },
    })
  })
  await page.goto('/views/rt_test/delta')
  await expect.poll(() => cursor).toBe('page-0')
  const patch = (revision, changes) =>
    JSON.stringify({
      cursor: 'page-' + (revision - 1),
      realtime: snapshot(revision),
      patch: { ...attrs, ...changes },
    })
  const first = patch(1, {
    length: 3,
    moves: [
      [0, 1],
      [1, 0],
    ],
    rows: [{ index: 2, row: row('added') }],
  })
  socket.send(JSON.stringify({ schema: 1, topics: { users: 1 } }))
  socket.send(first)
  await expect.poll(() => cursor).toBe('page-1')
  const labels = page.locator('td.table-td')
  await expect(labels).toHaveText(['second', 'first', 'added'])
  socket.close()
  const closed = socket
  await expect.poll(() => socket !== closed).toBe(true)
  expect(cursor).toBe('page-1')
  socket.send(
    patch(2, {
      length: 2,
      moves: [[0, 2]],
      rows: [{ index: 1, row: row('changed') }],
    }),
  )
  await expect.poll(() => cursor).toBe('page-2')
  socket.send(first)
  await expect(labels).toHaveText(['added', 'changed'])
  expect(reads).toBe(1)
  socket.send(JSON.stringify({ fallback: cursor }))
  await expect(labels).toHaveText(['restored'])
  expect(reads).toBe(2)
})
