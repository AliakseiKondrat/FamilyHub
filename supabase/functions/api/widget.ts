/**
 * What the Home Screen widget shows. The server lays it out for the Scriptable script, and the app draws its preview
 * from the very same rows, so the two can't drift apart. No imports: this file runs in Deno and in the browser.
 */
type Lang = 'ru' | 'en' | 'pl' | 'es' | 'it'
type Role = 'a' | 'j'

export const BLOCKS = ['tasks', 'events', 'groceries', 'trip', 'goal', 'status', 'thought'] as const
export type WidgetBlock = (typeof BLOCKS)[number]
export interface WidgetCfg {
  id: string
  /** Also what goes into the widget's Parameter on the phone. */
  name: string
  /** Two colours of the background, dark enough for white text; null = white or black, as the phone's own mode. */
  bg: [string, string] | null
  /** The name in the top line. */
  title: boolean
  /** Every block, in my order: the ones at the top get room first. */
  blocks: { id: WidgetBlock; on: boolean }[]
}
export type WidgetSize = 'small' | 'medium' | 'large' | 'lock' | 'inline' | 'circle'
export const MAX_WIDGETS = 8

const HEX = /^#[\da-f]{6}$/i
export const INDIGO: [string, string] = ['#4338ca', '#9333ea']
const OCEAN: [string, string] = ['#0369a1', '#4f46e5']
const ROSE: [string, string] = ['#be185d', '#b45309']

export const newWidget = (id: string, name: string, on: WidgetBlock[], bg: WidgetCfg['bg'] = INDIGO): WidgetCfg =>
  ({ id, name, bg, title: true, blocks: [...on, ...BLOCKS.filter((b) => !on.includes(b))].map((b) => ({ id: b, on: on.includes(b) })) })

/** My saved widgets made whole: unknown parts go, a block added later waits switched off. Nothing saved = one «Today». */
export function cleanWidgets(saved: unknown, lang: Lang): WidgetCfg[] {
  const list = (Array.isArray(saved) ? saved : []).filter((w) => w && typeof w === 'object' && w.id).slice(0, MAX_WIDGETS).map((w): WidgetCfg => {
    const own = (Array.isArray(w.blocks) ? w.blocks : []).filter((b: any, i: number, all: any[]) => BLOCKS.includes(b?.id) && all.findIndex((x) => x?.id === b.id) === i)
    return {
      id: String(w.id), name: String(w.name ?? '').slice(0, 40), title: w.title !== false,
      bg: Array.isArray(w.bg) && w.bg.length === 2 && w.bg.every((c: unknown) => HEX.test(String(c))) ? w.bg as [string, string] : null,
      blocks: [...own.map((b: any) => ({ id: b.id, on: !!b.on })), ...BLOCKS.filter((id) => !own.some((b: any) => b.id === id)).map((id) => ({ id, on: false }))],
    }
  })
  return list.length ? list : [newWidget('today', words(lang).today, ['tasks', 'events', 'groceries'])]
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
/** Which widget a placed copy shows: by name; the words of the first script still work; anything else = the first one. */
export function pickWidget(list: WidgetCfg[], param: string, lang: Lang): WidgetCfg {
  const p = param.trim()
  const own = p && list.find((w) => same(w.name, p))
  if (own) return own
  if (/^(мысль|thought|mysl|myśl)$/i.test(p)) return newWidget('thought', words(lang).thought, ['thought'], ROSE)
  if (/^(поездка|trip|travel|podr[oó]ż)$/i.test(p)) return newWidget('trip', words(lang).trip, ['trip'], OCEAN)
  return list[0]
}

/* ---------- words ---------- */
interface Words {
  today: string; tomorrow: string; now: string; thought: string; note: string; trip: string; together: string
  /** Until departure, by plural form. */
  days: Partial<Record<Intl.LDMLPluralRule, string>>; d: string; leaving: string; there: string; of: string
  none: Record<WidgetBlock | 'all', string>
}
const W: Record<Lang, Words> = {
  ru: {
    today: 'Сегодня', tomorrow: 'завтра', now: 'сейчас', thought: 'Мысль дня', note: 'Записка', trip: 'Поездка', together: 'Вместе',
    days: { one: 'день до отъезда', few: 'дня до отъезда', many: 'дней до отъезда', other: 'дня до отъезда' }, d: 'дн.', leaving: 'Сегодня!', there: 'В пути', of: 'из',
    none: { tasks: 'На сегодня дел нет', events: 'Событий впереди нет', groceries: 'Список покупок пуст', trip: 'Поездок пока нет', goal: 'Копилок пока нет', status: 'Статуса пока нет', thought: '', all: 'Всё спокойно' },
  },
  en: {
    today: 'Today', tomorrow: 'tomorrow', now: 'now', thought: 'Thought of the day', note: 'A note', trip: 'Trip', together: 'Together',
    days: { one: 'day to go', other: 'days to go' }, d: 'days', leaving: 'Today!', there: 'On the way', of: 'of',
    none: { tasks: 'Nothing due today', events: 'No events ahead', groceries: 'Shopping list is empty', trip: 'No trips yet', goal: 'No savings goals yet', status: 'No status yet', thought: '', all: 'All quiet' },
  },
  pl: {
    today: 'Dzisiaj', tomorrow: 'jutro', now: 'teraz', thought: 'Myśl dnia', note: 'Liścik', trip: 'Podróż', together: 'Razem',
    days: { one: 'dzień do wyjazdu', few: 'dni do wyjazdu', many: 'dni do wyjazdu', other: 'dnia do wyjazdu' }, d: 'dni', leaving: 'Dzisiaj!', there: 'W drodze', of: 'z',
    none: { tasks: 'Nic na dziś', events: 'Brak wydarzeń', groceries: 'Lista zakupów jest pusta', trip: 'Brak podróży', goal: 'Brak skarbonek', status: 'Brak statusu', thought: '', all: 'Wszystko spokojnie' },
  },
  es: {
    today: 'Hoy', tomorrow: 'mañana', now: 'ahora', thought: 'Pensamiento del día', note: 'Una nota', trip: 'Viaje', together: 'Juntos',
    days: { one: 'día para salir', other: 'días para salir' }, d: 'días', leaving: '¡Hoy!', there: 'De viaje', of: 'de',
    none: { tasks: 'Nada para hoy', events: 'Sin eventos', groceries: 'La lista está vacía', trip: 'Aún no hay viajes', goal: 'Aún no hay huchas', status: 'Sin estado', thought: '', all: 'Todo tranquilo' },
  },
  it: {
    today: 'Oggi', tomorrow: 'domani', now: 'ora', thought: 'Pensiero del giorno', note: 'Un biglietto', trip: 'Viaggio', together: 'Insieme',
    days: { one: 'giorno alla partenza', other: 'giorni alla partenza' }, d: 'giorni', leaving: 'Oggi!', there: 'In viaggio', of: 'di',
    none: { tasks: 'Niente per oggi', events: 'Nessun evento', groceries: 'La lista è vuota', trip: 'Ancora nessun viaggio', goal: 'Ancora nessun salvadanaio', status: 'Nessuno stato', thought: '', all: 'Tutto tranquillo' },
  },
}
const words = (lang: Lang) => W[lang] ?? W.en

/* ---------- data ---------- */
export interface WidgetData {
  today: string
  tasks: { title: string; time: string | null; overdue: boolean }[]
  /** `now` = it began on an earlier day and still goes on. */
  events: { title: string; date: string; time: string | null; now?: boolean }[]
  groceries: string[]
  thought: { text: string; from: string | null }
  trip: { title: string; destination: string; start: string; days: number; saved: number; target: number | null; goal: boolean; currency: string } | null
  goals: { title: string; emoji: string; saved: number; target: number }[]
  status: { who: string | null; emoji: string; text: string } | null
  currency: string
}
/** The collections `gather` reads. */
export const NEEDS = ['groceries', 'tasks', 'events', 'loveNotes', 'trips', 'goals', 'statuses']

const noon = (iso: string) => Date.parse(iso + 'T12:00:00Z')
const plus = (iso: string, n: number) => new Date(noon(iso) + n * 86400000).toISOString().slice(0, 10)
const between = (a: string, b: string) => Math.round((noon(b) - noon(a)) / 86400000)

/** The day an event is next on, from today on: repeating ones come round again, long ones are on until their last day. */
export function nextOn(e: { date: string; endDate?: string; repeat?: string }, today: string): string | null {
  if (e.date >= today) return e.date
  if (!e.repeat || e.repeat === 'none') return e.endDate && e.endDate >= today ? today : null
  for (let i = 0, d = today; i <= 366; i++, d = plus(d, 1)) {
    if (e.repeat === 'daily' || (e.repeat === 'weekly' && between(e.date, d) % 7 === 0) || (e.repeat === 'monthly' && d.slice(8) === e.date.slice(8)) || (e.repeat === 'yearly' && d.slice(5) === e.date.slice(5))) return d
  }
  return null
}

/** Records this person may see (the caller has already left out private things and surprises) → what a widget can show. */
export function gather(rows: { collection: string; data: any }[], o: {
  me: Role; today: string; now: number; users: Partial<Record<Role, { name?: string }>>; currency: string; statusHours?: number; phrase: string
}): WidgetData {
  const { me, today } = o
  const of = (c: string) => rows.filter((r) => r.collection === c).map((r) => r.data)
  const mine = (who: string) => who === me || who === 'both'
  const nameOf = (u: string) => o.users[u as Role]?.name || null
  const at = (t?: string | null) => t || '99'

  const tasks = of('tasks').filter((x) => !x.done && x.due && x.due <= today && mine(x.assignee))
    .map((x) => ({ title: String(x.title), time: x.time ?? null, overdue: x.due < today })).sort((a, b) => at(a.time).localeCompare(at(b.time)))
  const events = of('events').filter((x) => mine(x.who))
    .flatMap((x) => { const date = nextOn(x, today); return date ? [{ title: String(x.title), date, time: x.time ?? null, ...(date !== x.date && (!x.repeat || x.repeat === 'none') ? { now: true } : {}) }] : [] })
    .sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? ''))).slice(0, 14)

  // A warm line: the partner's latest note to me (last 3 days), else the phrase of the day.
  const nowIso = new Date(o.now).toISOString(), recent = new Date(o.now - 3 * 86400000).toISOString()
  const note = of('loveNotes').filter((x) => x.to === me && x.deliverAt <= nowIso && x.deliverAt >= recent).sort((a, b) => String(b.deliverAt).localeCompare(String(a.deliverAt)))[0]

  // The next trip, and what's saved for it: a savings goal named like the trip, else its booked costs against its budget.
  const goals = of('goals')
  const trip = of('trips').filter((x) => x.end >= today).sort((a, b) => String(a.start).localeCompare(String(b.start)))[0]
  let next: WidgetData['trip'] = null, tripGoal: any
  if (trip) {
    const names = [trip.title, trip.destination].filter(Boolean).map((x: string) => x.toLowerCase())
    tripGoal = goals.find((g) => { const t = String(g.title).toLowerCase(); return names.some((n) => t.includes(n) || n.includes(t)) })
    const booked = (trip.costs ?? []).filter((c: any) => c.booked).reduce((a: number, c: any) => a + (Number(c.amount) || 0), 0)
    next = { title: trip.title, destination: trip.destination ?? '', start: trip.start, days: between(today, trip.start), saved: tripGoal ? tripGoal.saved : booked, target: tripGoal ? tripGoal.target : trip.budget ?? null, goal: !!tripGoal, currency: o.currency }
  }

  const fresh = new Date(o.now - (o.statusHours ?? 8) * 3600000).toISOString()
  const status = of('statuses').filter((x) => (x.createdBy !== me || x.together) && x.at > fresh).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0]
  return {
    today, tasks, events, groceries: of('groceries').filter((x) => !x.done).map((x) => String(x.title)),
    thought: note ? { text: String(note.text).slice(0, 160), from: nameOf(note.createdBy) } : { text: o.phrase, from: null },
    trip: next,
    goals: goals.filter((g) => g.target > 0 && g.saved < g.target).map((g) => ({ title: String(g.title), emoji: g.emoji || '🎯', saved: Number(g.saved) || 0, target: g.target })),
    status: status ? { who: status.together ? null : nameOf(status.createdBy), emoji: status.emoji || '💬', text: String(status.text) } : null,
    currency: o.currency,
  }
}

/* ---------- layout ---------- */
/** `line`: an icon, text (up to `lines` rows of it) and a short detail at the right. `gap` takes the room that is left. */
export type WidgetItem =
  | { k: 'title'; text: string }
  | { k: 'line'; icon: string; text: string; lines: number; detail?: string; open?: string }
  | { k: 'text'; text: string; size: number; lines: number; bold?: boolean }
  | { k: 'big'; text: string }
  | { k: 'bar'; value: number }
  | { k: 'gap' }
export interface WidgetModel { v: 1; bg: [string, string] | null; open: string; items: WidgetItem[] }

/** Points: the padding, one row, the title row, the big number, the bar with the air over it. */
export const PAD = 14, ROW = 19, TITLE = 22, BIG = 46, BAR = 12
/** Room inside the padding on the smallest iPhone, so nothing is ever cut off. */
const ROOM: Record<'small' | 'medium' | 'large', number> = { small: 120, medium: 120, large: 292 }
const OPEN: Record<WidgetBlock, string> = { tasks: 'tasks', events: 'calendar', groceries: 'groceries', trip: 'travel', goal: 'budget', status: 'today', thought: 'us' }

export function compose(cfg: WidgetCfg, d: WidgetData, size: WidgetSize, lang: Lang): WidgetModel {
  const w = words(lang)
  const on = cfg.blocks.filter((b) => b.on).map((b) => b.id)
  /** Alone in the widget: its list may fill all of it. */
  const solo = on.length === 1
  const small = size === 'small' || size === 'lock'
  const money = (n: number) => new Intl.NumberFormat(lang, { style: 'currency', currency: d.currency, maximumFractionDigits: 0 }).format(n)
  const pct = (g: { saved: number; target: number }) => Math.max(0, Math.min(1, g.saved / g.target))
  const percent = (g: { saved: number; target: number }) => Math.floor(pct(g) * 100) + '%'
  /** How many rows a text takes, roughly: 13-point letters are about 7 points wide. */
  const rowsOf = (s: string) => Math.ceil(s.length / (small ? 15 : 40))
  const when = (e: WidgetData['events'][number]) => {
    if (e.now) return w.now
    const n = between(d.today, e.date)
    if (n === 0) return e.time ?? w.today.toLowerCase()
    const day = n === 1 ? w.tomorrow : new Intl.DateTimeFormat(lang, { timeZone: 'UTC', ...(n < 7 ? { weekday: 'short' } : { day: 'numeric', month: 'numeric' }) }).format(noon(e.date))
    return small || !e.time || n >= 7 ? day : `${day} ${e.time}`
  }
  const tripWhen = (t: NonNullable<WidgetData['trip']>) => (t.days > 0 ? `${t.days} ${w.d}` : t.days === 0 ? w.leaving : w.there)
  // The trip's own savings are shown with the trip, so its goal isn't repeated.
  const goals = d.goals.filter((g) => !(on.includes('trip') && d.trip?.goal && d.trip.saved === g.saved && d.trip.target === g.target))
  const statusText = d.status ? `${d.status.who ?? w.together}: ${d.status.text}` : ''
  const more = (shown: number, all: number) => (all > shown ? `+${all - shown}` : undefined)

  /** How a block looks among others: the least and the most rows it can use, and those rows. Nothing to say = no rows. */
  const part = (id: WidgetBlock): { min: number; max: number; rows: (n: number) => WidgetItem[] } => {
    const line = (icon: string, text: string, detail?: string, lines = 1): WidgetItem => ({ k: 'line', icon, text, lines, ...(detail ? { detail } : {}), open: OPEN[id] })
    switch (id) {
      case 'tasks': return d.tasks.length
        ? { min: 1, max: Math.min(solo ? 14 : 8, d.tasks.length), rows: (n) => d.tasks.slice(0, n).map((x, i) => line(x.overdue ? '❗️' : '○', (x.time ? x.time + ' ' : '') + x.title, i === n - 1 ? more(n, d.tasks.length) : undefined)) }
        : { min: 1, max: 1, rows: () => [line('✓', w.none.tasks)] }
      case 'events': return { min: 1, max: Math.min(solo ? 14 : 5, d.events.length), rows: (n) => d.events.slice(0, n).map((e) => line('📅', e.title, when(e))) }
      case 'groceries': {
        const all = d.groceries
        // A row or two: names one after another. More room: a list.
        return { min: 1, max: all.length ? Math.min(solo ? 14 : size === 'large' ? 6 : 2, all.length) : 0, rows: (n) => (n < 3 && !solo
          ? [line('🛒', all.slice(0, 12).join(', '), all.length > 1 ? String(all.length) : undefined, Math.min(n, rowsOf(all.slice(0, 12).join(', '))))]
          : all.slice(0, n).map((x, i) => line(i ? '' : '🛒', x, i === n - 1 ? more(n, all.length) : undefined))) }
      }
      case 'trip': {
        const t = d.trip
        if (!t) return { min: 1, max: 0, rows: () => [] }
        const saved = !!(t.saved || t.target)
        return { min: 1, max: saved ? 2 : 1, rows: (n) => [line('✈️', t.title, tripWhen(t)), ...(n > 1 ? [line('💰', money(t.saved || 0) + (t.target ? ` ${w.of} ${money(t.target)}` : ''))] : [])] }
      }
      case 'goal': return { min: 1, max: Math.min(3, goals.length), rows: (n) => goals.slice(0, n).map((g) => line(g.emoji, g.title, percent(g))) }
      case 'status': return { min: 1, max: d.status ? 1 : 0, rows: () => [line(d.status!.emoji, statusText)] }
      case 'thought': { const need = Math.min(small ? 5 : 4, rowsOf(d.thought.text)); return { min: Math.min(2, need), max: need, rows: (n) => [line(d.thought.from ? '💌' : '💗', d.thought.text, undefined, n)] } }
    }
  }
  /** Rows given out: first the least each block needs, from the top; then one more to each in turn while there is room. */
  const share = (total: number) => {
    const parts = on.map(part).filter((p) => p.max > 0).map((p) => ({ ...p, n: 0 }))
    let left = total
    for (const p of parts) if (p.min <= left) { p.n = p.min; left -= p.min }
    for (let given = true; given && left > 0;) {
      given = false
      for (const p of parts) if (left > 0 && p.n && p.n < p.max) { p.n++; left--; given = true }
    }
    return parts.flatMap((p) => (p.n ? p.rows(p.n) : []))
  }
  const model = (items: WidgetItem[], open = solo ? OPEN[on[0]] : 'today'): WidgetModel => ({ v: 1, bg: cfg.bg, open, items })
  const nothing = (id: WidgetBlock | 'all'): WidgetItem[] => [{ k: 'gap' }, { k: 'text', text: '✓ ' + w.none[id], size: 15, lines: 2, bold: true }, { k: 'gap' }]

  if (size === 'circle') {
    // Room for a sign and a number only: the first block that has something to say.
    for (const id of on) {
      const x = id === 'tasks' ? ['✓', String(d.tasks.length)] : id === 'groceries' ? ['🛒', String(d.groceries.length)] : id === 'events' && d.events.length ? ['📅', when(d.events[0]).split(' ')[0]]
        : id === 'trip' && d.trip ? ['✈️', d.trip.days > 0 ? String(d.trip.days) : '!'] : id === 'goal' && goals.length ? [goals[0].emoji, percent(goals[0])] : id === 'status' && d.status ? [d.status.emoji, ''] : null
      if (x) return model([{ k: 'gap' }, { k: 'text', text: x[0], size: 15, lines: 1 }, ...(x[1] ? [{ k: 'text', text: x[1], size: 15, lines: 1, bold: true } as WidgetItem] : []), { k: 'gap' }])
    }
    return model([{ k: 'gap' }, { k: 'text', text: '💗', size: 20, lines: 1 }, { k: 'gap' }])
  }
  if (size === 'inline') {
    const first = share(1)[0]
    return model([{ k: 'text', text: first?.k === 'line' ? [first.icon, first.text, first.detail].filter(Boolean).join(' ') : '✓ ' + w.none.all, size: 13, lines: 1 }])
  }
  if (size === 'lock') { const items = share(3); return model(items.length ? items : [{ k: 'text', text: '✓ ' + w.none.all, size: 13, lines: 1 }]) }

  const head: WidgetItem[] = cfg.title && cfg.name.trim() ? [{ k: 'title', text: cfg.name.trim() }] : []
  // One block alone gets the whole widget: a big number, or the words in large letters.
  if (solo) {
    const id = on[0]
    if (id === 'trip') {
      const t = d.trip
      if (!t) return model([...head, ...nothing('trip')])
      const form = w.days[new Intl.PluralRules(lang).select(Math.max(0, t.days))] ?? w.days.other!
      return model([{ k: 'line', icon: '✈️', text: t.title, lines: 1 }, { k: 'gap' }, { k: 'big', text: t.days > 0 ? String(t.days) : tripWhen(t) }, ...(t.days > 0 ? [{ k: 'text', text: form, size: 13, lines: 1 } as WidgetItem] : []),
        ...(t.saved || t.target ? [{ k: 'gap' }, { k: 'text', text: `💰 ${money(t.saved || 0)}` + (t.target && !small ? ` ${w.of} ${money(t.target)}` : ''), size: 13, lines: 1 }] as WidgetItem[] : []),
        ...(t.target ? [{ k: 'bar', value: pct({ saved: t.saved || 0, target: t.target }) } as WidgetItem] : [])])
    }
    if (id === 'goal') {
      if (!goals.length) return model([...head, ...nothing('goal')])
      if (size !== 'large' || goals.length === 1) {
        const g = goals[0]
        return model([{ k: 'line', icon: g.emoji, text: g.title, lines: 1 }, { k: 'gap' }, { k: 'big', text: percent(g) }, { k: 'gap' },
          { k: 'text', text: small ? money(g.saved) : `${money(g.saved)} ${w.of} ${money(g.target)}`, size: 13, lines: 1 }, { k: 'bar', value: pct(g) }])
      }
      return model([...head, ...goals.slice(0, 5).flatMap((g): WidgetItem[] => [{ k: 'line', icon: g.emoji, text: g.title, lines: 1, detail: percent(g) }, { k: 'bar', value: pct(g) }, { k: 'gap' }])])
    }
    if (id === 'status') {
      if (!d.status) return model([...head, ...nothing('status')])
      return model([{ k: 'title', text: d.status.who ?? w.together }, { k: 'gap' }, { k: 'big', text: d.status.emoji }, { k: 'text', text: d.status.text, size: 15, lines: 2, bold: true }, { k: 'gap' }])
    }
    if (id === 'thought') {
      const t = d.thought
      return model([{ k: 'title', text: t.from ? `💌 ${w.note}` : `💗 ${w.thought}` }, { k: 'gap' }, { k: 'text', text: t.text, size: size === 'large' ? 24 : small ? 14 : 17, lines: size === 'large' ? 7 : small ? 4 : 3, bold: true },
        ...(t.from ? [{ k: 'text', text: '— ' + t.from, size: 13, lines: 1 } as WidgetItem] : []), { k: 'gap' }])
    }
  }
  const items = share(Math.floor((ROOM[size] - (head.length ? TITLE : 0)) / ROW))
  if (!items.length) return model([...head, ...nothing(solo ? on[0] : 'all')])
  return model([...head, ...items, { k: 'gap' }])
}
