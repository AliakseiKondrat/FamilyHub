import { describe, expect, it } from 'vitest'
import { BAR, BIG, BLOCKS, ROW, TITLE, cleanWidgets, compose, gather, newWidget, nextOn, pickWidget, type WidgetBlock, type WidgetData, type WidgetItem, type WidgetSize } from '../supabase/functions/api/widget'
import { previewWidget, widgetScript } from '../src/lib/widget'
import { getState } from '../src/store'
import type { Lang } from '../src/types'

const d = '2026-12-26', now = Date.parse(d + 'T10:00:00Z')
const row = (collection: string, data: object) => ({ collection, data })
const rows = [
  row('tasks', { title: 'Оплатить интернет', due: d, time: '20:00', assignee: 'a', done: false }),
  row('tasks', { title: 'Фильтр', due: '2026-12-20', assignee: 'both', done: false }),
  row('tasks', { title: 'Не моё', due: d, assignee: 'j', done: false }),
  row('tasks', { title: 'Завтрашнее', due: '2026-12-27', assignee: 'a', done: false }),
  row('events', { title: 'День рождения', date: '1990-12-29', who: 'both', repeat: 'yearly' }),
  row('events', { title: 'Гости', date: '2026-12-24', endDate: '2026-12-28', who: 'both', repeat: 'none' }),
  row('events', { title: 'Прошло', date: '2026-12-01', who: 'both', repeat: 'none' }),
  ...['Молоко', 'Хлеб', 'Сыр', 'Бананы'].map((title) => row('groceries', { title, done: false })), row('groceries', { title: 'Куплено', done: true }),
  row('trips', { title: 'Осло', destination: 'Осло', start: '2027-01-15', end: '2027-01-20', costs: [] }),
  row('goals', { title: 'Осло', emoji: '🇳🇴', target: 6000, saved: 1500 }), row('goals', { title: 'Диван', emoji: '🛋️', target: 1000, saved: 999 }),
  row('statuses', { text: 'За рулём', emoji: '🚗', createdBy: 'j', at: '2026-12-26T09:00:00.000Z' }), row('statuses', { text: 'Моё', createdBy: 'a', at: '2026-12-26T09:30:00.000Z' }),
  row('loveNotes', { text: 'Люблю', to: 'a', createdBy: 'j', deliverAt: '2026-12-26T08:00:00.000Z' }), row('loveNotes', { text: 'Ещё рано', to: 'a', createdBy: 'j', deliverAt: '2026-12-26T18:00:00.000Z' }),
]
const opts = { me: 'a' as const, today: d, now, users: { a: { name: 'Лёша' }, j: { name: 'Юля' } }, currency: 'PLN', phrase: 'Фраза' }
const data = gather(rows, opts), empty = gather([], opts)
const texts = (items: WidgetItem[]) => items.flatMap((x) => ('text' in x ? [x.text] : []))
const height = (items: WidgetItem[]) => items.reduce((a, x) => a + (x.k === 'line' ? ROW * x.lines : x.k === 'title' ? TITLE : x.k === 'big' ? BIG : x.k === 'bar' ? BAR : x.k === 'text' ? x.size * 1.25 * x.lines : 0), 0)

describe('what a widget can show', () => {
  it('my tasks for today, late ones too; not the partner’s and not tomorrow’s', () => {
    expect(data.tasks).toEqual([{ title: 'Оплатить интернет', time: '20:00', overdue: false }, { title: 'Фильтр', time: null, overdue: true }])
  })
  it('repeating and long events are not lost', () => {
    expect(data.events).toEqual([{ title: 'Гости', date: d, time: null, now: true }, { title: 'День рождения', date: '2026-12-29', time: null }])
    expect(nextOn({ date: '2026-12-01', repeat: 'weekly' }, d)).toBe('2026-12-29')
    expect(nextOn({ date: '2026-10-31', repeat: 'monthly' }, d)).toBe('2026-12-31')
    expect(nextOn({ date: '2026-12-01' }, d)).toBeNull()
  })
  it('a delivered note, the partner’s fresh status, the trip with its savings', () => {
    expect(data.thought).toEqual({ text: 'Люблю', from: 'Юля' })
    expect(empty.thought).toEqual({ text: 'Фраза', from: null })
    expect(data.status).toEqual({ who: 'Юля', emoji: '🚗', text: 'За рулём' })
    expect(gather(rows, { ...opts, now: now + 9 * 3600000 }).status).toBeNull()
    expect(data.trip).toMatchObject({ days: 20, saved: 1500, target: 6000, goal: true })
  })
})

describe('my widgets', () => {
  it('nothing saved = today’s things; broken settings are mended', () => {
    expect(cleanWidgets(undefined, 'ru')[0]).toMatchObject({ name: 'Сегодня' })
    const [w] = cleanWidgets([{ id: 'x', name: 'Утро', bg: ['red', '#fff'], blocks: [{ id: 'trip', on: true }, { id: 'trip', on: true }, { id: 'gone', on: true }] }], 'ru')
    expect(w.bg).toBeNull()
    expect(w.blocks.map((b) => b.id).sort()).toEqual([...BLOCKS].sort())
    expect(w.blocks.filter((b) => b.on)).toEqual([{ id: 'trip', on: true }])
  })
  it('is found by its name; the words of the first script still work; else the first', () => {
    const list = [newWidget('1', 'Утро', ['tasks']), newWidget('2', 'Поездка', ['groceries'])]
    expect(pickWidget(list, ' утро ', 'ru').id).toBe('1')
    expect(pickWidget(list, 'поездка', 'ru').id).toBe('2')
    expect(pickWidget(list, 'мысль', 'ru').id).toBe('thought')
    expect(pickWidget([list[0]], 'trip', 'en').id).toBe('trip')
    expect(pickWidget(list, 'нет такого', 'ru').id).toBe('1')
    expect(pickWidget(list, '', 'ru').id).toBe('1')
  })
})

describe('layout', () => {
  const room = { small: 120, medium: 120, large: 292 }
  const full: WidgetData = { ...data, tasks: Array.from({ length: 20 }, (_, i) => ({ title: 'Дело ' + i, time: null, overdue: false })), events: Array.from({ length: 14 }, (_, i) => ({ title: 'Событие ' + i, date: d, time: '10:00' })),
    groceries: Array.from({ length: 30 }, (_, i) => 'Продукт ' + i), thought: { text: 'я'.repeat(160), from: 'Юля' } }
  it('never taller than the smallest iPhone allows, whatever is on', () => {
    for (let mask = 0; mask < 1 << BLOCKS.length; mask++) for (const size of ['small', 'medium', 'large'] as const) for (const x of [data, full, empty]) {
      const on = BLOCKS.filter((_, i) => mask & (1 << i))
      const m = compose(newWidget('w', 'Имя', on), x, size, 'ru')
      expect(height(m.items), `${size} ${on}`).toBeLessThanOrEqual(room[size])
      expect(texts(m.items).filter(Boolean).length, `${size} ${on}`).toBeGreaterThan(0)
    }
  })
  it('the order is mine, and the top one gets room first', () => {
    const t = (on: WidgetBlock[], size: WidgetSize = 'medium') => texts(compose({ ...newWidget('w', '', on), title: false }, full, size, 'ru').items)
    expect(t(['events', 'tasks'])[0]).toBe('Событие 0')
    expect(t(['tasks', 'events'])[0]).toBe('Дело 0')
    expect(t(['status', 'tasks'], 'inline')).toEqual(['🚗 Юля: За рулём'])
    expect(t(['trip'], 'circle')).toEqual(['✈️', '20'])
  })
  it('says how many more there are, and counts days in every language', () => {
    expect(compose(newWidget('w', 'Имя', ['tasks']), full, 'small', 'ru').items.filter((x) => x.k === 'line').at(-1)).toMatchObject({ detail: '+15' })
    const days = (n: number, l: Lang) => texts(compose(newWidget('w', '', ['trip']), { ...data, trip: { ...data.trip!, days: n } }, 'medium', l).items).slice(1, 3).join(' ')
    expect([1, 3, 11, 21].map((n) => days(n, 'ru'))).toEqual(['1 день до отъезда', '3 дня до отъезда', '11 дней до отъезда', '21 день до отъезда'])
    expect([days(1, 'pl'), days(5, 'en'), days(5, 'es'), days(5, 'it')]).toEqual(['1 dzień do wyjazdu', '5 days to go', '5 días para salir', '5 giorni alla partenza'])
  })
  it('the trip’s own savings are not shown twice', () => {
    const t = texts(compose(newWidget('w', '', ['trip', 'goal']), data, 'large', 'ru').items)
    expect(t.filter((x) => x === 'Осло')).toHaveLength(1)
    expect(t).toContain('Диван')
  })
  it('the app draws the same thing', () => {
    expect(previewWidget(getState(), cleanWidgets(undefined, 'ru')[0], 'medium').items.length).toBeGreaterThan(1)
  })
})

/** Just enough of Scriptable to run the script: it records texts, links and colours. */
async function run(reply: { status: number; body: string } | null, family = 'medium', param = '', files: Record<string, string> = {}) {
  const log = { texts: [] as string[], sent: null as any, url: '', set: false, wrong: [] as string[] }
  const stack = (): any => ({
    addText: (t: string) => { if (typeof t !== 'string') log.wrong.push(String(t)); log.texts.push(t); return { centerAlignText() {} } },
    addSpacer() {}, addStack: stack, setPadding() {}, topAlignContent() {}, presentMedium: async () => {},
  })
  const Color = Object.assign(function (this: any, hex: string) { if (!/^#[\da-f]{6}$/i.test(hex)) log.wrong.push(hex) } as any, { dynamic: () => ({}) })
  const env: Record<string, unknown> = {
    config: { widgetFamily: family, runsInWidget: true }, args: { widgetParameter: param || null }, Color,
    FileManager: { local: () => ({ cacheDirectory: () => '/c', joinPath: (a: string, b: string) => a + '/' + b, writeString: (f: string, s: string) => { files[f] = s }, readString: (f: string) => { if (!(f in files)) throw new Error('no file'); return files[f] } }) },
    Request: function (this: any) { this.loadString = async () => { log.sent = JSON.parse(this.body); if (!reply) throw new Error('offline'); this.response = { statusCode: reply.status }; return reply.body } },
    ListWidget: function () { return stack() }, LinearGradient: function () {}, Point: function () {}, Size: function () {},
    Font: new Proxy({}, { get: () => () => ({}) }), Script: { setWidget: () => { log.set = true }, complete() {} },
  }
  const AsyncFunction = (async () => {}).constructor as any
  await new AsyncFunction(...Object.keys(env), widgetScript('fh_key', { offline: 'Нет "связи"', badKey: 'Ключ' }))(...Object.values(env))
  return log
}

describe('the Scriptable script', () => {
  it('draws every size and every block', async () => {
    const sizes = { small: 'small', medium: 'medium', large: 'large', accessoryRectangular: 'lock', accessoryInline: 'inline', accessoryCircular: 'circle' } as const
    for (const [family, size] of Object.entries(sizes)) for (const on of [...BLOCKS.map((b) => [b]), [...BLOCKS]]) {
      const m = compose(newWidget('w', 'Имя', on), data, size, 'ru')
      const log = await run({ status: 200, body: JSON.stringify(m) }, family, 'Утро')
      expect(log.sent).toEqual({ key: 'fh_key', name: 'Утро', size })
      expect(log.set).toBe(true)
      expect(log.wrong).toEqual([])
      for (const t of texts(m.items)) expect(log.texts).toContain(t)
    }
  })
  it('without a connection shows the last thing it had; a dead key is said plainly', async () => {
    const files = {}
    await run({ status: 200, body: JSON.stringify(compose(newWidget('w', 'Имя', ['status']), data, 'medium', 'ru')) }, 'medium', '', files)
    expect((await run(null, 'medium', '', files)).texts).toContain('За рулём')
    expect((await run(null)).texts).toContain('Нет "связи"')
    expect((await run({ status: 401, body: 'invalid key' }, 'medium', '', files)).texts).toContain('Ключ')
    expect((await run({ status: 500, body: 'oops' }, 'medium', '', files)).texts).toContain('За рулём')
  })
})
