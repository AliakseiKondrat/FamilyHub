import { describe, expect, it } from 'vitest'
import { diffPatch, joinPatches, mergePatch } from '../src/lib/patch'

const base = { splitA: 50, users: { a: { name: 'A' }, j: { name: 'J' } }, game: { hat: 'x', pauses: [] as unknown[] }, since: '2020-01-01' }

describe('settings patches', () => {
  it('is empty when nothing changed', () => expect(diffPatch(base, structuredClone(base))).toBeUndefined())
  it('holds only what changed, deep inside', () =>
    expect(diffPatch(base, { ...base, users: { ...base.users, j: { name: 'Z' } } })).toEqual({ users: { j: { name: 'Z' } } }))
  it('marks removed keys with null, also when the value became undefined', () => {
    expect(diffPatch(base, { ...base, since: undefined })).toEqual({ since: null })
    expect(mergePatch(base, { since: null })).not.toHaveProperty('since')
  })
  it('replaces lists as a whole', () => expect(mergePatch({ l: [1, 2] }, { l: [3] })).toEqual({ l: [3] }))
  it('brings the old value to the new one', () => {
    const next = { ...base, splitA: 60, game: { hat: 'y', pauses: [{ from: 'a', to: 'b' }], scene: 's' }, since: undefined }
    expect(mergePatch(base, diffPatch(base, next))).toEqual(JSON.parse(JSON.stringify(next)))
  })
  it('keeps both edits made from the same starting point', () => {
    const mine = diffPatch(base, { ...base, game: { ...base.game, hat: 'cap' } })
    const theirs = diffPatch(base, { ...base, game: { ...base.game, scene: 'sea' }, splitA: 70 })
    expect(mergePatch(mergePatch(base, mine), theirs)).toEqual({ ...base, splitA: 70, game: { hat: 'cap', pauses: [], scene: 'sea' } })
  })
  it('joins two unsent patches, keeping removals', () => {
    const p = joinPatches({ since: null, game: { hat: 'a' } }, { game: { scene: 'b' }, splitA: 1 })
    expect(p).toEqual({ since: null, game: { hat: 'a', scene: 'b' }, splitA: 1 })
  })
})
