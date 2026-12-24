import type { ModuleId } from '../types'

/** How often each section is opened on this device; older visits weigh less, so the list follows the habits. */
const KEY = 'familyhub:often'
type Counts = Partial<Record<ModuleId, number>>
const read = (): Counts => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Counts } catch { return {} } }
export function visited(m: ModuleId) {
  const c = read()
  for (const k of Object.keys(c) as ModuleId[]) c[k] = c[k]! * 0.98
  c[m] = (c[m] ?? 0) + 1
  try { localStorage.setItem(KEY, JSON.stringify(c)) } catch { /* private mode */ }
}
/** The most opened of `from`; until there are habits, the order given. */
export function often(from: ModuleId[], n = 4): ModuleId[] {
  const c = read()
  return [...from].sort((a, b) => (c[b] ?? 0) - (c[a] ?? 0)).slice(0, n)
}
