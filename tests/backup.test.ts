import { describe, expect, it } from 'vitest'
import { base, getState } from '../src/store'
import type { Task } from '../src/types'
import { countRecords, readBackup } from '../src/lib/backup'

describe('a saved copy', () => {
  const s = { ...getState(), tasks: [{ ...base('a'), title: 'x' } as Task] }
  it('comes back whole', () => {
    const x = readBackup(JSON.stringify(s), s)!
    expect(x.tasks).toEqual(s.tasks); expect(x.prefs).toEqual(s.prefs); expect(x).not.toHaveProperty('me')
    expect(countRecords(x)).toBeGreaterThan(0)
  })
  it('refuses anything else', () => {
    for (const bad of ['', '{"a":1}', '[]', 'null', '{"tasks":[]}', '{"users":{},"tasks":"x","groceries":[]}']) expect(readBackup(bad, s)).toBeNull()
  })
  it('leaves out broken parts', () => {
    const x = readBackup(JSON.stringify({ ...s, events: 'x', watch: [null], prefs: 5, lang: 7, junk: 1 }), s)!
    for (const k of ['events', 'watch', 'prefs', 'lang', 'junk']) expect(x).not.toHaveProperty(k)
  })
})
