import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mergePatch } from '../src/lib/patch'

/** A server stand-in: stores rows, merges settings patches like patch_settings, can go offline. */
type Row = { id: string; collection: string; data: any; private_to: string | null; deleted: boolean; patch?: true }
const server = { rows: new Map<string, Row>(), online: true, realtime: (_: unknown) => {} }
const fail = { data: null, error: { message: 'offline' } }
const session = { user: { id: 'u1', email: 'a@test' } }

vi.mock('../src/lib/photos', () => ({ flushPhotoUploads: async () => {} }))
vi.mock('../src/lib/unlocks', () => ({ clearUnlocks() {}, loadUnlocks: async () => {}, setHouseholdGetter() {} }))
vi.mock('../src/lib/supabase', () => ({
  supabase: {
    auth: { onAuthStateChange() {}, getSession: async () => ({ data: { session } }) },
    rpc: async (name: string, args?: { patch: unknown }) => {
      if (!server.online) return fail
      if (name === 'my_role') return { data: 'a', error: null }
      if (name === 'my_household') return { data: 'h1', error: null }
      if (name === 'patch_settings') {
        const r = server.rows.get('meta:settings')!
        server.rows.set(r.id, { ...r, data: mergePatch(r.data, JSON.parse(JSON.stringify(args!.patch))) })
        return { data: null, error: null }
      }
      throw new Error('unexpected rpc ' + name)
    },
    from: () => ({
      select: () => ({ range: async () => (server.online ? { data: [...server.rows.values()].map((r) => structuredClone(r)), error: null } : fail) }),
      upsert: async (rows: Row[]) => {
        if (!server.online) return fail
        for (const r of JSON.parse(JSON.stringify(rows)) as Row[]) {
          if (r.patch) throw new Error('a patch must never be stored as a whole row')
          server.rows.set(r.id, r)
        }
        return { error: null }
      },
    }),
    functions: { invoke: async () => ({}) },
    channel: () => { const c = { on: (_e: string, _f: unknown, cb: (p: unknown) => void) => { server.realtime = cb; return c }, subscribe: () => c }; return c },
    removeChannel() {},
  },
}))

const settings = () => server.rows.get('meta:settings')!.data
/** The partner's phone changes the shared settings directly on the server. */
const partner = (patch: unknown) => {
  const r = server.rows.get('meta:settings')!
  server.rows.set(r.id, { ...r, data: mergePatch(r.data, patch) })
}
const pushRealtime = (id: string) => server.realtime({ new: structuredClone(server.rows.get(id)) })
const outbox = () => Object.keys(JSON.parse(localStorage.getItem('familyhub:outbox') ?? '{}'))
const settle = () => vi.advanceTimersByTimeAsync(1000)
const comeOnline = async () => { server.online = true; window.dispatchEvent(new Event('online')); await settle() }

async function start() {
  vi.resetModules()
  const store = await import('../src/store')
  const sync = await import('../src/sync')
  await sync.initSync()
  await settle()
  return store
}

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  server.rows.clear()
  server.online = true
})

describe('sync', () => {
  it('sends local edits and deletions', async () => {
    const { update, base } = await start()
    const g = { ...base('a'), title: 'Milk', done: false } as any
    update((s) => { s.groceries.push(g) })
    await settle()
    expect(server.rows.get(g.id)).toMatchObject({ collection: 'groceries', deleted: false, data: { title: 'Milk' } })
    update((s) => { s.groceries = [] })
    await settle()
    expect(server.rows.get(g.id)!.deleted).toBe(true)
    expect(outbox()).toEqual([])
  })

  it('keeps edits made offline and sends them once back online', async () => {
    const { update, getState, base } = await start()
    server.online = false
    const g = { ...base('a'), title: 'Bread', done: false } as any
    update((s) => { s.groceries.push(g) })
    await settle()
    expect(outbox()).toContain(g.id)
    await comeOnline()
    expect(server.rows.has(g.id)).toBe(true)
    expect(getState().groceries).toHaveLength(1)
    expect(outbox()).toEqual([])
  })

  it('both phones changing different settings keep both edits', async () => {
    const { update, getState } = await start()
    update((s) => { s.game = { ...s.game, mascotName: 'Fox' } })
    partner({ splitA: 70, game: { hat: 'hat:cap' } }) // before our edit is sent, unseen by us
    await settle()
    expect(settings()).toMatchObject({ splitA: 70, game: { mascotName: 'Fox', hat: 'hat:cap' } })
    pushRealtime('meta:settings')
    expect(getState()).toMatchObject({ splitA: 70, game: { mascotName: 'Fox', hat: 'hat:cap' } })
  })

  it("shows the partner's setting at once while ours is still unsent", async () => {
    const { update, getState } = await start()
    server.online = false
    update((s) => { s.country = 'ES' })
    update((s) => { s.game = { ...s.game, mascotName: 'Fox' } })
    partner({ splitA: 65 })
    pushRealtime('meta:settings')
    expect(getState()).toMatchObject({ splitA: 65, country: 'ES', game: { mascotName: 'Fox' } })
    await comeOnline()
    expect(settings()).toMatchObject({ splitA: 65, country: 'ES', game: { mascotName: 'Fox' } })
  })

  it('unsent settings survive a restart of the app', async () => {
    const first = await start()
    server.online = false
    first.update((s) => { s.country = 'ES' })
    await settle()
    partner({ splitA: 65 })
    server.online = true
    const second = await start()
    expect(second.getState()).toMatchObject({ splitA: 65, country: 'ES' })
    expect(settings()).toMatchObject({ splitA: 65, country: 'ES' })
  })

  it('removing a setting reaches the server and the other phone', async () => {
    const { update, getState } = await start()
    update((s) => { s.couplePhoto = 'p1' })
    await settle()
    expect(settings().couplePhoto).toBe('p1')
    update((s) => { s.couplePhoto = undefined })
    await settle()
    expect(settings()).not.toHaveProperty('couplePhoto')
    partner({ couplePhoto: 'p2' }); pushRealtime('meta:settings')
    expect(getState().couplePhoto).toBe('p2')
    partner({ couplePhoto: null }); pushRealtime('meta:settings')
    expect(getState().couplePhoto).toBeUndefined()
  })
})
