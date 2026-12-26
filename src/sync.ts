import { useSyncExternalStore } from 'react'
import { createClient, type RealtimeChannel, type Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { SUPABASE_KEY, SUPABASE_URL } from './config'
import { telegramAttach } from './lib/telegram'
import { getState, replaceState, setChangeHook } from './store'
import { blankState } from './demo'
import { periodDays } from './lib/cycle'
import { flushPhotoUploads } from './lib/photos'
import type { State, UserId } from './types'
import { defaultDesign, PERSONAL_KEYS, upgradeGame, SHARED_KEYS, upgradePrefs } from './defaults'
import { clearUnlocks, loadUnlocks, setHouseholdGetter } from './lib/unlocks'
import { seedExamples } from './lib/examples'
import { diffPatch, joinPatches, mergePatch, type Patch } from './lib/patch'

/**
 * Local-first sync: the app keeps working on its local state; every local edit is diffed into
 * rows, queued in a persistent outbox and upserted to Supabase. Remote changes arrive by a full
 * pull (on start / when the app comes back to the foreground) and by Realtime in between.
 */

const COLLECTIONS = ['groceries', 'tasks', 'events', 'expenses', 'recurring', 'goals', 'watch', 'music', 'recipes', 'meals', 'terms', 'stock', 'petRecords', 'weights', 'notes', 'trips', 'photos', 'periods', 'statuses', 'wishes', 'wishClaims', 'acts', 'moods', 'loveNotes', 'checkins', 'blindDates', 'blindSecrets'] as const
type Coll = (typeof COLLECTIONS)[number]
const SETTINGS_ID = 'meta:settings'
const PERIOD_DAYS_ID = 'meta:period_days'
/** Each person's own look & layout, private to them but shared across their devices. */
const prefsId = (u: UserId) => `meta:prefs:${u}`

interface Row {
  id: string; collection: string; data: unknown; created_by: UserId
  private_to: UserId | null; surprise_for: UserId | null; reveal_at: string | null; deleted: boolean
  /** Only in the outbox: `data` is a patch of the shared settings, merged into the row by the server. */
  patch?: true
}
type Item = { id: string; createdBy?: UserId; privateTo?: UserId; surpriseFor?: UserId; revealAt?: string; createdAt?: string }

/* ---------- auth status ---------- */
export type AuthStatus = 'loading' | 'signedOut' | 'noAccess' | 'ready'
let auth: { status: AuthStatus; email?: string; online: boolean; pending: number } = {
  status: supabase ? 'loading' : 'ready', online: navigator.onLine, pending: 0,
}
const authListeners = new Set<() => void>()
const setAuth = (patch: Partial<typeof auth>) => { auth = { ...auth, ...patch }; authListeners.forEach((l) => l()) }
export const useSync = () => useSyncExternalStore((l) => { authListeners.add(l); return () => { authListeners.delete(l) } }, () => auth)

/* ---------- outbox ---------- */
const OUTBOX_KEY = 'familyhub:outbox'
const USER_KEY = 'familyhub:user'
let outbox: Record<string, Row> = (() => { try { return JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? '{}') } catch { return {} } })()
const saveOutbox = () => {
  try { localStorage.setItem(OUTBOX_KEY, JSON.stringify(outbox)) } catch { /* ignore */ }
  setAuth({ pending: Object.keys(outbox).length })
}

function toRow(c: Coll, item: Item, me: UserId, deleted = false): Row {
  return {
    id: item.id, collection: c, data: item, created_by: item.createdBy ?? me,
    // Cycle data is always Julia's alone, whoever's device wrote it.
    private_to: c === 'periods' ? 'j' : item.privateTo ?? null,
    surprise_for: item.surpriseFor ?? null, reveal_at: item.revealAt ?? null, deleted,
  }
}
const metaRow = (id: string, data: unknown, me: UserId): Row =>
  ({ id, collection: 'meta', data, created_by: me, private_to: null, surprise_for: null, reveal_at: null, deleted: false })
const shared = (s: State) => Object.fromEntries(SHARED_KEYS.map((k) => [k, s[k]]))
const personal = (s: State) => Object.fromEntries(PERSONAL_KEYS.map((k) => [k, s[k]]))
/** Settings saved by an older app version lack newer fields; fill them from the defaults. */
function applyPersonal(next: State, data: unknown) {
  const d = data as Partial<State>
  Object.assign(next, d, {
    // The v2 look is offered once, also to people whose settings come from the server.
    design: { ...defaultDesign(), ...d.design, ...(d.design && !d.design.v2 ? { header: 'soft' as const, v2: true } : {}) },
    prefs: upgradePrefs(d.prefs),
  })
}

/** Shared settings from an older app version lack newer game fields; keep the defaults for those. */
function applyShared(next: State, data: unknown) {
  const d = data as Partial<State>
  // Optional settings missing from the server's copy were removed by one of us.
  for (const k of ['since', 'couplePhoto', 'watchSites', 'pantry'] as const) delete next[k]
  Object.assign(next, d, { game: upgradeGame(d.game) })
}

function enqueue(rows: Row[]) {
  if (!rows.length) return
  for (const r of rows) {
    const queued = r.patch && outbox[r.id]
    if (!queued) outbox[r.id] = r
    else if (queued.patch) outbox[r.id] = { ...r, data: joinPatches(queued.data as Patch, r.data as Patch) }
    else outbox[r.id] = { ...queued, data: mergePatch(queued.data, r.data) }
  }
  saveOutbox()
  scheduleFlush(300)
}

/** Turn one local edit into the rows that changed. */
function diff(prev: State, next: State) {
  const rows: Row[] = []
  for (const c of COLLECTIONS) {
    const before = new Map((prev[c] as Item[]).map((x) => [x.id, x]))
    for (const x of next[c] as Item[]) {
      const p = before.get(x.id)
      if (!p || JSON.stringify(p) !== JSON.stringify(x)) rows.push(toRow(c, x, next.me))
      before.delete(x.id)
    }
    for (const gone of before.values()) rows.push(toRow(c, gone, next.me, true))
  }
  const settings = diffPatch(shared(prev), shared(next))
  if (settings) rows.push({ ...metaRow(SETTINGS_ID, settings, next.me), patch: true })
  if (JSON.stringify(personal(prev)) !== JSON.stringify(personal(next))) rows.push({ ...metaRow(prefsId(next.me), personal(next), next.me), private_to: next.me })
  // Julia's device publishes just the period days for her partner's calendar.
  if (next.me === 'j' && (rows.some((r) => r.collection === 'periods') || prev.periodLength !== next.periodLength || prev.cycleLength !== next.cycleLength)) {
    rows.push(metaRow(PERIOD_DAYS_ID, { days: [...periodDays(next)].sort() }, next.me))
  }
  enqueue(rows)
}

let flushing = false
let flushTimer: ReturnType<typeof setTimeout> | undefined
function scheduleFlush(ms: number) {
  clearTimeout(flushTimer)
  flushTimer = setTimeout(flush, ms)
}

async function flush() {
  if (!supabase || auth.status !== 'ready' || flushing) return
  const rows = Object.values(outbox)
  flushing = true
  try {
    if (rows.length) {
      const whole = rows.filter((r) => !r.patch)
      if (whole.length) {
        const { error } = await supabase.from('records').upsert(whole)
        if (error) throw error
      }
      for (const r of rows) if (r.patch) {
        const { error } = await supabase.rpc('patch_settings', { patch: r.data })
        if (error) throw error
      }
      // Drop only what was sent; anything edited meanwhile stays queued.
      for (const r of rows) if (outbox[r.id] === r) delete outbox[r.id]
      saveOutbox()
      if (rows.some((r) => r.collection === 'events' || r.collection === 'tasks')) syncGoogleSoon(1500)
    }
    await flushPhotoUploads()
    setAuth({ online: true })
  } catch {
    setAuth({ online: navigator.onLine })
    scheduleFlush(15000)
  } finally {
    flushing = false
  }
}

/* ---------- pull & realtime ---------- */
function sortNewestFirst(list: Item[]) {
  return list.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
}

function applyRows(base: State, rows: Row[], replace: boolean): State {
  const next = structuredClone(base)
  if (replace) for (const c of COLLECTIONS) (next[c] as Item[]) = []
  for (const r of rows) {
    const mine = outbox[r.id]
    if (mine?.patch && !replace) { if (!r.deleted) applyShared(next, mergePatch(r.data, mine.data)); continue }
    if (mine && !replace) continue // our own unsent edit is newer
    if (r.collection === 'meta') {
      if (r.id === SETTINGS_ID && !r.deleted) applyShared(next, r.data)
      if (r.id === prefsId(next.me) && !r.deleted) applyPersonal(next, r.data)
      if (r.id === PERIOD_DAYS_ID && !r.deleted) next.sharedPeriodDays = (r.data as { days: string[] }).days
      continue
    }
    // The Shortcuts API writes statuses as "status"; the app keeps them under "statuses".
    const c = (r.collection === 'status' ? 'statuses' : r.collection) as Coll
    if (!COLLECTIONS.includes(c)) continue
    const list = (next[c] as Item[]).filter((x) => x.id !== r.id)
    if (!r.deleted) list.push(r.data as Item)
    ;(next[c] as Item[]) = list
  }
  if (replace) {
    // Unsent local edits win over what the server returned.
    for (const r of Object.values(outbox)) {
      if (r.collection === 'meta') {
        if (r.id === SETTINGS_ID) applyShared(next, r.patch ? mergePatch(shared(next), r.data) : r.data)
        if (r.id === prefsId(next.me)) applyPersonal(next, r.data)
        continue
      }
      const c = r.collection as Coll
      const list = (next[c] as Item[]).filter((x) => x.id !== r.id)
      if (!r.deleted) list.push(r.data as Item)
      ;(next[c] as Item[]) = list
    }
  }
  for (const c of COLLECTIONS) sortNewestFirst(next[c] as Item[])
  return next
}

async function pull(): Promise<boolean> {
  if (!supabase) return false
  const rows: Row[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('records').select('id,collection,data,created_by,private_to,surprise_for,reveal_at,deleted').range(from, from + 999)
    if (error) throw error
    rows.push(...(data as Row[]))
    if (data.length < 1000) break
  }
  replaceState(applyRows(getState(), rows, true))
  return rows.some((r) => r.id === SETTINGS_ID)
}

const HH_KEY = 'familyhub:household'
let household: string | null = (() => { try { return localStorage.getItem(HH_KEY) } catch { return null } })()
function setHousehold(h: string) { household = h; try { localStorage.setItem(HH_KEY, h) } catch { /* ignore */ } }
/** The signed-in couple's household id ('h1' for the first one), once known. */
export const getHousehold = () => household
setHouseholdGetter(getHousehold)

let channel: RealtimeChannel | undefined
function subscribe() {
  if (!supabase || channel) return
  channel = supabase.channel('records')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'records' }, (p) => {
      const row = p.new as Row
      if (row?.id) replaceState(applyRows(getState(), [row], false))
    })
    .subscribe()
}

/* ---------- session lifecycle ---------- */
let currentUser: string | undefined

async function onSession(session: Session | null) {
  if (!supabase) return
  if (!session) {
    currentUser = undefined
    if (channel) { supabase.removeChannel(channel); channel = undefined }
    setChangeHook(undefined)
    setAuth({ status: 'signedOut', email: undefined })
    return
  }
  if (currentUser === session.user.id && auth.status === 'ready') return
  currentUser = session.user.id
  setAuth({ email: session.user.email })

  // A network error here means we're offline: carry on with the local data.
  const { data: role, error } = await supabase.rpc('my_role')
  if (!error && !role) { setAuth({ status: 'noAccess' }); return }
  // Which couple this account belongs to (several share the database; RLS keeps them apart).
  const { data: hh } = await supabase.rpc('my_household')
  if (hh) setHousehold(hh as string)

  const s = getState()
  if (localStorage.getItem(USER_KEY) !== session.user.id) {
    // A new account on this device: start clean so demo data never reaches the server.
    outbox = {}
    saveOutbox()
    replaceState({ ...blankState(), lang: s.lang, theme: s.theme, me: (role as UserId) ?? s.me })
    localStorage.setItem(USER_KEY, session.user.id)
  } else if (role) {
    replaceState({ ...s, me: role as UserId })
  }

  setChangeHook(diff)
  setAuth({ status: 'ready' })
  loadUnlocks().catch(() => {})
  try {
    const hasSettings = await pull()
    if (!hasSettings) {
      enqueue([metaRow(SETTINGS_ID, shared(getState()), getState().me)])
      // A brand-new couple gets a few examples to look at (never our own household).
      if (getHousehold() !== 'h1') seedExamples()
    }
    setAuth({ online: true })
  } catch {
    setAuth({ online: false })
  }
  subscribe()
  flush()
}

/** Re-run the session checks (after creating or joining a couple the role and household change). */
export async function refreshSession() {
  if (!supabase) return
  currentUser = undefined
  const { data } = await supabase.auth.getSession()
  await onSession(data.session)
}

export async function initSync() {
  if (!supabase) return
  supabase.auth.onAuthStateChange((_e, session) => { setTimeout(() => onSession(session), 0) })
  const { data } = await supabase.auth.getSession()
  await onSession(data.session)
  window.addEventListener('online', () => { setAuth({ online: true }); flush() })
  window.addEventListener('offline', () => setAuth({ online: false }))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || auth.status !== 'ready') return
    pull().then(() => flush()).catch(() => {})
    loadUnlocks().catch(() => {})
    syncGoogleSoon(0)
  })
}

/**
 * Two-way Google sync on demand: right after a local event/task edit (so it reaches Google within
 * seconds) and when the app comes back to the foreground. Throttled; a no-op without a Google link.
 */
let googleTimer: ReturnType<typeof setTimeout> | undefined
let lastGoogle = 0
function syncGoogleSoon(delay: number) {
  if (!supabase) return
  clearTimeout(googleTimer)
  googleTimer = setTimeout(async () => {
    const wait = 20000 - (Date.now() - lastGoogle)
    if (wait > 0) { syncGoogleSoon(wait); return }
    lastGoogle = Date.now()
    await supabase!.functions.invoke('google', { body: { action: 'sync' } }).catch(() => null)
    pull().catch(() => {})
  }, delay)
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase!.auth.signInWithPassword({ email, password })
  return error?.message
}

export async function signUp(email: string, password: string) {
  const { data, error } = await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })
  if (error) return { error: error.message }
  return { needsConfirm: !data.session }
}

/**
 * Give a Telegram-only account an email and password. The email account signs in (or up) on a side client, so nothing
 * changes here until the server has moved the couple over to it; then this device continues as that account.
 */
export async function attachEmail(email: string, password: string): Promise<{ ok?: true; confirm?: true; error?: string }> {
  const side = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'familyhub-attach' } })
  let { data: { session }, error } = await side.auth.signInWithPassword({ email, password })
  if (error && /not confirmed/i.test(error.message)) return { confirm: true }
  if (error && /invalid login credentials/i.test(error.message)) {
    const wrong = error.message
    const up = await side.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })
    if (up.error) return { error: /already/i.test(up.error.message) ? wrong : up.error.message }
    // Supabase doesn't say that the address is taken, it answers with a user without identities: the password was wrong.
    if (!up.data.session) return up.data.user && !up.data.user.identities?.length ? { error: wrong } : { confirm: true }
    session = up.data.session; error = null
  }
  if (error || !session) return { error: error?.message ?? '?' }
  const r = await telegramAttach(session.access_token)
  if (!r.ok) return { error: r.error ?? '?' }
  // The same person in the same couple: keep this device's data and unsent edits instead of starting clean.
  if (r.moved) localStorage.setItem(USER_KEY, session.user.id)
  const { error: swap } = await supabase!.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token })
  return swap ? { error: swap.message } : { ok: true }
}

export async function signOut() {
  await supabase?.auth.signOut()
  // Leave nothing personal behind on this device.
  outbox = {}
  saveOutbox()
  localStorage.removeItem(USER_KEY)
  localStorage.removeItem(HH_KEY)
  household = null
  clearUnlocks()
  replaceState({ ...blankState(), lang: getState().lang, theme: getState().theme })
}
