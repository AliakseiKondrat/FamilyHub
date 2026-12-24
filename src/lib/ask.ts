import type { ModuleId, State } from '../types'
import { addDays, diffDays, fromISO, occursOn, today } from './date'
import { visible } from '../store'

/*
 * «Ask»: a plain question about our own records, answered on the device in one line. No server and no guessing —
 * it understands when / how much / what / who, finds the record or the sum, and says so if it cannot.
 */

export type Said =
  | { kind: 'when'; emoji: string; title: string; date: string; time?: string; to: ModuleId; trip?: string }
  | { kind: 'past'; emoji: string; title: string; date: string; to: ModuleId; trip?: string }
  | { kind: 'spent'; sum: number; cats: string[]; to: ModuleId }
  | { kind: 'together'; days: number; to: ModuleId }
  | { kind: 'owe'; sum: number; to: ModuleId }
  | { kind: 'day'; date: string; items: { emoji: string; title: string; time?: string }[]; to: ModuleId }
  | { kind: 'list'; what: 'buy' | 'tasks' | 'watch' | 'cook' | 'gift'; items: string[]; more: number; to: ModuleId }
  | { kind: 'found'; items: { emoji: string; title: string; to: ModuleId; trip?: string }[] }
  | { kind: 'none' }

const norm = (x: string) => x.toLowerCase().replace(/ё/g, 'е')
const has = (q: string, re: RegExp) => re.test(q)
const Q = {
  when: /(^|\s)(когда|во сколько|через сколько|how soon|when|what time|kiedy|o której|za ile|cu[aá]ndo|a qu[eé] hora|quando|a che ora)/,
  much: /(^|\s)(сколько|how much|how many|ile|cu[aá]nt[oa]s?|quant[oaie])(\s|$)/,
  money: /(трат|потрач|потрат|расход|денег|деньг|spen[dt]|money|cost|wydal|wydat|pieni|kosztuj|gast|dinero|spes|speso|soldi)/,
  together: /(вместе|together|razem|juntos|insieme)/,
  owe: /(долж[ен]|долг(а|и|ов)?(\s|$)|\bowe|debt|wini|dług|deb[eo]|deud|deve|debito)/,
  buy: /(куп|buy|shopping|kupi|zakup|compr|spesa)/,
  watch: /(посмотр|смотреть|фильм|кино|watch|movie|film|obejrz|ogląd|\bver\b|pel[ií]cula|guardare)/,
  cook: /(приготов|готовить|ужин|поесть|cook|dinner|ugotow|gotowa|obiad|kolacj|cocinar|cena|cucinare)/,
  gift: /(подар|gift|present|prezent|regal)/,
  tasks: /(задач|дел[ао]?(\s|$)|task|to do|todo|zada[nń]|zrobi|tarea|pendiente|compit)/,
  today: /(сегодня|today|dzisiaj|dziś|dzis|hoy|oggi)/, tomorrow: /(завтра|tomorrow|jutro|ma[nñ]ana|domani)/, after: /(послезавтра|day after tomorrow|pojutrze|pasado ma[nñ]ana|dopodomani)/,
  weekend: /(выходн|weekend|fin de semana|fine settimana)/,
}
const DAYS: RegExp[] = [/(воскресень|sunday|niedziel|domingo|domenica)/, /(понедельник|monday|poniedzia|lunes|luned)/, /(вторник|tuesday|wtorek|martes|marted)/, /(сред[уые](\s|$)|wednesday|środ|srod|mi[eé]rcoles|mercoled)/, /(четверг|thursday|czwart|jueves|gioved)/, /(пятниц|friday|piątek|piatek|viernes|venerd)/, /(суббот|saturday|sobot|s[aá]bado|sabato)/]
const STOP = new Set(('когда во сколько через у нас наш наша следующий следующая следующее ближайший ближайшая день дня был была было будет в на за из к до от и а мы я ты он она что кто где это есть нам мне по про последний последняя раз месяц месяце этот этом ' +
  'when what is are the our my next at to for on of in do we have did last time was how much many soon until this month ' +
  'kiedy jest nasz nasza następny następna do na w za ile mamy był była ostatni ostatnio miesiąc miesiącu tym ' +
  'cuándo cuando es el la los las nuestro nuestra próximo próxima de en a para cuánto cuanto mes este hasta ' +
  'quando è il lo la i le nostro nostra prossimo prossima di in a per quanto mese questo fino').split(/\s+/))
/** Ways to say what a budget category is about. */
const CATS: Record<string, RegExp> = {
  groceries: /(еду|еда|продукт|food|grocer|jedzen|spożyw|comida|aliment|cibo|spesa)/, eating: /(еду|еда|кафе|ресторан|food|cafe|restaurant|jedzen|restaurac|comida|cibo|ristorant)/,
  transport: /(транспорт|такси|бензин|машин|transport|taxi|fuel|car\b|paliw|coche|gasolin|auto|benzin)/, home: /(жиль|квартир|счет|коммунал|rent|bills|home|house|mieszkan|rachun|casa|alquiler|affitto|bollett)/,
  pet: /(собак|кот|кошк|питом|ветерин|pet|dog|cat|vet|pies|psa|kota|mascot|perro|gat|cane|animal)/, fun: /(развлеч|кино|fun|entertain|rozryw|ocio|svago|divert)/, travel: /(путешеств|поездк|отпуск|travel|trip|podróż|wakac|viaj|viagg)/,
  gifts: /(подар|gift|prezent|regal)/, health: /(здоров|врач|аптек|лекарств|health|doctor|pharm|zdrow|lekarz|aptek|salud|farmac|salute)/, clothes: /(одежд|обув|cloth|shoe|ubra|buty|ropa|zapat|vestit|scarp)/, subscriptions: /(подпис|subscri|subskryp|suscrip|abbonam)/,
}

const words = (q: string) => (norm(q).match(/[\p{L}\d]+/gu) ?? []).filter((w) => !STOP.has(w) && w.length > 1)
const stem = (w: string) => w.slice(0, w.length <= 4 ? w.length : Math.max(4, w.length - 2))
/** How well a text answers the words of the question: the number of them found at the start of a word. */
const score = (text: string, ws: string[]) => { const t = ` ${norm(text).replace(/[^\p{L}\d]+/gu, ' ')} `; return ws.filter((w) => t.includes(' ' + stem(w))).length }

interface Dated { emoji: string; title: string; more?: string; date: string; time?: string; to: ModuleId; trip?: string }
/** Everything of ours that has a date, each repeating thing with its next time. */
function dated(s: State, d: string): Dated[] {
  const out: Dated[] = []
  for (const e of visible(s.events, s.me)) {
    let date = e.date
    if (e.repeat !== 'none' && e.date < d) for (let i = 0, x = d; i < 370; i++, x = addDays(x, 1)) if (occursOn(e.date, e.repeat, x, e.endDate)) { date = x; break }
    out.push({ emoji: e.emoji || '📅', title: e.title, more: e.notes, date, time: e.time, to: 'calendar' })
  }
  for (const k of visible(s.tasks, s.me)) if (k.due && !k.done) out.push({ emoji: k.emoji || '✅', title: k.title, more: k.notes, date: k.due, time: k.time, to: 'tasks' })
  const kinds: Record<string, string> = { vet: 'ветеринар врач vet weterynarz veterinario veterinaria', vaccine: 'прививка вакцина vaccine szczepienie vacuna vaccino', parasite: 'клещ глист паразит таблетка ticks parasite kleszcze parásitos parassiti', groom: 'грумер стрижка когти groomer groomer peluquería toelettatura', other: '' }
  for (const r of visible(s.petRecords, s.me)) out.push({ emoji: '🐾', title: r.title, more: `${kinds[r.kind]} ${s.pet.name} ${r.notes ?? ''}`, date: r.nextDue ?? r.date, to: 'pet' })
  for (const x of visible(s.trips, s.me)) out.push({ emoji: x.emoji || '✈️', title: x.title, more: `${x.destination} отпуск поездка путешествие вылет trip holiday vacation travel urlop wakacje podróż wyjazd viaje vacaciones viaggio vacanza`, date: x.start, to: 'travel', trip: x.id })
  return out
}

export function ask(s: State, question: string, now = today()): Said {
  const q = norm(question).replace(/[?!¿¡.,«»"]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!q) return { kind: 'none' }
  const ws = words(q)
  const wantsWhen = has(q, Q.when), much = has(q, Q.much)

  if (has(q, Q.owe)) return { kind: 'owe', sum: owed(s), to: 'budget' }
  if (much && has(q, Q.together) && s.since) return { kind: 'together', days: diffDays(now, s.since) + 1, to: 'couple' }
  // «Сколько до отпуска» is about time, «сколько на отпуск» about money.
  const until = /(^|\s)(до|until|till|do|hasta|fino a[l]?|al|alla)\s/.test(q)
  if ((much && !until && (has(q, Q.money) || Object.values(CATS).some((r) => r.test(q)))) || (!wantsWhen && has(q, Q.money))) {
    const cats = s.budgetCats.filter((c) => (CATS[c.id]?.test(q)) || (!!c.title && ws.some((w) => norm(c.title!).includes(stem(w))))).map((c) => c.id)
    const sum = visible(s.expenses, s.me).filter((e) => !e.income && !e.settlement && e.date.startsWith(now.slice(0, 7)) && (e.shared || e.paidBy === s.me) && (!cats.length || cats.includes(e.category))).reduce((a, e) => a + e.amount, 0)
    return { kind: 'spent', sum, cats, to: 'budget' }
  }
  if (wantsWhen || (much && until)) {
    const all = dated(s, now).map((x) => ({ x, n: score(`${x.title} ${x.more ?? ''}`, ws), own: score(x.title, ws) / Math.max(1, words(x.title).length) })).filter((r) => r.n > 0)
      .sort((a, b) => b.n - a.n || Number(b.x.date >= now) - Number(a.x.date >= now) || b.own - a.own || (a.x.date >= now ? a.x.date.localeCompare(b.x.date) : b.x.date.localeCompare(a.x.date)))
    const hit = all[0]?.x
    if (hit) return { kind: hit.date >= now ? 'when' : 'past', emoji: hit.emoji, title: hit.title, date: hit.date, time: hit.time, to: hit.to, trip: hit.trip } as Said
  }
  // A shopping or cooking question may also name the day, and it is still about shopping.
  const list = (what: 'buy' | 'tasks' | 'watch' | 'cook' | 'gift', items: string[], to: ModuleId): Said => ({ kind: 'list', what, items: items.slice(0, 5), more: Math.max(0, items.length - 5), to })
  if (has(q, Q.buy) && !has(q, Q.gift)) return list('buy', visible(s.groceries, s.me).filter((g) => !g.done).map((g) => g.title), 'groceries')
  if (has(q, Q.gift)) return list('gift', visible(s.wishes, s.me).filter((w) => !w.got && w.owner !== s.me).map((w) => w.title), 'wishlist')
  if (has(q, Q.cook)) {
    const meals = visible(s.meals, s.me).filter((m) => m.date === (has(q, Q.tomorrow) ? addDays(now, 1) : now)).map((m) => m.title)
    return list('cook', meals.length ? meals : visible(s.recipes, s.me).filter((r) => !r.someday).map((r) => r.title), 'recipes')
  }
  if (has(q, Q.watch)) return list('watch', visible(s.watch, s.me).filter((w) => w.status !== 'done').sort((a, b) => Number(b.status === 'watching') - Number(a.status === 'watching')).map((w) => w.title), 'watch')

  const wd = DAYS.findIndex((r) => r.test(q))
  const day = has(q, Q.after) ? addDays(now, 2) : has(q, Q.tomorrow) ? addDays(now, 1) : has(q, Q.today) ? now
    : has(q, Q.weekend) ? addDays(now, (6 - fromISO(now).getDay() + 7) % 7) : wd >= 0 ? addDays(now, (wd - fromISO(now).getDay() + 7) % 7) : undefined
  if (day) {
    const days = has(q, Q.weekend) ? [day, addDays(day, 1)] : [day]
    const items = days.flatMap((x) => [
      ...visible(s.events, s.me).filter((e) => occursOn(e.date, e.repeat, x, e.endDate)).map((e) => ({ emoji: e.emoji || '📅', title: e.title, time: e.time })),
      ...visible(s.tasks, s.me).filter((k) => !k.done && k.due === x).map((k) => ({ emoji: k.emoji || '✅', title: k.title, time: k.time })),
      ...visible(s.trips, s.me).filter((r) => r.start <= x && r.end >= x).map((r) => ({ emoji: r.emoji || '✈️', title: r.title, time: undefined })),
    ].sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99')))
    return { kind: 'day', date: day, items, to: 'calendar' }
  }
  if (has(q, Q.tasks)) return list('tasks', visible(s.tasks, s.me).filter((k) => !k.done).sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || (a.due ?? '9').localeCompare(b.due ?? '9')).map((k) => k.title), 'tasks')

  // No question word we know: the closest records by name.
  const pool = [
    ...dated(s, now), ...visible(s.recipes, s.me).map((x) => ({ emoji: '🍳', title: x.title, more: '', to: 'recipes' as ModuleId, trip: undefined })),
    ...visible(s.wishes, s.me).map((x) => ({ emoji: '🎁', title: x.title, more: x.notes, to: 'wishlist' as ModuleId, trip: undefined })),
    ...visible(s.watch, s.me).map((x) => ({ emoji: '🎬', title: x.title, more: x.notes, to: 'watch' as ModuleId, trip: undefined })),
    ...visible(s.groceries, s.me).map((x) => ({ emoji: '🛒', title: x.title, more: '', to: 'groceries' as ModuleId, trip: undefined })),
    ...visible(s.notes, s.me).map((x) => ({ emoji: '📝', title: x.title, more: [x.notes, ...(x.items ?? []).map((i) => i.text)].join(' '), to: (x.module === 'dates' ? 'dates' : x.module === 'lists' ? 'lists' : x.module === 'dream' ? 'travel' : 'inbox') as ModuleId, trip: undefined })),
  ].map((x) => ({ x, n: score(`${x.title} ${x.more ?? ''}`, ws) })).filter((r) => r.n > 0).sort((a, b) => b.n - a.n)
  return pool.length ? { kind: 'found', items: pool.slice(0, 4).map(({ x }) => ({ emoji: x.emoji, title: x.title, to: x.to, trip: x.trip })) } : { kind: 'none' }
}

/** Shared costs: positive = the partner owes me. Kept in Budget; passed in to avoid pulling the whole screen here. */
let owed: (s: State) => number = () => 0
export const setBalance = (f: (s: State) => number) => { owed = f }
