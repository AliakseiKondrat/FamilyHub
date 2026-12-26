import type { ModuleId } from '../types'

/*
 * What this person opens on this device. Every visit is remembered with its time: a visit weighs half as much after ten days,
 * and up to two and a half times more around the hour it was made. So the list follows the habits: recipes in the evening, tasks in the morning.
 */
const KEY = 'familyhub:visits', OLD = 'familyhub:often', TOP = 'familyhub:often-top'
const KEPT = 400, HOUR = 3_600_000
type Visit = [ModuleId, number]
const read = <T,>(key: string, none: T): T => { try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? none } catch { return none } }
const write = (key: string, v: unknown) => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* private mode */ } }

export function visited(m: ModuleId, at = Date.now()) {
  write(KEY, [...read<Visit[]>(KEY, []), [m, at]].slice(-KEPT))
}

/** How much each section is wanted now. */
function scores(now: number): Partial<Record<ModuleId, number>> {
  const log = read<Visit[]>(KEY, []), res: Partial<Record<ModuleId, number>> = {}
  // The counts of the first version, without time, help until there are enough visits.
  for (const [m, n] of Object.entries(read<Record<string, number>>(OLD, {}))) res[m as ModuleId] = n / (4 + log.length)
  const day = (t: number) => { const d = new Date(t); return d.getHours() + d.getMinutes() / 60 }
  for (const [m, at] of log) {
    const gap = Math.abs(day(now) - day(at)), hours = Math.min(gap, 24 - gap)
    res[m] = (res[m] ?? 0) + 0.5 ** (Math.max(0, now - at) / (240 * HOUR)) * (1 + 1.5 * Math.exp(-((hours / 2) ** 2)))
  }
  return res
}
/** The most wanted of `from`; until there are habits, the order given. */
export function often(from: ModuleId[], n = 4, now = Date.now()): ModuleId[] {
  const c = scores(now)
  return [...from].sort((a, b) => (c[b] ?? 0) - (c[a] ?? 0)).slice(0, n)
}
/**
 * The same as tiles that stay where the finger remembers them: one that is still wanted keeps its place, a new one takes the place of the one
 * that left, and it must be wanted clearly more (by a quarter), so two equal ones do not take turns.
 */
export function oftenTiles(from: ModuleId[], n: number, now = Date.now()): ModuleId[] {
  const c = scores(now), was = read<ModuleId[]>(TOP, []).filter((m) => from.includes(m)).slice(0, n)
  const worth = (m: ModuleId) => (c[m] ?? 0) * (was.includes(m) ? 1.25 : 1)
  const best = [...from].sort((a, b) => worth(b) - worth(a)).slice(0, n)
  const fresh = best.filter((m) => !was.includes(m))
  const res = [...was.map((m) => (best.includes(m) ? m : fresh.shift()!)), ...fresh].filter(Boolean)
  write(TOP, res)
  return res
}
