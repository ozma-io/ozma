import type { Store } from 'vuex'
import { apiUrl } from '@/api'
import { clearFieldAttributesCache } from '@/field_attributes'
import { clearSessionCache } from '@/session_cache'

export interface RealtimeSnapshot {
  schema: number
  topics: Record<string, number>
}

interface Subscription {
  snapshot: RealtimeSnapshot
  refresh: (schemaChanged: boolean) => Promise<void>
  timer?: number
  schemaChanged?: boolean
}

const views = new Map<string, Subscription>()
let socket: WebSocket | undefined
let connecting = false
let retry: number | undefined
let delay = 1000
let clearedVersion: number | undefined

function schedule(id: string, view: Subscription, wait = 250) {
  if (view.timer !== undefined) return
  const run = async () => {
    if (views.get(id) !== view) return
    try {
      if (!document.hidden) await view.refresh(!!view.schemaChanged)
      wait = 500
    } catch (error) {
      console.warn('Realtime refresh failed', error)
    } finally {
      view.timer = undefined
      // A successful fetch installs a new snapshot. Keep pending changes while editing.
      if (views.get(id) === view) schedule(id, view, Math.min(15000, wait * 2))
    }
  }
  view.timer = window.setTimeout(() => void run(), wait)
}

function update(store: Store<any>, current: RealtimeSnapshot) {
  for (const [id, view] of views) {
    const { schema, topics } = view.snapshot
    if (schema !== current.schema) {
      if (clearedVersion !== current.schema) {
        clearedVersion = current.schema
        store.commit('entities/clear')
        store.commit('entries/clear')
        clearFieldAttributesCache()
        clearSessionCache()
      }
      view.schemaChanged = true
      schedule(id, view)
    } else if (
      Object.entries(topics).some(([key, rev]) => {
        const latest = current.topics[key]
        return latest === -1 || latest > rev
      })
    ) {
      schedule(id, view)
    }
  }
}

function sync() {
  if (socket?.readyState !== WebSocket.OPEN) return
  const topics = new Set<string>()
  for (const { snapshot } of views.values()) {
    for (const key of Object.keys(snapshot.topics)) topics.add(key)
  }
  // The server replies with current revisions, including on reconnect.
  socket.send(JSON.stringify([...topics]))
}

function reconnect(store: Store<any>) {
  if (!views.size || retry !== undefined) return
  retry = window.setTimeout(() => {
    retry = undefined
    void connect(store)
  }, delay)
  delay = Math.min(30000, delay * 2)
}

async function connect(store: Store<any>) {
  if (socket || connecting || retry !== undefined || !views.size) return
  connecting = true
  try {
    const token = store.state.auth.api.token
    const response = await fetch(`${apiUrl}/views/realtime-ticket`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) throw new Error(String(response.status))
    const { ticket } = await response.json()
    if (!views.size) return
    const url = new URL(`${apiUrl}/views/realtime`, location.href)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = new WebSocket(url)
    socket = ws
    ws.onopen = () => {
      if (socket !== ws) return
      ws.send(ticket)
      sync()
    }
    ws.onmessage = ({ data }) => {
      if (socket !== ws) return
      delay = 1000
      update(store, JSON.parse(data))
    }
    ws.onclose = () => {
      if (socket !== ws) return
      socket = undefined
      reconnect(store)
    }
  } catch {
    reconnect(store)
  } finally {
    connecting = false
  }
}

export function watchView(
  store: Store<any>,
  id: string,
  snapshot: RealtimeSnapshot | undefined,
  refresh: Subscription['refresh'],
) {
  if (!snapshot) {
    unwatchView(id)
    return
  }
  window.clearTimeout(views.get(id)?.timer)
  views.set(id, { snapshot, refresh })
  if (socket) sync()
  else void connect(store)
}

export function unwatchView(id: string) {
  window.clearTimeout(views.get(id)?.timer)
  if (!views.delete(id)) return
  if (views.size) sync()
  else {
    window.clearTimeout(retry)
    retry = undefined
    socket?.close()
    socket = undefined
  }
}
