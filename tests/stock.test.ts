import { describe, expect, it } from 'vitest'
import { atHome, boughtAgain, coreOf, putHome, usedUp } from '../src/lib/pantry'
import { seasonOf, DAY_CAP } from '../src/lib/game'
import { addDays, today } from '../src/lib/date'
import type { Act, Grocery, State, StockItem } from '../src/types'

const d = today()
const g = (title: string, over: Partial<Grocery> = {}) => ({ id: 'g-' + title, title, category: 'pantry', done: true, doneAt: d, createdBy: 'a', createdAt: d, ...over }) as Grocery
const k = (title: string, over: Partial<StockItem> = {}) => ({ id: 'k-' + title, title, category: 'pantry', createdBy: 'a', createdAt: d, ...over }) as StockItem
const st = (groceries: Grocery[], stock: StockItem[] = [], over: Partial<State> = {}) => ({ me: 'a', terms: [], groceries, stock, ...over }) as unknown as State

describe('what is at home is a list of its own', () => {
  const names = (s: State) => atHome(s, s.groceries, s.stock).map((x) => x.title).sort()

  it('shows our own things and fresh purchases, not old ones or unbought ones', () => {
    expect(names(st([g('Рис'), g('Соль', { done: false }), g('Мука', { doneAt: addDays(d, -90) })], [k('Яйца')]))).toEqual(['Рис', 'Яйца'])
  })
  it('purchases stay out when the switch is off', () => {
    expect(names(st([g('Рис')], [k('Яйца')], { pantry: { auto: false, days: 14 } }))).toEqual(['Яйца'])
  })
  it('using a thing up never touches the shopping list, and buying it again brings it back', () => {
    const s = st([g('Рис')])
    const before = JSON.stringify(s.groceries)
    usedUp(s, atHome(s, s.groceries, s.stock)[0], k('Рис'))
    expect(names(s)).toEqual([])
    expect(JSON.stringify(s.groceries)).toBe(before)
    boughtAgain(s, 'Рис')
    expect(names(s)).toEqual(['Рис'])
  })
  it('adding the same thing twice keeps one', () => {
    const s = st([])
    putHome(s, k('Яйца')); putHome(s, k('яйца', { id: 'k2' }))
    expect(names(s)).toHaveLength(1)
  })
  it('takes the thing itself out of a line of a recipe', () => {
    expect(coreOf(st([g('Мука')]), '200 г муки')).toBe('Мука')
    expect(coreOf(st([]), '3 ст. л. сахара').toLowerCase()).toContain('сахар')
  })
})

describe('a season', () => {
  const act = (kind: Act['kind'], date: string, i = 0) => ({ id: `${kind}:${date}:${i}`, kind, date, createdBy: 'a', createdAt: date }) as Act
  it('counts one month only, with the daily cap', () => {
    const old = Array.from({ length: 30 }, (_, i) => act('trip', '2026-03-05', i))
    expect(seasonOf([...old, act('task', '2026-04-02')], '2026-04', '2026-04-20')).toEqual({ xp: 13, days: 1 })
    expect(seasonOf(old, '2026-03', '2026-04-20')).toEqual({ xp: DAY_CAP, days: 1 })
  })
})
