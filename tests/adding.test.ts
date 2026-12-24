import { describe, expect, it } from 'vitest'
import { base, getState } from '../src/store'
import { addItems } from '../src/screens/Groceries'
import { draft, parseSum } from '../src/screens/AddMenu'
import { addDays, parseQuick, today } from '../src/lib/date'
import type { CalEvent, Expense, Note, PlanItem, Task, Track, WatchItem } from '../src/types'

describe('the + over any screen', () => {
  const s = getState()
  it('reads a sum anywhere in the words', () => {
    expect(parseSum('кофе 15,50')).toEqual({ title: 'кофе', amount: 15.5 })
    expect(parseSum('300 zł prezent')).toEqual({ title: 'prezent', amount: 300 })
    expect(parseSum('кино')).toEqual({ title: 'кино', amount: 0 })
    expect((draft(s, 'budget', 'такси 24') as Expense).amount).toBe(24)
  })
  it('takes the day from the words, then from the screen', () => {
    expect(draft(s, 'calendar', 'ужин 19:00', { date: '2027-01-10' })).toMatchObject({ title: 'ужин', date: '2027-01-10', time: '19:00' } as Partial<CalEvent>)
    expect((draft(s, 'calendar', 'ужин завтра', { date: '2027-01-10' }) as CalEvent).date).toBe(addDays(today(), 1))
    expect((draft(s, 'step', 'музей 11:00', { date: '2027-01-15' }) as PlanItem)).toMatchObject({ date: '2027-01-15', time: '11:00', title: 'музей' })
    expect(parseQuick('chiamare mamma domani').due).toBe(addDays(today(), 1))
  })
  it('does not take a price for a date', () => expect(parseQuick('сыр 3.50')).toEqual({ title: 'сыр 3.50', due: undefined, time: undefined }))
  it('fills in the rest by the kind', () => {
    expect(draft(s, 'tasks', '!!! купить билеты завтра')).toMatchObject({ title: 'купить билеты', priority: 3 } as Partial<Task>)
    expect(draft(s, 'watch', 'Дюна', { status: 'watching' })).toMatchObject({ title: 'Дюна', status: 'watching' } as Partial<WatchItem>)
    expect((draft(s, 'lists', 'Дача: дрова, соль') as Note).items?.map((x) => x.text)).toEqual(['дрова', 'соль'])
    expect(draft(s, 'music', 'Queen - Innuendo')).toMatchObject({ artist: 'Queen', title: 'Innuendo' } as Partial<Track>)
    expect(draft(s, 'inbox', 'глянуть https://a.pl/x')).toMatchObject({ title: 'глянуть', url: 'https://a.pl/x' } as Partial<Note>)
  })
  it('is not swallowed by a hidden item of the other person', () => {
    const st = structuredClone({ ...s, me: 'a' as const, terms: [], groceries: [{ ...base('j'), title: 'Хлеб', category: 'other', done: true, privateTo: 'j' as const }] })
    addItems(st, 'хлеб')
    expect(st.groceries.map((g) => [g.title, g.done, g.privateTo])).toEqual([['Хлеб', false, undefined], ['Хлеб', true, 'j']])
    addItems(st, 'хлеб')
    expect(st.groceries).toHaveLength(2)
  })
})
