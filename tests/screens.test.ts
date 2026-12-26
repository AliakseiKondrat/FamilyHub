import { beforeEach, describe, expect, it } from 'vitest'
import { base, getState, update } from '../src/store'
import { ask, setBalance } from '../src/lib/ask'
import { bothFree } from '../src/lib/views'
import { countryOf, flagOf } from '../src/lib/countries'
import { forecastDays, lateBy } from '../src/lib/cycle'
import { hasAt, isIngredient, weekNeeds } from '../src/lib/pantry'
import { KEYS, planEvening, plus, startAt } from '../src/lib/evening'
import { liveModule, upgradePrefs } from '../src/defaults'
import { monthStory } from '../src/lib/spending'
import { often, oftenTiles, visited } from '../src/lib/often'
import { sameThing, shelfOf, termOf } from '../src/lib/terms'
import { place } from '../src/screens/TodaySetup'
import { playlistOf, songForMe } from '../src/screens/Music'
import { takePrio } from '../src/screens/Tasks'
import { memoryOf } from '../src/screens/Photos'
import { addDays, today } from '../src/lib/date'
import type { Expense, Grocery, State, Term, Track } from '../src/types'
import en from '../src/lang/en'
import pl from '../src/lang/pl'
import es from '../src/lang/es'
import it_ from '../src/lang/it'

const d = '2026-12-24'
const b = (x: object) => ({ ...base('a'), ...x }) as never
const set = (f: (s: State) => void) => { update((s) => { s.me = 'a'; f(s) }); return getState() }
const term = (word: string, meaning: string, category?: string) => b({ word, meaning, category }) as Term
const gro = (title: string, more = {}) => b({ title, category: 'other', done: false, ...more }) as Grocery

describe('our own words', () => {
  const terms = [term('фрытки', 'замороженная картошка фри', 'frozen'), term('сыр', 'моцарелла')]
  it('finds whole words only, in any case', () => {
    expect(termOf(terms, 'Фрытки 2 пачки')?.word).toBe('фрытки')
    expect(termOf(terms, 'сырники')).toBeUndefined()
  })
  it('the word and its meaning are one thing', () => {
    expect(sameThing(terms, 'фрытки', 'Замороженная картошка фри')).toBe(true)
    expect(sameThing(terms, 'фрытки', 'картошка')).toBe(false)
  })
  it('goes to the shelf we said, and falls back when it is hidden', () => {
    const cats = getState().groceryCats
    expect(shelfOf({ terms, groceryCats: cats }, 'фрытки')).toBe('frozen')
    expect(shelfOf({ terms, groceryCats: cats.map((c) => ({ ...c, hidden: c.id !== 'other' })) }, 'фрытки')).toBe('other')
  })
})

describe('what is at home', () => {
  it('matches forms of a word, not lookalikes', () => {
    for (const [x, y] of [['200 г муки', 'Мука'], ['3 яйца', 'Яйца'], ['помидоров 2 шт', 'Помидоры'], ['2 eggs', 'Eggs']]) expect(isIngredient([], x, y), `${x} = ${y}`).toBe(true)
    for (const [x, y] of [['рис', 'Рислинг'], ['сахар', 'Молоко'], ['лук', 'Лукошко клубники']]) expect(isIngredient([], x, y), `${x} ≠ ${y}`).toBe(false)
  })
  it('bought lately is at home, on the list is on the list, long ago is gone', () => {
    const g = [gro('Мука', { done: true, doneAt: today() }), gro('Молоко'), gro('Сыр', { done: true, doneAt: addDays(today(), -40) })]
    expect(['200 г муки', 'молоко 1 л', 'сыр', 'соль'].map((x) => hasAt({ terms: [] }, g, x))).toEqual(['home', 'list', 'no', 'home'])
  })
  it('a week needs every missing thing once', () => {
    const r = [b({ id: 'r1', title: 'A', ingredients: ['лук', 'рис'] }), b({ id: 'r2', title: 'B', ingredients: ['1 лук', 'курица'] })] as never[]
    expect(weekNeeds({ terms: [] }, [], r, [b({ date: d, title: 'A', recipeId: 'r1' }), b({ date: d, title: 'B', recipeId: 'r2' }), b({ date: d, title: 'Пицца' })])).toEqual(['лук', 'рис', 'курица'])
  })
})

describe('the story of a month', () => {
  const e = (date: string, amount: number, category = 'groceries', more = {}) => b({ date, amount, category, title: '', shared: true, paidBy: 'a', ...more }) as Expense
  it('has nothing to say about an empty month', () => expect(monthStory([], [], '2026-12', d)).toMatchObject({ weeks: { length: 4 } }))
  it('covers every day of any month exactly once', () => {
    for (const m of ['2026-02', '2028-02', '2026-04', '2026-12']) {
      const w = monthStory([], [], m, d).weeks
      w.forEach((x, i) => { expect(x.from).toBe(i ? w[i - 1].to + 1 : 1) })
      expect(w[w.length - 1].to).toBe(new Date(+m.slice(0, 4), +m.slice(5), 0).getDate())
    }
  })
  it('names the category that made the week dearer; income and settling up do not count', () => {
    const st = monthStory([e('2026-12-02', 70), e('2026-12-09', 70), e('2026-12-16', 70), e('2026-12-23', 400, 'gifts'), e('2026-12-23', 9000, 'fun', { income: true }), e('2026-12-23', 9000, 'fun', { settlement: true })], [e('2026-11-05', 300)], '2026-12', d)
    expect(st.week).toMatchObject({ verdict: 'more', cat: 'gifts' })
    expect(st.top).toEqual({ cat: 'gifts', sum: 400 })
    expect(st.month).toEqual({ verdict: 'busier', pct: 103 })
  })
})

describe('both free', () => {
  const ev = (time?: string, endTime?: string) => b({ title: 'x', date: d, time, endTime, who: 'a', repeat: 'none' })
  it('the longest common gap', () => {
    expect(bothFree([])).toBeUndefined()
    expect(bothFree([ev('09:00', '18:00')])).toEqual({ from: '18:00', to: '23:00' })
    expect(bothFree([ev('09:00', '12:00'), ev('11:00', '13:00'), ev('20:00', '22:30')])).toEqual({ from: '13:00', to: '20:00' })
    expect(bothFree([ev('08:00', '02:00')])).toBeNull()
    expect(bothFree([ev('09:00', '18:00')], '19:15')).toEqual({ from: '19:15', to: '23:00' })
  })
})

describe('small helpers', () => {
  it('exclamation marks set the urgency', () => {
    expect(takePrio('!! позвонить')).toEqual({ text: 'позвонить', priority: 2 })
    expect(takePrio('купить торт !!!')).toEqual({ text: 'купить торт', priority: 3 })
    expect(takePrio('ура!')).toEqual({ text: 'ура!' })
  })
  it('a tile taken elsewhere changes places', () => {
    expect(place(['a', 'b', 'c'], 0, 'c')).toEqual(['c', 'b', 'a'])
    expect(place(['a', 'b', 'c'], 1, 'x')).toEqual(['a', 'x', 'c'])
    expect(place(['a'], 1, 'b')).toEqual(['a', 'b'])
  })
  it('countries by name or city, not inside other words', () => {
    expect(countryOf('Осло')).toBe('NO'); expect(countryOf('Trip', 'Lizbona, Portugalia')).toBe('PT'); expect(countryOf('Роман')).toBeUndefined()
    expect(flagOf('NO')).toBe('🇳🇴')
  })
  it('the most opened section goes first', () => {
    localStorage.clear()
    expect(often(['budget', 'music', 'pet'], 2)).toEqual(['budget', 'music'])
    visited('pet'); visited('pet'); visited('music')
    expect(often(['budget', 'music', 'pet'], 2)).toEqual(['pet', 'music'])
  })
  it('habits have their hours and grow old', () => {
    localStorage.clear()
    const at = (day: number, h: number) => new Date(2026, 11, day, h).getTime()
    for (const d of [20, 21, 22, 23]) { visited('recipes', at(d, 19)); visited('inbox', at(d, 8)) }
    expect(often(['budget', 'inbox', 'recipes'], 1, at(24, 19))).toEqual(['recipes'])
    expect(often(['budget', 'recipes', 'inbox'], 1, at(24, 8))).toEqual(['inbox'])
    // Two months later one visit a day before outweighs the old evenings.
    visited('travel', new Date(2027, 1, 22, 12).getTime())
    expect(often(['recipes', 'inbox', 'travel'], 1, new Date(2027, 1, 23, 19).getTime())).toEqual(['travel'])
  })
  it('tiles keep their places: a new one takes the place of the one that left', () => {
    localStorage.clear()
    const from = ['budget', 'music', 'pet', 'travel', 'watch'] as const, noon = new Date(2026, 11, 24, 12).getTime()
    expect(oftenTiles([...from], 2, noon)).toEqual(['budget', 'music'])
    visited('music', noon); visited('music', noon); visited('watch', noon)
    expect(oftenTiles([...from], 2, noon)).toEqual(['watch', 'music'])
    visited('pet', noon) // the same as «watch»: not enough to push it out
    expect(oftenTiles([...from], 2, noon)).toEqual(['watch', 'music'])
    visited('pet', noon)
    expect(oftenTiles([...from], 2, noon)).toEqual(['pet', 'music'])
  })
  it('removed sections lead somewhere that exists', () => {
    expect(liveModule('home')).toBe('tasks'); expect(liveModule('archive')).toBe('inbox'); expect(liveModule('photos')).toBe('dates'); expect(liveModule('nope')).toBeUndefined()
    const p = upgradePrefs({ tabs: ['today', 'home', 'budget'], favorites: ['archive', 'photos', 'dates'], startTab: 'home' } as never)
    expect(p.tabs).toEqual(['today', 'budget']); expect(p.favorites).toEqual(['inbox', 'dates']); expect(p.startTab).toBe('tasks')
    expect(p.todayStats).toHaveLength(3); expect(new Set(p.todayBlocks.map((x) => x.id)).size).toBe(p.todayBlocks.length)
    expect(upgradePrefs(p)).toEqual(p)
  })
})

describe('an evening out of three answers', () => {
  it('always has two different steps or more, and every stock idea has a text', () => {
    for (const time of ['short', 'long'] as const) for (const money of ['free', 'cheap', 'any'] as const) for (const where of ['home', 'out'] as const) for (let n = 0; n < 12; n++) {
      const x = planEvening({ time, money, where }, { places: [], recipes: [], watch: [] }, n)
      expect(x.length, `${time} ${money} ${where} ${n}`).toBeGreaterThan(1)
      expect(new Set(x.map((k) => k.key)).size).toBe(x.length)
      for (const k of x) expect(en).toHaveProperty(`dp.${k.key}`)
    }
    expect(KEYS).toHaveLength(20)
  })
  it('starts in time and runs past midnight', () => {
    expect(startAt(new Date(2026, 11, 24, 9))).toBe('18:00'); expect(startAt(new Date(2026, 11, 24, 19, 10))).toBe('20:00'); expect(plus('23:30', 60)).toBe('00:30')
  })
})

describe('music and memories', () => {
  const tr = (title: string, by: 'a' | 'j', at: string, more = {}) => ({ ...base(by), title, artist: 'X', likes: [], createdAt: at, ...more }) as unknown as Track
  it('the latest song from the partner is on top', () => {
    const l = [tr('mine', 'a', '2026-12-20T10:00:00Z'), tr('old', 'j', '2026-12-01T10:00:00Z'), tr('new', 'j', '2026-12-10T10:00:00Z')]
    expect(songForMe(l, 'a')?.title).toBe('new'); expect(songForMe(l, 'j')?.title).toBe('mine'); expect(songForMe([], 'a')).toBeUndefined()
  })
  it('the same song is in the playlist once with both hearts', () => {
    const l = playlistOf([tr('one', 'a', '2026-12-01T10:00:00Z', { likes: ['a'] }), tr('one', 'j', '2026-12-05T10:00:00Z', { likes: ['j'] }), tr('two', 'j', '2026-12-02T10:00:00Z')])
    expect(l.map((x) => x.title)).toEqual(['one', 'two']); expect([...l[0].likes].sort()).toEqual(['a', 'j'])
  })
  it('a photo of this day in an earlier year wins', () => {
    const s = set((st) => { st.photos = [b({ createdAt: '2026-10-01T10:00:00Z' }), b({ createdAt: '2025-12-24T10:00:00Z' })] })
    expect(memoryOf(s, d)?.years).toBe(1)
    expect(memoryOf(set((st) => { st.photos = [] }), d)).toBeUndefined()
  })
})

describe('cycle forecast', () => {
  it('days ahead and being late', () => {
    const s = set((st) => { st.periods = [b({ start: '2026-11-20' })]; st.cycleLength = 28; st.periodLength = 5 })
    const f = forecastDays(s, 2)
    expect(f.has('2026-12-18')).toBe(true); expect(f.has('2026-12-22')).toBe(true); expect(f.has('2026-12-23')).toBe(false); expect(f.size).toBe(10)
    expect(lateBy(s, '2026-12-20')).toBe(2); expect(lateBy(s, '2026-12-10')).toBe(0)
  })
})

describe('ask', () => {
  let s: State
  beforeEach(() => {
    s = set((st) => {
      st.since = '2020-01-01'
      st.events = [b({ title: 'Концерт', date: d, time: '19:00', repeat: 'none', who: 'both' })]
      st.tasks = [b({ title: 'Забрать посылку', done: false, repeat: 'none', assignee: 'a', due: d })]
      st.petRecords = [b({ kind: 'vet', title: 'Осмотр', date: '2026-01-10', nextDue: '2027-01-15' })]
      st.trips = [b({ title: 'Осло', destination: 'Осло', start: '2027-01-20', end: '2027-01-25', currency: 'EUR' })]
      st.groceries = [gro('Молоко'), gro('Хлеб', { done: true })]
      st.recipes = [b({ title: 'Паста', ingredients: [] })]; st.meals = []
      st.wishes = [b({ title: 'Духи', owner: 'j', kind: 'gift' }), b({ title: 'Моё', owner: 'a', kind: 'gift' })]
      st.expenses = [b({ title: 'x', amount: 100, category: 'groceries', date: '2026-12-03', shared: true, paidBy: 'a', currency: 'PLN' }), b({ title: 'y', amount: 40, category: 'fun', date: '2026-12-04', shared: true, paidBy: 'a', currency: 'PLN' })]
    })
    setBalance(() => 70)
  })
  const want: Record<string, object> = {
    vet: { kind: 'when', date: '2027-01-15', to: 'pet' }, spent: { kind: 'spent', sum: 100 }, today: { kind: 'day', date: d }, buy: { kind: 'list', what: 'buy', items: ['Молоко'] },
    dinner: { kind: 'list', what: 'cook', items: ['Паста'] }, trip: { kind: 'when', date: '2027-01-20', to: 'travel' }, owe: { kind: 'owe', sum: 70 }, gift: { kind: 'list', what: 'gift', items: ['Духи'] },
  }
  for (const [lang, dict] of Object.entries({ en, pl, es, it: it_ })) it(`every suggested question is understood: ${lang}`, () => {
    for (const k in want) expect(ask(s, (dict as Record<string, string>)[`ask.h.${k}`], d), `${lang} ${k}`).toMatchObject(want[k])
  })
  it('and in Russian, with everyday wording', () => {
    const q: [string, object][] = [['Когда ветеринар?', want.vet], ['Сколько потратили на еду?', want.spent], ['Что сегодня?', want.today], ['Что купить?', want.buy], ['Что приготовить?', want.dinner],
      ['Сколько дней до поездки?', want.trip], ['Кто кому должен?', want.owe], ['Что подарить?', want.gift], ['Когда концерт', { kind: 'when', time: '19:00' }], ['сколько мы вместе', { kind: 'together' }],
      ['сколько потратили', { kind: 'spent', sum: 140 }], ['посылка', { kind: 'found' }], ['абракадабра', { kind: 'none' }], ['', { kind: 'none' }]]
    for (const [x, y] of q) expect(ask(s, x, d), x).toMatchObject(y)
  })
  it('prefers the record that is about the thing itself', () => {
    update((st) => { st.tasks = [b({ title: 'Выбрать отель в Осло', done: false, repeat: 'none', assignee: 'a', due: '2026-12-29' })] })
    expect(ask(getState(), 'когда Осло', d)).toMatchObject({ kind: 'when', to: 'travel' })
  })
  it('does not give away a surprise', () => {
    const z = set((st) => { st.events = [{ ...(b({ title: 'Вечеринка', date: d, repeat: 'none', who: 'both' }) as object), createdBy: 'j', surpriseFor: 'a' } as never] })
    expect(ask(z, 'когда вечеринка', d).kind).not.toBe('when')
  })
})
