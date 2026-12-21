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
