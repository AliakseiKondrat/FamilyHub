import { beforeEach, describe, expect, it, vi } from 'vitest'
import { blankState } from '../src/demo'
import { balance, bookRecurring, monthSpending } from '../src/screens/Budget'
import { getState, replaceState } from '../src/store'
import type { Expense, State } from '../src/types'

let n = 0
const exp = (x: Partial<Expense>): Expense =>
  ({ id: `e${n++}`, createdBy: 'a', createdAt: '', title: '', amount: 100, currency: 'PLN', category: 'food', paidBy: 'a', shared: true, date: '2026-03-05', ...x }) as Expense
const state = (expenses: Expense[], x: Partial<State> = {}): State => ({ ...blankState(), me: 'a', splitA: 50, expenses, ...x })

describe('who owes whom', () => {
  it('splits shared costs, mirrored for the partner', () => {
    const s = state([exp({ amount: 100 }), exp({ amount: 40, paidBy: 'j' })])
    expect(balance(s, 'a')).toBe(30)
    expect(balance(s, 'j')).toBe(-30)
  })
  it('follows the configured share', () => expect(balance(state([exp({})], { splitA: 70 }), 'a')).toBe(30))
  it('a settlement clears the debt', () => expect(balance(state([exp({}), exp({ amount: 50, paidBy: 'j', settlement: true })]), 'a')).toBe(0))
  it('ignores income, personal and jointly paid costs', () =>
    expect(balance(state([exp({ income: true }), exp({ shared: false }), exp({ paidBy: 'both' })]), 'a')).toBe(0))
})

describe('month totals', () => {
  it("leaves out other months, settlements and the partner's own spending", () => {
    const s = state([exp({}), exp({ date: '2026-02-28' }), exp({ settlement: true }), exp({ shared: false, paidBy: 'j', createdBy: 'j' }), exp({ shared: false, amount: 7 }), exp({ income: true, amount: 500 })])
    expect(monthSpending(s, '2026-03')).toMatchObject({ spent: 107, income: 500 })
    expect(monthSpending(s, '2026-03', 'mine').spent).toBe(7)
  })
})

describe('recurring payments', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 2, 10, 12)) })
  it('books what is due once', () => {
    const rent = { id: 'r', createdBy: 'a', createdAt: '', title: 'Rent', amount: 2000, category: 'home', paidBy: 'a', shared: true, day: 10, active: true }
    replaceState(state([], { recurring: [rent, { ...rent, id: 'later', day: 11 }, { ...rent, id: 'off', active: false }] as any }))
    bookRecurring(); bookRecurring()
    expect(getState().expenses.map((e) => [e.id, e.date])).toEqual([['rec-r-2026-03', '2026-03-10']])
  })
})

describe('a monthly payment and its entries', () => {
  beforeEach(() => { vi.useRealTimers() })
  const month = new Date().toLocaleDateString('sv').slice(0, 7)
  const rec = { id: 'r1', createdBy: 'a', createdAt: '', title: 'YouTube', amount: 60, category: 'subscriptions', paidBy: 'both', shared: true, day: 1, active: true } as State['recurring'][0]
  it('an entry deleted by hand does not come back in the same month', () => {
    replaceState(state([], { recurring: [rec] }))
    bookRecurring()
    expect(getState().expenses).toHaveLength(1)
    replaceState({ ...getState(), expenses: [] })
    bookRecurring()
    expect(getState().expenses).toHaveLength(0)
  })
  it('an expense made monthly by hand is not written a second time', () => {
    replaceState(state([exp({ date: month + '-01', recurringId: 'r1' })], { recurring: [rec] }))
    bookRecurring()
    expect(getState().expenses).toHaveLength(1)
  })
  it('day 31 falls on the last day of a short month', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 1, 28, 12))
    replaceState(state([], { recurring: [{ ...rec, day: 31 }] }))
    bookRecurring()
    vi.useRealTimers()
    expect(getState().expenses.map((e) => e.date)).toEqual(['2027-02-28'])
  })
})
