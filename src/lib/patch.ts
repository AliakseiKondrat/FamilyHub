/*
 * JSON Merge Patch: the settings a couple shares travel as "what changed", not as a whole, so two phones editing
 * different settings at once don't undo each other. Objects merge key by key, null removes a key, lists and plain
 * values replace. The server applies the same rules (jsonb_merge_patch in supabase/migrations).
 */
export type Patch = Record<string, unknown>

const isObj = (x: unknown): x is Patch => typeof x === 'object' && x !== null && !Array.isArray(x)

/** What turns `prev` into `next`; undefined when nothing changed. */
export function diffPatch(prev: Patch, next: Patch): Patch | undefined {
  const out: Patch = {}
  for (const k of new Set([...Object.keys(prev), ...Object.keys(next)])) {
    const a = prev[k], b = next[k]
    if (JSON.stringify(a) === JSON.stringify(b)) continue
    if (b === undefined || b === null) out[k] = null
    else if (isObj(a) && isObj(b)) { const d = diffPatch(a, b); if (d) out[k] = d }
    else out[k] = b
  }
  return Object.keys(out).length ? out : undefined
}

export function mergePatch(target: unknown, patch: unknown): unknown {
  if (!isObj(patch)) return patch
  const out: Patch = isObj(target) ? { ...target } : {}
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue
    if (v === null) delete out[k]
    else out[k] = mergePatch(out[k], v)
  }
  return out
}

/** Two unsent patches as one (the later wins); removals are kept for the server. */
export function joinPatches(first: Patch, second: Patch): Patch {
  const out: Patch = { ...first }
  for (const [k, v] of Object.entries(second)) {
    const a = out[k]
    out[k] = isObj(a) && isObj(v) ? joinPatches(a, v) : v
  }
  return out
}
