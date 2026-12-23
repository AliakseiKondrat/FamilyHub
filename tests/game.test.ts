import { describe, expect, it } from 'vitest'
import { blankState } from '../src/demo'
import { addDays } from '../src/lib/date'
import { DAY_CAP, FREEZES_PER_MONTH, LEVEL_MAX, TAP_GOAL, deriveActs, levelOf, levelXp, progress } from '../src/lib/game'
import { claimCulture, cultureItem, isoWeek, joinMarathon, leaveMarathon, marathonOf } from '../src/lib/marathon'
import type { Act } from '../src/types'

const act = (kind: Act['kind'], date: string, n = 0, by: 'a' | 'j' = 'a', count?: number) =>
  ({ id: `act:${kind}:${date}:${n}:${by}`, kind, ref: `${date}:${n}`, date, createdBy: by, createdAt: date + 'T12:00:00Z', count }) as Act
const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

describe('flame', () => {
  it('grows every day something is done together', () =>
    expect(progress(range('2026-03-01', 10).map((d) => act('task', d)), [], '2026-03-10')).toMatchObject({ streak: 10, best: 10, todayFed: true }))
  it('does not go out before today is over', () =>
    expect(progress(range('2026-03-01', 3).map((d) => act('task', d)), [], '2026-03-04')).toMatchObject({ streak: 3, todayFed: false }))
  it('is saved by the freezes of the month, then goes out', () => {
    const acts = [act('task', '2026-03-01')]
    expect(progress(acts, [], addDays('2026-03-02', FREEZES_PER_MONTH)).streak).toBe(1 + FREEZES_PER_MONTH)
    expect(progress(acts, [], addDays('2026-03-03', FREEZES_PER_MONTH)).streak).toBe(0)
  })
  it('rests during a trip without using freezes', () => {
    const p = progress([act('task', '2026-03-01'), act('task', '2026-03-12')], [{ from: '2026-03-02', to: '2026-03-11' }], '2026-03-12')
    expect(p).toMatchObject({ streak: 2, freezesLeft: FREEZES_PER_MONTH })
  })
  it('counts taps only when both reach the goal', () => {
    const d = '2026-03-01'
    expect(progress([act('taps', d, 0, 'a', TAP_GOAL)], [], d).todayFed).toBe(false)
    expect(progress([act('taps', d, 0, 'a', TAP_GOAL), act('taps', d, 0, 'j', TAP_GOAL)], [], d).todayFed).toBe(true)
  })
})

describe('levels', () => {
  it('caps the XP of a day', () => {
    const d = '2026-03-01'
    const p = progress(Array.from({ length: 200 }, (_, i) => act('task', d, i)), [], d)
    expect(p.xp).toBe(DAY_CAP)
    expect(p.dayRaw).toBeGreaterThan(DAY_CAP)
  })
  it('turns over exactly at each threshold', () => {
    for (const n of [2, 10, 100, 499]) {
      expect(levelOf(levelXp(n)).level).toBe(n)
      expect(levelOf(levelXp(n) - 1).level).toBe(n - 1)
    }
    expect(levelOf(1e9).level).toBe(LEVEL_MAX)
  })
})

describe('joint actions', () => {
  it('a ticked task counts once, an example never', () => {
    const prev = blankState()
    prev.tasks = [{ id: 't', done: false }, { id: 'x', done: false, example: true }] as any
    const next = structuredClone(prev)
    next.tasks.forEach((t) => { t.done = true })
    deriveActs(prev, next)
    deriveActs(prev, next)
    expect(next.acts.map((a) => a.kind)).toEqual(['task'])
  })
})

describe('marathon', () => {
  const mon = '2026-03-02' // a Monday
  const quests = (days: string[]) => days.flatMap((d) => [0, 1, 2].map((n) => act('quest', d, n)))
  const state = (acts: Act[], from = mon) => { const s = blankState(); s.acts = acts; joinMarathon(s, from); return s }

  it('knows ISO weeks at the turn of the year', () => {
    expect(isoWeek('2026-12-31')).toEqual({ year: 2026, week: 53 })
    expect(isoWeek('2027-01-03')).toEqual({ year: 2026, week: 53 })
    expect(isoWeek('2027-01-04')).toEqual({ year: 2027, week: 1 })
  })
  it('gives the country for a whole week', () => {
    const m = marathonOf(state(quests(range(mon, 7))), '2026-03-09')
    expect(m.streak).toBe(1)
    expect(m.earned.has(cultureItem(m.weeks[0].culture))).toBe(true)
  })
  it('a missed day costs the week', () => {
    const m = marathonOf(state(quests(range(mon, 7).filter((d) => d !== '2026-03-05'))), '2026-03-09')
    expect(m).toMatchObject({ streak: 0, stamps: [] })
    expect(m.missed).toHaveLength(1)
  })
  it('joining on a Friday does not break or win the week', () => {
    const m = marathonOf(state(quests(range('2026-03-06', 10)), '2026-03-06'), '2026-03-16')
    expect(m.stamps).toHaveLength(1)
    expect(m.streak).toBe(1)
  })
  it('leaving mid-week wins nothing', () => {
    const s = state(quests(range(mon, 5)))
    leaveMarathon(s, '2026-03-07')
    expect(marathonOf(s, '2026-03-20')).toMatchObject({ joined: false, stamps: [], best: 0 })
  })
  it('a full month gives a joker that claims a missed country', () => {
    const days = range(mon, 60).filter((d) => d !== '2026-03-05')
    const s = state(quests(days))
    const before = marathonOf(s, '2026-04-02')
    expect(before.jokers).toBe(1)
    claimCulture(s, before.missed[0].code)
    const after = marathonOf(s, '2026-04-02')
    expect(after.jokers).toBe(0)
    expect(after.missed).toHaveLength(0)
  })
})
