import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { G, ModIcon } from '../icons'
import { other, useApp, visible } from '../store'
import { moduleLabel, useT, type TKey } from '../i18n'
import { useNav } from '../nav'
import { moduleOrder } from '../defaults'
import { Empty, Icon, Row, Screen, Section, Segmented, haptic } from '../ui'
import { diffDays, fmtDate, fmtMoney, today } from '../lib/date'
import { useView } from '../lib/views'
import { ask, setBalance, type Said } from '../lib/ask'
import { openRecord, type RecordKind } from '../lib/adding'
import { useVoice, MascotFace } from './Voice'
import { catEmoji, catTitle } from '../lib/cats'
import { balance, currencyOf } from './Budget'
import type { ModuleId, NoteModule, State } from '../types'

setBalance((s) => balance(s, s.me))
/** Where a note lives now: sections that are gone keep their records in «Do later». */
const HOME: Record<NoteModule, ModuleId> = { inbox: 'inbox', home: 'inbox', archive: 'inbox', dates: 'dates', lists: 'lists', dream: 'travel' }

interface Hit { id: string; module: ModuleId; /** Which form opens it, when it is not the section's own one; null = only the section itself. */ kind?: RecordKind | null; title: string; sub?: string; icon?: ReactNode; trip?: string }

/** Every searchable record, flattened: what it's called, where it lives, and a short detail line. */
function index(s: State): Hit[] {
  const me = s.me
  const money = (n: number) => fmtMoney(n, currencyOf(s), s.lang)
  const date = (d?: string) => (d ? fmtDate(d, s.lang) : undefined)
  return [
    ...visible(s.tasks, me).map((x) => ({ id: x.id, module: 'tasks' as const, title: x.title, sub: [date(x.due), x.notes].filter(Boolean).join(' · '), icon: x.done ? '✓' : '○' })),
    ...visible(s.groceries, me).map((x) => ({ id: x.id, module: 'groceries' as const, title: x.title, icon: catEmoji(s, 'grocery', x.category) })),
    ...visible(s.events, me).map((x) => ({ id: x.id, module: 'calendar' as const, title: x.title, sub: [date(x.date), x.time, x.notes].filter(Boolean).join(' · '), icon: '📅' })),
    ...visible(s.expenses, me).filter((x) => !x.settlement).map((x) => ({ id: x.id, module: 'budget' as const, title: x.title, sub: `${money(x.amount)} · ${date(x.date)}`, icon: catEmoji(s, 'budget', x.category) })),
    ...visible(s.goals, me).map((x) => ({ id: x.id, module: 'budget' as const, kind: 'goal' as const, title: x.title, sub: `${money(x.saved)} / ${money(x.target)}`, icon: x.emoji })),
    ...visible(s.recurring, me).map((x) => ({ id: x.id, module: 'budget' as const, kind: 'recurring' as const, title: x.title, sub: money(x.amount), icon: '🔁' })),
    ...visible(s.watch, me).map((x) => ({ id: x.id, module: 'watch' as const, title: x.title, sub: x.notes, icon: x.kind === 'series' ? '📺' : '🎬' })),
    ...visible(s.wishes, me).map((x) => ({ id: x.id, module: 'wishlist' as const, title: x.title, sub: [x.notes, x.site].filter(Boolean).join(' · '), icon: x.kind === 'dream' ? '✨' : '🎁' })),
    ...visible(s.music, me).map((x) => ({ id: x.id, module: 'music' as const, title: x.title, sub: [x.artist, x.note].filter(Boolean).join(' · '), icon: '🎵' })),
    ...visible(s.recipes, me).map((x) => ({ id: x.id, module: 'recipes' as const, title: x.title, sub: [...x.tags, ...x.ingredients].join(', '), icon: '🍳' })),
    ...visible(s.notes, me).map((x) => ({ id: x.id, module: HOME[x.module] ?? 'inbox', kind: x.module === 'dream' ? null : undefined, title: x.title, sub: [x.notes, x.url, ...(x.tags ?? []), ...(x.items ?? []).map((i) => i.text)].filter(Boolean).join(' · '), icon: x.url ? '🔗' : undefined })),
    ...visible(s.trips, me).map((x) => ({ id: x.id, module: 'travel' as const, title: x.title, sub: [x.destination, ...x.plan.map((p) => p.title), ...x.docs.map((d) => d.title)].filter(Boolean).join(' · '), icon: '✈️', trip: x.id })),
    ...visible(s.meals, me).map((x) => ({ id: x.id, module: 'recipes' as const, kind: null, title: x.title, sub: date(x.date), icon: '🍽️' })),
    ...visible(s.petRecords, me).map((x) => ({ id: x.id, module: 'pet' as const, title: x.title, sub: [date(x.date), x.notes].filter(Boolean).join(' · '), icon: '🐾' })),
  ]
}

function Highlight({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q)
  if (!q || i < 0) return <>{text}</>
  return <>{text.slice(0, i)}<mark className="result-hl">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>
}

export default function Search({ from }: { from?: string }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const [q, setQ] = useState('')
  const [view, setView] = useView('search', ['find', 'ask'])
  const [first, setFirst] = useState('')
  const all = useMemo(() => index(s), [s])
  const needle = q.trim().toLowerCase()
  const hits = needle ? all.filter((h) => `${h.title} ${h.sub ?? ''}`.toLowerCase().includes(needle)) : []
  // The section the search was opened from comes first, then the biggest groups.
  const groups = [...new Set(hits.map((h) => h.module))]
    .map((m) => ({ m, items: hits.filter((h) => h.module === m) }))
    .sort((a, b) => Number(b.m === from) - Number(a.m === from) || b.items.length - a.items.length)
  const [all12, setAll12] = useState<string[]>([])
  // Sections and settings themselves can be looked up by name too.
  const places = needle ? moduleOrder(s).filter((m) => (!s.modules[m]?.hidden || s.prefs.tabs.includes(m)) && (m !== 'cycle' || s.me === 'j') && moduleLabel(s, m).title.toLowerCase().includes(needle)) : []
  /** A found record opens right here, over the search; a trip and a section open as a screen with a way back. */
  const show = (h: Hit) => { haptic('select'); if (h.trip) nav.push({ trip: h.trip }); else if (h.kind === null) nav.push({ mod: h.module }); else openRecord(h.kind ?? h.module, h.id) }

  return (
    <Screen title={t('search')} back accent="more" tools="add"
      head={<>
      <Segmented value={view} onChange={setView} options={[{ value: 'find', label: `🔎 ${t('ask.find')}` }, { value: 'ask', label: `💬 ${t('ask.ask')}` }]} />
      {view === 'find' && <div className="quick lg">
        <span style={{ position: 'relative', zIndex: 2 }}><Icon name="search" style={{ width: 18, height: 18 }} /></span>
        <input data-autofocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchAll')} enterKeyHint="search" />
        {q && <button className="plus" onClick={() => setQ('')} aria-label="Clear"><Icon name="close" /></button>}
      </div>}</>}>
      {view === 'ask' && <Chat first={first} />}
      {view === 'find' && !needle && <Empty emoji="🔎" text={t('searchHint')} />}
      {view === 'find' && needle && hits.length === 0 && places.length === 0 && <><Empty emoji="🤷" text={t('noResults')} />
        <div className="wide-btn"><button onClick={() => { haptic('select'); setFirst(q.trim()); setView('ask') }}><G e="💬" /> {t('ask.askThis', { q: q.trim() })}</button></div></>}
      {view === 'find' && places.length > 0 && <Section>{places.map((m) => <Row key={m} icon={<ModIcon id={m} />} title={<Highlight text={moduleLabel(s, m).title} q={needle} />} sub={t('find.section')} chevron onClick={() => nav.push({ mod: m })} />)}</Section>}
      {view === 'find' && groups.map(({ m, items }) => {
        const l = moduleLabel(s, m)
        return (
          <Section key={m} big header={<><ModIcon id={m} /> {l.title} · {items.length}</>} action={<button onClick={() => nav.push({ mod: m })}>{t('open')} ›</button>}>
            {(all12.includes(m) ? items : items.slice(0, 12)).map((h) => (
              <Row key={h.id} icon={h.icon ?? <ModIcon id={m} />} chevron
                title={<span className="two-lines"><Highlight text={h.title} q={needle} /></span>}
                sub={h.sub ? <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}><Highlight text={h.sub} q={needle} /></span> : undefined}
                onClick={() => show(h)} />
            ))}
            {items.length > 12 && !all12.includes(m) && <button className="row tap accent" onClick={() => setAll12([...all12, m])}>{t('find.all', { n: items.length })}</button>}
          </Section>
        )
      })}
    </Screen>
  )
}

/* ---------- «Ask»: a question in plain words, an answer in one line ---------- */
interface Line { q: string; a: Said }
/** The talk stays while the app is open; nothing of it is saved or sent anywhere. */
let talk: Line[] = []

function Chat({ first }: { first: string }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const voice = useVoice()
  const [lines, setLines] = useState(talk)
  const [q, setQ] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const say = (text: string) => {
    const x = text.trim()
    if (!x) return
    talk = [...talk, { q: x, a: ask(s, x) }].slice(-30)
    setLines(talk)
    setQ('')
    haptic('tap')
  }
  const asked = useRef(false)
  useEffect(() => { if (first && !asked.current) { asked.current = true; say(first) } }, [first]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const page = box.current?.closest('.screen'); if (lines.length && page) page.scrollTo({ top: page.scrollHeight, behavior: 'smooth' }) }, [lines.length])
  const hints = (['vet', 'spent', 'today', 'buy', 'dinner', 'trip', 'owe', 'gift'] as const).map((k) => t(`ask.h.${k}` as TKey))
  return (
    <div className="chat" ref={box}>
      <div className="chat-line"><span className="chat-who">{s.game.mascot && voice ? <MascotFace size={30} /> : '💬'}</span><p className="bubble">{t('ask.hello')}</p></div>
      {lines.map((l, i) => (
        <div key={i} className="chat-pair">
          <p className="bubble mine">{l.q}</p>
          <div className="chat-line"><span className="chat-who">{s.game.mascot && voice ? <MascotFace size={30} /> : '💬'}</span><Answer a={l.a} /></div>
        </div>
      ))}
      {lines.length > 0 && <button className="chat-clear" onClick={() => { talk = []; setLines([]) }}>{t('ask.clear')}</button>}
      {lines.length === 0 && <div className="chips-wrap chat-hints">{hints.map((h) => <button key={h} className="chip" onClick={() => say(h)}>{h}</button>)}</div>}
      {/* Always right above the bottom bar (or the keyboard), on a ground of its own, so the talk never shows through. */}
      <div className="chat-dock">
        {lines.length > 0 && <div className="chips">{hints.map((h) => <button key={h} className="chip" onClick={() => say(h)}>{h}</button>)}</div>}
        <form className="quick lg chat-input" onSubmit={(e) => { e.preventDefault(); say(q) }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('ask.ph')} enterKeyHint="send" aria-label={t('ask.ask')} data-autofocus />
          <button className="plus" type="submit" disabled={!q.trim()} aria-label={t('ask.send')}>↑</button>
        </form>
      </div>
    </div>
  )

  function Answer({ a }: { a: Said }) {
    const d = today()
    const day = (x: string) => fmtDate(x, s.lang, { weekday: 'long', day: 'numeric', month: 'long' })
    const near = (x: string) => { const n = diffDays(x, d); return n === 0 ? t('today').toLowerCase() : n === 1 ? t('tomorrow').toLowerCase() : n > 0 ? t('inDays', { n }) : t('ask.ago', { n: -n }) }
    const money = (n: number) => fmtMoney(n, currencyOf(s), s.lang)
    const partner = s.users[other(s.me)].name
    let text: ReactNode = t('ask.a.none'), list: string[] = [], to: ModuleId | undefined, trip: string | undefined
    if (a.kind === 'when' || a.kind === 'past') { text = <>{a.emoji} {a.title}: <b>{day(a.date)}{'time' in a && a.time ? `, ${a.time}` : ''}</b> ({near(a.date)})</>; to = a.to; trip = a.trip }
    else if (a.kind === 'spent') { text = <>{a.cats.length ? a.cats.map((id) => catTitle(s, 'budget', id)).join(' + ') : t('ask.a.all')}: <b>{money(a.sum)}</b> {t('ask.a.month')}</>; to = a.to }
    else if (a.kind === 'together') { text = <b>{t('hub.together', { n: a.days.toLocaleString(s.lang) })}</b>; to = a.to }
    else if (a.kind === 'owe') { text = Math.abs(a.sum) < 0.01 ? t('ask.a.even') : a.sum > 0 ? t('ask.a.toMe', { name: partner, sum: money(a.sum) }) : t('ask.a.fromMe', { name: partner, sum: money(-a.sum) }); to = a.to }
    else if (a.kind === 'day') { text = a.items.length ? <b>{day(a.date)}</b> : t('ask.a.free', { d: day(a.date) }); list = a.items.map((x) => `${x.emoji} ${x.time ? x.time + ' ' : ''}${x.title}`); to = a.to }
    else if (a.kind === 'list') { text = a.items.length ? t(`ask.a.${a.what}` as TKey) : t(`ask.a.no.${a.what}` as TKey); list = a.items; if (a.more) list = [...list, t('andMore', { n: a.more })]; to = a.to }
    else if (a.kind === 'found') {
      return <div className="bubble"><p>{t('ask.a.found')}</p>{a.items.map((x, i) => <button key={i} className="chat-open" onClick={() => (x.trip ? nav.push({ trip: x.trip }) : nav.open(x.to))}><span className="two-lines">{x.emoji} {x.title} ›</span></button>)}</div>
    }
    return (
      <div className="bubble"><p>{text}</p>{list.length > 0 && <ul>{list.map((x, i) => <li key={i}><span className="two-lines">{x}</span></li>)}</ul>}
        {to && <button className="chat-open" onClick={() => (trip ? nav.push({ trip }) : nav.open(to!))}><ModIcon id={to} /> {moduleLabel(s, to).title} ›</button>}</div>
    )
  }
}
