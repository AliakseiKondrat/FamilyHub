import type { State } from '../types'

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
/** Lists of plain values or without ids; everything else in the state that is a list holds records. */
const LOOSE = ['watchSites', 'sharedPeriodDays']

/**
 * What a saved file gives back: only parts we know and of the right shape, settings laid over the present ones.
 * Null when it is not a copy of this app, so a wrong file can never empty or break anything.
 */
export function readBackup(text: string, now: State): Partial<State> | null {
  let data: unknown
  try { data = JSON.parse(text) } catch { return null }
  if (!isObj(data) || !isObj(data.users) || !Array.isArray(data.tasks) || !Array.isArray(data.groceries)) return null
  const out: Record<string, unknown> = {}
  const cur = now as unknown as Record<string, unknown>
  for (const [k, v] of Object.entries(data)) {
    const was = cur[k]
    if (k === 'me' || k === 'version' || v == null) continue
    if (Array.isArray(was)) { if (Array.isArray(v) && (LOOSE.includes(k) || v.every((x) => isObj(x) && typeof x.id === 'string'))) out[k] = v }
    else if (isObj(was)) { if (isObj(v)) out[k] = k === 'budgets' ? v : { ...was, ...v } }
    else if (was === undefined ? ['since', 'couplePhoto', 'watchSites', 'sharedPeriodDays', 'pantry'].includes(k) && (LOOSE.includes(k) ? Array.isArray(v) : typeof v === 'string') : typeof v === typeof was) out[k] = v
  }
  return out as Partial<State>
}

/** How many records a copy holds, to say before it replaces anything. */
export const countRecords = (x: Partial<State>) => Object.entries(x).reduce((n, [k, v]) => n + (Array.isArray(v) && !LOOSE.includes(k) && !k.endsWith('Cats') ? v.length : 0), 0)
