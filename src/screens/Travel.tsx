import { useEffect, useState, type CSSProperties } from 'react'
import { safeUrl } from '../lib/link'
import { base, uid, update, useApp, visible } from '../store'
import { moduleLabel, useT, type TKey } from '../i18n'
import { useAdd, useNav } from '../nav'
import { countryName, countryOf, flagOf } from '../lib/countries'
import {
  Check, DateRow, Empty, GlassButton, Marks, QuickAdd, Row, Screen, Section, Segmented, Sheet, Swipe, TextRow, ToggleRow, VisibilityFields, haptic, Em, EmojiField, undoToast,
} from '../ui'
import { addDays, diffDays, fmtDate, fmtMoney, fromISO, today } from '../lib/date'
import { recordEmoji } from '../lib/emoji'
import type { DocLink, Expense, Note, PlanItem, Trip, TripCost, Who } from '../types'
import { currencyOf } from './Budget'

const COST_CATS: TripCost['category'][] = ['tickets', 'transfer', 'stay', 'food', 'fun', 'other']
const COST_EMOJI: Record<TripCost['category'], string> = { tickets: '🎫', transfer: '🚕', stay: '🏨', food: '🍽️', fun: '🎡', other: '🧾' }
/** Planned, happening now, or already behind us — from the dates. */
export const tripStatus = (x: Trip, d = today()) => (x.start > d ? 'planned' : x.end >= d ? 'now' : 'done')
import { CoverPicker, Thumb, fromPreview, hostOf, isUrl, relink, useAutoCovers } from '../cover'

export default function Travel({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const [edit, setEdit] = useState<Trip | null>(null)
  const d = today()
  const trips = visible(s.trips, s.me)
  const upcoming = trips.filter((x) => x.end >= d).sort((a, b) => a.start.localeCompare(b.start))
  const past = trips.filter((x) => x.end < d).sort((a, b) => b.start.localeCompare(a.start))

  const row = (x: Trip) => (
    <Row key={x.id} icon={x.emoji || "✈️"} iconBg="color-mix(in srgb, var(--indigo) 18%, transparent)" chevron onClick={() => nav.push({ trip: x.id })}
      title={<>{x.title} <Marks x={x} /></>}
      sub={`${x.destination ? x.destination + ' · ' : ''}${fmtDate(x.start, s.lang)} – ${fmtDate(x.end, s.lang)}`}
      detail={x.start > d ? t('inDays', { n: diffDays(x.start, d) }) : t(`tr.status.${tripStatus(x, d)}` as TKey)} />
  )

  const blank = (title = ''): Trip => ({ ...base(s.me), title, destination: '', start: addDays(d, 30), end: addDays(d, 35), plan: [], packing: [], docs: [] })
  useAdd('travel', () => setEdit(blank()))
  const [dream, setDream] = useState<Note | null>(null)
  const [land, setLand] = useState<string | null>(null)
  const dreams = visible(s.notes, s.me).filter((n) => n.module === 'dream')
  // Countries from the trips themselves: been there, going there; the rest is dreams.
  const lands = new Map<string, Trip[]>()
  for (const x of trips) { const c = countryOf(x.destination, x.title); if (c) lands.set(c, [...(lands.get(c) ?? []), x]) }
  const beenThere = [...lands].filter(([, l]) => l.some((x) => x.start <= d)).length
  const unknown = trips.filter((x) => !countryOf(x.destination, x.title))

  return (
    <Screen title={moduleLabel(s, 'travel').title} back={back} accent="travel"
      right={<GlassButton icon="plus" label={t('newTrip')} onClick={() => setEdit(blank())} />}>
      {trips.length === 0 && dreams.length === 0 && <Empty emoji="🧳" text={t('tr.empty')} />}
      {upcoming[0] && <Countdown trip={upcoming[0]} />}
      {upcoming.length > 1 && <Section big header={t('upcomingTrips')}>{upcoming.slice(1).map(row)}</Section>}
      {past.length > 0 && <Section big header={t('pastTrips')}>{past.map(row)}</Section>}
      <div className="section lands">
        <div className="section-header"><span>🗺️ {t('tr.map')}{beenThere ? ` · ${t('tr.beenN', { n: beenThere })}` : ''}</span><button onClick={() => setDream({ ...base(s.me), module: 'dream', title: '' })}>+ {t('tr.dream')}</button></div>
        <div className="land-grid">
          {[...lands].sort((a, b) => b[1][0].start.localeCompare(a[1][0].start)).map(([c, l]) => {
            const been = l.some((x) => x.start <= d)
            return (
              <button key={c} className={'land' + (been ? ' been' : ' going')} onClick={() => (l.length === 1 ? nav.push({ trip: l[0].id }) : setLand(c))}>
                <span>{flagOf(c)}</span><b>{countryName(c, s.lang)}</b><small>{been ? l.length > 1 ? t('tr.times', { n: l.length }) : l[0].start.slice(0, 4) : t('inDays', { n: diffDays(l[0].start, d) })}</small>
              </button>
            )
          })}
          {unknown.map((x) => (
            <button key={x.id} className={'land' + (x.start <= d ? ' been' : ' going')} onClick={() => nav.push({ trip: x.id })}><span>{x.emoji || '📍'}</span><b>{x.destination || x.title}</b><small>{x.start.slice(0, 4)}</small></button>
          ))}
          {dreams.map((n) => {
            const c = countryOf(n.title)
            return <button key={n.id} className="land dream" onClick={() => setDream(n)}><span>{n.emoji || (c ? flagOf(c) : '💭')}</span><b>{n.title}</b><small>{t('tr.dreaming')}</small></button>
          })}
          <button className="land add" onClick={() => setDream({ ...base(s.me), module: 'dream', title: '' })}><span>＋</span><b>{t('tr.dreamAdd')}</b></button>
        </div>
      </div>
      {land && <Sheet title={`${flagOf(land)} ${countryName(land, s.lang)}`} onClose={() => setLand(null)}>
        <Section>{(lands.get(land) ?? []).map((x) => <Row key={x.id} icon={x.emoji || '✈️'} title={x.title} sub={`${fmtDate(x.start, s.lang)} – ${fmtDate(x.end, s.lang)}`} chevron onClick={() => { setLand(null); nav.push({ trip: x.id }) }} />)}</Section>
      </Sheet>}
      {dream && <DreamSheet note={dream} onClose={() => setDream(null)} onPlan={(n) => { setDream(null); setEdit({ ...blank(n.title), destination: n.title, notes: n.notes }) }} />}
      {edit && <TripEditor trip={edit} onClose={() => setEdit(null)} />}
    </Screen>
  )
}

/** The nearest trip, large: how many days are left and what is still to be done before it. */
function Countdown({ trip }: { trip: Trip }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const d = today()
  const now = trip.start <= d
  const left = diffDays(trip.start, d)
  const all = diffDays(trip.end, trip.start) + 1, day = diffDays(d, trip.start) + 1
  // The bar fills over the last two months before the trip, and then over the trip itself.
  const pct = now ? (day / all) * 100 : Math.max(4, Math.min(100, (1 - left / 60) * 100))
  const packed = trip.packing.filter((p) => p.done).length
  const costs = trip.costs ?? []
  const ready = (c: TripCost['category']) => { const l = costs.filter((x) => x.category === c); return l.length ? (l.every((x) => x.booked) ? 'yes' : 'part') : 'no' }
  const tickets = ready('tickets') === 'no' && trip.docs.length ? 'yes' : ready('tickets'), stay = ready('stay')
  const c = countryOf(trip.destination, trip.title)
  const mark = (x: string) => (x === 'yes' ? `✓ ${t('tr.ready')}` : x === 'part' ? t('tr.notAll') : t('tr.notYet'))
  return (
    <div className="section">
      <button className="list countdown" onClick={() => nav.push({ trip: trip.id })}>
        <span className="cd-flag">{trip.emoji || (c ? flagOf(c) : '✈️')}</span>
        <b className="cd-title">{trip.title} <Marks x={trip} /></b>
        <span className="cd-dates">{fmtDate(trip.start, s.lang, { day: 'numeric', month: 'long' })} – {fmtDate(trip.end, s.lang, { day: 'numeric', month: 'long' })}</span>
        <span className="cd-num"><b>{now ? day : left}</b><i>{now ? t('tr.dayOf', { n: all }) : t('tr.daysLeft', { n: left })}</i></span>
        <span className="progress"><i style={{ width: `${pct}%`, '--c': 'var(--a1)' } as CSSProperties} /></span>
        <span className="cd-checks">
          <span>🧳 {t('packing')}<em>{trip.packing.length ? t('tr.ofN', { n: packed, all: trip.packing.length }) : t('tr.notYet')}</em></span>
          <span>🎫 {t('tr.cat.tickets')}<em>{mark(tickets)}</em></span>
          <span>🏨 {t('tr.cat.stay')}<em>{mark(stay)}</em></span>
        </span>
      </button>
    </div>
  )
}

/** A place we only dream about; one tap turns it into a real trip. */
function DreamSheet({ note, onClose, onPlan }: { note: Note; onClose: () => void; onPlan: (n: Note) => void }) {
  const s = useApp()
  const t = useT()
  const [v, setV] = useState(note)
  const isNew = !s.notes.some((n) => n.id === note.id)
  return (
    <Sheet title={isNew ? t('tr.dreamAdd') : v.title} onClose={onClose} doneDisabled={!v.title.trim()}
      onDone={() => update((st) => { const x = { ...v, title: v.title.trim() }; if (isNew) st.notes.unshift(x); else st.notes = st.notes.map((n) => (n.id === x.id ? x : n)) })}>
      <Section>
        <TextRow value={v.title} onChange={(title) => setV({ ...v, title })} placeholder={t('tr.dreamPh')} autoFocus={isNew} />
        <TextRow value={v.notes ?? ''} onChange={(notes) => setV({ ...v, notes })} placeholder={t('notes')} multiline />
      </Section>
      {!isNew && <Section><button className="row tap accent" onClick={() => onPlan(v)}>✈️ {t('tr.plan')}</button></Section>}
      <EmojiField value={v} onChange={setV} />
      <VisibilityFields value={v} onChange={setV} />
      {!isNew && <Section><button className="row tap destructive" onClick={() => { update((st) => { st.notes = st.notes.filter((n) => n.id !== v.id) }); onClose() }}>{t('delete')}</button></Section>}
    </Sheet>
  )
}

function TripEditor({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [v, setV] = useState(trip)
  const isNew = !s.trips.some((x) => x.id === trip.id)
  return (
    <Sheet title={isNew ? t('newTrip') : v.title} onClose={onClose} doneDisabled={!v.title.trim()}
      onDone={() => update((st) => { if (isNew) st.trips.push(v); else st.trips = st.trips.map((x) => (x.id === v.id ? v : x)) })}>
      <Section>
        <TextRow value={v.title} onChange={(title) => setV({ ...v, title })} placeholder={t('title')} autoFocus={isNew} />
        <TextRow value={v.destination} onChange={(destination) => setV({ ...v, destination })} placeholder={`📍 ${t('destination')}`} />
      </Section>
      <Section>
        <DateRow label={t('start')} value={v.start} clearable={false} onChange={(start) => start && setV({ ...v, start, end: v.end < start ? start : v.end })} />
        <DateRow label={t('end')} value={v.end} clearable={false} onChange={(end) => end && setV({ ...v, end })} />
      </Section>
      <Section><TextRow value={v.notes ?? ''} onChange={(notes) => setV({ ...v, notes })} placeholder={t('notes')} multiline /></Section>
      <EmojiField value={v} onChange={setV} />
      <VisibilityFields value={v} onChange={setV} />
      {!isNew && (
        <Section>
          <button className="row tap destructive" onClick={() => { update((st) => { st.trips = st.trips.filter((x) => x.id !== v.id) }); history.back(); onClose() }}>{t('delete')}</button>
        </Section>
      )}
    </Sheet>
  )
}

const nowTime = () => { const x = new Date(); return `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}` }
const planOf = (trip: Trip, day: string) => trip.plan.filter((p) => p.date === day).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))
const change = (id: string) => (fn: (x: Trip) => void) => update((st) => { const x = st.trips.find((k) => k.id === id); if (x) fn(x) })
const mapUrl = (trip: Trip, p: PlanItem) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.address || (trip.destination ? `${p.title}, ${trip.destination}` : p.title))}`

/** An emoji typed at the beginning of a title. */
const LEAD = /^\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*/u

export function TripDetail({ id }: { id: string }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const [tab, setTab] = useState<'plan' | 'packing' | 'money' | 'docs'>('plan')
  const [edit, setEdit] = useState(false)
  const [item, setItem] = useState<PlanItem | null>(null)
  const [, tick] = useState(0)
  // The next step changes by the clock.
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(i) }, [])
  const trip = s.trips.find((x) => x.id === id)
  if (!trip) return <Screen title="—" back accent="travel"><Empty emoji="🧳" text={t('empty')} /></Screen>

  const mut = change(id)
  const packed = trip.packing.filter((p) => p.done).length
  const d = today()
  const status = tripStatus(trip, d)
  // Before the trip its first day is shown, afterwards the last one.
  const day = status === 'planned' ? trip.start : status === 'done' ? trip.end : d
  const items = planOf(trip, day)
  const now = nowTime()
  const live = status === 'now'
  const next = live ? items.find((p) => p.time && p.time >= now) ?? items.find((p) => !p.time) : items[0]
  const rest = items.filter((p) => p !== next && (!live || !p.time || p.time >= now))
  const past = live ? items.filter((p) => p !== next && p.time && p.time < now) : []
  const tomorrow = live && day < trip.end ? planOf(trip, addDays(day, 1))[0] : undefined
  const doc = next?.docId ? trip.docs.find((k) => k.id === next.docId) : undefined
  const long = (x: string) => fmtDate(x, s.lang, { weekday: 'long', day: 'numeric', month: 'long' })
  const dayNo = diffDays(day, trip.start) + 1, total = diffDays(trip.end, trip.start) + 1

  return (
    <Screen title={trip.title} back accent="travel" right={<><GlassButton label={t('edit')} onClick={() => setEdit(true)} />
      {tab === 'plan' && <GlassButton icon="plus" label={t('add')} onClick={() => setItem({ id: uid(), date: day, title: '' })} />}</>}
      subtitle={`${trip.destination ? trip.destination + ' · ' : ''}${fmtDate(trip.start, s.lang, { day: 'numeric', month: 'long' })} – ${fmtDate(trip.end, s.lang, { day: 'numeric', month: 'long' })}`}
      head={<Segmented value={tab} onChange={setTab} options={[
        { value: 'plan', label: `🗓️ ${live ? t('today') : t('plan')}` },
        { value: 'packing', label: `🧳 ${trip.packing.length ? `${packed}/${trip.packing.length}` : t('packing')}` },
        { value: 'money', label: `💶 ${t('tr.money')}` },
        { value: 'docs', label: `🎫 ${t('docs')}` },
      ]} />}>

      {tab === 'plan' && <>
        <div className="tday-head">
          <b>{live ? t('today') : status === 'planned' ? t('tr.firstDay') : t('tr.lastDay')}</b>
          <span className="cap">{long(day)}</span>
          <small>{status === 'planned' ? t('tr.daysTo', { n: diffDays(trip.start, d) }) : t('tr.dayN', { n: dayNo, all: total })}</small>
        </div>
        {next ? (
          <div className="section">
            <div className="list step-card">
              <button className="step-main" onClick={() => setItem(next)} aria-label={`${t('edit')}: ${next.title}`}>
                <span className="step-emoji">{recordEmoji(next) ?? next.title.match(LEAD)?.[0] ?? '📍'}</span>
                <b>{next.title.replace(LEAD, '').trim() || next.title}</b>
                <span>{[next.time, next.address].filter(Boolean).join(' · ') || t('tr.anyTime')}</span>
                {next.notes && <p>{next.notes}</p>}
              </button>
              <div className="step-btns">
                {doc ? <a className="step-btn go" href={safeUrl(doc.url)} target="_blank" rel="noreferrer">🎫 {t('tr.openTicket')}</a>
                  : trip.docs.length > 0 && <button className="step-btn go" onClick={() => setTab('docs')}>🎫 {t('docs')}</button>}
                <a className="step-btn" href={mapUrl(trip, next)} target="_blank" rel="noreferrer">📍 {t('tr.where')}</a>
              </div>
            </div>
          </div>
        ) : (
          <Section>
            <Row icon={live && items.length ? '🌙' : '🌿'} title={live && items.length ? t('tr.dayDone') : t('tr.freeDay')} />
            <button className="row tap accent" onClick={() => setItem({ id: uid(), date: day, title: '' })}>+ {t('tr.addStep')}</button>
          </Section>
        )}
        {rest.length > 0 && <Section big header={t('tr.later')}>{rest.map((p) => <PlanRow key={p.id} trip={trip} item={p} onOpen={setItem} />)}</Section>}
        {tomorrow && <Section big header={t('tomorrow')} action={<button onClick={() => nav.push({ trip: id, day: addDays(day, 1) })}>{t('all')}</button>}><PlanRow trip={trip} item={tomorrow} onOpen={setItem} /></Section>}
        {past.length > 0 && <Section big header={t('tr.was')}>{past.map((p) => <PlanRow key={p.id} trip={trip} item={p} onOpen={setItem} dim />)}</Section>}
        {trip.notes && <Section header={t('notes')}><div className="row thought">{trip.notes}</div></Section>}
        <div className="wide-btn"><button onClick={() => nav.push({ trip: id, day: 'all' })}>🗓️ {t('tr.allDays')} · {total}</button></div>
      </>}

      {tab === 'packing' && <>
        <QuickAdd placeholder={t('add') + '…'} onAdd={(title) => mut((x) => { x.packing.push({ id: uid(), title, done: false }) })} />
        {trip.packing.length === 0 && (
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <button className="glass-btn" onClick={() => mut((x) => { x.packing = t('defaultPacking').split(',').map((title) => ({ id: uid(), title, done: false })) })}>✨ {t('addDefaults')}</button>
          </div>
        )}
        {trip.packing.length > 0 && (
          <Section>
            {trip.packing.map((p) => (
              <Swipe key={p.id} onDelete={() => mut((x) => { x.packing = x.packing.filter((k) => k.id !== p.id) })}>
                <Row left={<Check on={p.done} color="var(--indigo)" onChange={() => mut((x) => { const k = x.packing.find((q) => q.id === p.id)!; k.done = !k.done })} />}
                  title={<><Em x={p} />{p.title}</>} dim={p.done}
                  right={<button className="tr-who" aria-label={t('tr.who')} onClick={(e) => { e.stopPropagation(); haptic(); mut((x) => { const k = x.packing.find((q) => q.id === p.id)!; k.who = nextWho(k.who) }) }}>{p.who ? (p.who === 'both' ? '💞' : s.users[p.who].emoji) : '＋'}</button>} />
              </Swipe>
            ))}
          </Section>
        )}
      </>}

      {tab === 'packing' && trip.packing.length > 0 && <div className="col-hint" style={{ margin: '-6px 30px 16px' }}>{t('tr.whoHint')}</div>}
      {tab === 'money' && <MoneyTab trip={trip} onChange={mut} />}
      {tab === 'docs' && <DocsTab trip={trip} onChange={mut} />}

      {edit && <TripEditor trip={trip} onClose={() => setEdit(false)} />}
      {item && <PlanSheet trip={trip} item={item} onClose={() => setItem(null)} />}
    </Screen>
  )
}

function PlanRow({ trip, item, onOpen, dim }: { trip: Trip; item: PlanItem; onOpen: (p: PlanItem) => void; dim?: boolean }) {
  return (
    <Swipe onDelete={() => change(trip.id)((x) => { x.plan = x.plan.filter((k) => k.id !== item.id) })}>
      <Row left={<div className="time-col">{item.time ?? '·'}</div>} title={<><Em x={item} />{item.title}</>} sub={item.address || undefined} dim={dim}
        right={item.docId && trip.docs.some((k) => k.id === item.docId) ? <span aria-hidden>🎫</span> : undefined} chevron onClick={() => onOpen(item)} />
    </Swipe>
  )
}

/** All the days of a trip on one screen, three in a row; and one of them in detail. */
export function TripDays({ id, day }: { id: string; day: string }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const [cur, setCur] = useState(day)
  const [item, setItem] = useState<PlanItem | null>(null)
  const trip = s.trips.find((x) => x.id === id)
  if (!trip) return <Screen title="—" back accent="travel"><Empty emoji="🧳" text={t('empty')} /></Screen>
  const d = today()
  const days = Array.from({ length: diffDays(trip.end, trip.start) + 1 }, (_, i) => addDays(trip.start, i))
  if (cur === 'all') {
    // Things planned for days the trip no longer has must not disappear with them.
    const lost = trip.plan.filter((p) => p.date < trip.start || p.date > trip.end)
    return (
      <Screen title={t('tr.allDays')} back accent="travel" subtitle={trip.title} right={<GlassButton icon="plus" label={t('add')} onClick={() => setItem({ id: uid(), date: d >= trip.start && d <= trip.end ? d : trip.start, title: '' })} />}>
        <div className="tdays">
          {days.map((x, i) => {
            const items = planOf(trip, x)
            return (
              <button key={x} className={'tday' + (x === d ? ' now' : '') + (x < d ? ' past' : '')} onClick={() => nav.push({ trip: id, day: x })} aria-label={`${fmtDate(x, s.lang, { weekday: 'long', day: 'numeric', month: 'long' })}. ${items.map((p) => p.title).join(', ')}`}>
                <span className="tday-no">{x === d ? t('today') : t('tr.day', { n: i + 1 })}</span>
                <b>{fmtDate(x, s.lang, { day: 'numeric', month: 'short' })}</b>
                <small className="cap">{fmtDate(x, s.lang, { weekday: 'short' })}</small>
                <span className="tday-list">{items.slice(0, 3).map((p) => <i key={p.id}>{recordEmoji(p) ?? '•'} {p.title}</i>)}{items.length > 3 && <i>+{items.length - 3}</i>}{!items.length && <i className="none">{t('vw.focus.free').toLowerCase()}</i>}</span>
              </button>
            )
          })}
        </div>
        {lost.length > 0 && <Section header={t('tr.lost')} footer={t('tr.lostHint')}>{lost.map((p) => <PlanRow key={p.id} trip={trip} item={p} onOpen={setItem} />)}</Section>}
        {item && <PlanSheet trip={trip} item={item} onClose={() => setItem(null)} />}
      </Screen>
    )
  }
  const items = planOf(trip, cur), i = days.indexOf(cur)
  return (
    <Screen title={<span className="cap">{fmtDate(cur, s.lang, { weekday: 'long', day: 'numeric', month: 'long' })}</span>} back accent="travel" subtitle={`${trip.title}${i >= 0 ? ` · ${t('tr.dayN', { n: i + 1, all: days.length })}` : ''}`}
      right={<GlassButton icon="plus" label={t('add')} onClick={() => setItem({ id: uid(), date: cur, title: '' })} />}
      head={<div className="chips day-chips">{days.map((x) => <button key={x} className={'chip' + (x === cur ? ' on' : '')} aria-pressed={x === cur} aria-label={fmtDate(x, s.lang, { weekday: 'long', day: 'numeric', month: 'long' })}
        ref={x === cur ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'center' }) : undefined} onClick={() => { haptic('select'); setCur(x) }}>{fromISO(x).getDate()}</button>)}</div>}>
      {items.length > 0
        ? <Section>{items.map((p) => <PlanRow key={p.id} trip={trip} item={p} onOpen={setItem} />)}</Section>
        : <Empty emoji="🌿" text={t('tr.freeDay')} />}
      <Section>
        <button className="row tap accent" onClick={() => setItem({ id: uid(), date: cur, title: '' })}>+ {t('tr.addStep')}</button>
        {items.length > 0 && <a className="row tap accent" href={routeUrl(trip, items.map((p) => p.address || p.title))} target="_blank" rel="noreferrer">🗺️ {t('tr.route')}</a>}
      </Section>
      {item && <PlanSheet trip={trip} item={item} onClose={() => setItem(null)} />}
    </Screen>
  )
}

function DocsTab({ trip, onChange }: { trip: Trip; onChange: (fn: (x: Trip) => void) => void }) {
  const t = useT()
  const [url, setUrl] = useState('')
  const [edit, setEdit] = useState<DocLink | null>(null)
  useAutoCovers(trip.docs, (id, p) => onChange((x) => { const d = x.docs.find((k) => k.id === id); if (d) Object.assign(d, fromPreview(d, p)) }))
  const save = (d: DocLink) => onChange((x) => { x.docs = x.docs.some((k) => k.id === d.id) ? x.docs.map((k) => (k.id === d.id ? d : k)) : [...x.docs, d] })
  return <>
    {trip.docs.length > 0 && (
      <Section>
        {trip.docs.map((dc) => (
          <Swipe key={dc.id} onDelete={() => onChange((x) => { x.docs = x.docs.filter((k) => k.id !== dc.id) })}>
            <Row left={dc.cover ? <Thumb src={dc.cover} /> : undefined} icon={dc.cover ? undefined : '🎫'}
              title={dc.title} sub={dc.site || hostOf(dc.url)} chevron onClick={() => setEdit(dc)} />
          </Swipe>
        ))}
      </Section>
    )}
    <Section header={t('add')}>
      <TextRow value={url} onChange={setUrl} placeholder={`🔗 ${t('link')}`} />
      <button className="row tap accent" disabled={!url.trim()} style={{ opacity: !url.trim() ? 0.4 : 1 }}
        onClick={() => { setEdit({ id: uid(), title: '', url: url.trim() }); setUrl('') }}>
        + {t('add')}
      </button>
    </Section>
    {edit && <DocSheet doc={edit} onClose={() => setEdit(null)} onSave={save} />}
  </>
}

/** A ticket, booking or map link shown as a picture with a caption; the picture can be swapped for your own. */
function DocSheet({ doc, onClose, onSave }: { doc: DocLink; onClose: () => void; onSave: (d: DocLink) => void }) {
  const t = useT()
  const [v, setV] = useState(doc)
  return (
    <Sheet title={v.title || t('docs')} onClose={onClose} doneDisabled={!v.url.trim()}
      onDone={() => onSave({ ...v, title: v.title.trim() || v.site || hostOf(v.url), url: v.url.trim() })}>
      <CoverPicker id={v.id} url={v.url} cover={v.cover} title={v.title} emoji="🎫" onChange={(p) => setV((x) => ({ ...x, ...p }))} />
      <Section>
        <TextRow value={v.title} onChange={(title) => setV({ ...v, title })} placeholder={t('caption')} autoFocus={!doc.title} />
        <TextRow value={v.url} onChange={(url) => setV({ ...v, url, ...relink(v, url) })} placeholder={`🔗 ${t('link')}`} />
      </Section>
      {isUrl(v.url) && <Section><a className="row tap accent" href={safeUrl(v.url)} target="_blank" rel="noreferrer">🔗 {t('open_link')}</a></Section>}
    </Sheet>
  )
}

/** One step of a day: what, when, where, which ticket. */
function PlanSheet({ trip, item, onClose }: { trip: Trip; item: PlanItem; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [v, setV] = useState(item)
  const isNew = !trip.plan.some((p) => p.id === item.id)
  const doc = trip.docs.find((k) => k.id === v.docId)
  const save = () => change(trip.id)((x) => { const p = { ...v, title: v.title.trim(), address: v.address?.trim() || undefined, notes: v.notes?.trim() || undefined }; x.plan = isNew ? [...x.plan, p] : x.plan.map((k) => (k.id === p.id ? p : k)) })
  return (
    <Sheet title={isNew ? t('tr.addStep') : v.title} onClose={onClose} doneDisabled={!v.title.trim()} onDone={save}>
      <Section>
        <TextRow value={v.title} onChange={(title) => setV({ ...v, title })} placeholder={t('title')} autoFocus={isNew} />
        <TextRow value={v.address ?? ''} onChange={(address) => setV({ ...v, address })} placeholder={`📍 ${t('pl.address')}`} />
        <TextRow value={v.notes ?? ''} onChange={(notes) => setV({ ...v, notes })} placeholder={t('notes')} multiline />
      </Section>
      <Section footer={v.date < trip.start || v.date > trip.end ? t('tr.outside', { a: fmtDate(trip.start, s.lang), b: fmtDate(trip.end, s.lang) }) : undefined}>
        <DateRow label={`📅 ${t('date')}`} value={v.date} clearable={false} onChange={(date) => date && setV({ ...v, date })} />
        <DateRow label={`🕰️ ${t('time')}`} type="time" value={v.time} onChange={(time) => setV({ ...v, time })} />
      </Section>
      {trip.docs.length > 0 && <Section header={t('docs')}>
        {trip.docs.map((k) => <Row key={k.id} icon="🎫" title={k.title} right={<Check on={v.docId === k.id} onChange={() => setV({ ...v, docId: v.docId === k.id ? undefined : k.id })} />} onClick={() => { haptic('select'); setV({ ...v, docId: v.docId === k.id ? undefined : k.id }) }} />)}
      </Section>}
      {!isNew && <Section>
        {doc && <a className="row tap accent" href={safeUrl(doc.url)} target="_blank" rel="noreferrer">🎫 {t('tr.openTicket')}</a>}
        <a className="row tap accent" href={mapUrl(trip, v)} target="_blank" rel="noreferrer">🗺️ {t('pl.onMap')}</a>
      </Section>}
      <EmojiField value={v} onChange={setV} />
      {!isNew && <Section><button className="row tap destructive" onClick={() => {
        change(trip.id)((x) => { x.plan = x.plan.filter((k) => k.id !== v.id) })
        undoToast((st) => { const x = st.trips.find((k) => k.id === trip.id); if (x && !x.plan.some((k) => k.id === item.id)) x.plan.push(item) })
        onClose()
      }}>{t('delete')}</button></Section>}
    </Sheet>
  )
}

const nextWho = (w?: Who): Who | undefined => (w === undefined ? 'a' : w === 'a' ? 'j' : w === 'j' ? 'both' : undefined)

/** Google Maps directions through the day's stops, around the destination. */
function routeUrl(trip: Trip, stops: string[]) {
  const where = (x: string) => encodeURIComponent(trip.destination ? `${x}, ${trip.destination}` : x)
  return `https://www.google.com/maps/dir/${stops.map(where).join('/')}`
}

/** The trip's money: a budget, costs by kind with bookings, and whether we fit. */
function MoneyTab({ trip, onChange }: { trip: Trip; onChange: (fn: (x: Trip) => void) => void }) {
  const s = useApp()
  const t = useT()
  const [cost, setCost] = useState<TripCost | null>(null)
  const cur = currencyOf(s)
  const money = (n: number) => fmtMoney(n, cur, s.lang)
  const costs = trip.costs ?? []
  const spent = costs.reduce((a, c) => a + c.amount, 0)
  const left = (trip.budget ?? 0) - spent
  return <>
    <Section>
      <label className="row"><span className="label" style={{ flex: 1 }}>🎯 {t('tr.budget')}</span>
        <input type="number" inputMode="decimal" min={0} value={trip.budget ?? ''} placeholder="—" style={{ width: 110, textAlign: 'right', border: 0, background: 'none' }}
          onChange={(e) => onChange((x) => { x.budget = e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)) })} /></label>
      <Row icon="💸" title={t('tr.spent')} detail={<b>{money(spent)}</b>} />
      {!!trip.budget && <Row icon={left < 0 ? '⚠️' : '✅'} title={left < 0 ? t('tr.over', { sum: money(-left) }) : t('tr.left')}
        detail={left >= 0 ? <b>{money(left)}</b> : undefined} className={left < 0 ? 'tr-over' : undefined} />}
      {!!trip.budget && <div className="row"><div className="progress" style={{ flex: 1, marginTop: 0 }}><i style={{ width: `${Math.min(100, (spent / trip.budget) * 100)}%`, '--c': left < 0 ? 'var(--red)' : 'var(--green)' } as CSSProperties} /></div></div>}
    </Section>
    <Section header={t('tr.costs')} action={<button onClick={() => setCost({ id: uid(), title: '', category: 'tickets', amount: 0 })}>+ {t('tr.addCost')}</button>}>
      {costs.length === 0 && <Row title={<span style={{ color: 'var(--label2)', fontWeight: 400 }}>{t('tr.noCosts')}</span>} />}
      {COST_CATS.flatMap((c) => costs.filter((x) => x.category === c)).map((c) => (
        <Swipe key={c.id} onDelete={() => onChange((x) => { x.costs = (x.costs ?? []).filter((k) => k.id !== c.id) })}>
          <Row icon={COST_EMOJI[c.category]} title={c.title || t(`tr.cat.${c.category}` as TKey)}
            sub={[c.booked && `✓ ${t('tr.booked')}`, c.expenseId && `💰 ${t('tr.inBudget')}`].filter(Boolean).join(' · ') || undefined}
            detail={<span className="money">{money(c.amount)}</span>} chevron onClick={() => setCost(c)} />
        </Swipe>
      ))}
    </Section>
    {cost && <CostSheet trip={trip} cost={cost} onClose={() => setCost(null)} onSave={(c) => onChange((x) => { x.costs = (x.costs ?? []).some((k) => k.id === c.id) ? (x.costs ?? []).map((k) => (k.id === c.id ? c : k)) : [...(x.costs ?? []), c] })} />}
  </>
}

function CostSheet({ trip, cost, onClose, onSave }: { trip: Trip; cost: TripCost; onClose: () => void; onSave: (c: TripCost) => void }) {
  const s = useApp()
  const t = useT()
  const [v, setV] = useState(cost)
  const [toBudget, setToBudget] = useState(!!cost.expenseId)
  const save = () => {
    let c = { ...v, title: v.title.trim() }
    // Write it to the shared budget once (as a travel expense); the link keeps it from being added twice.
    if (toBudget && !c.expenseId && c.amount > 0) {
      const e: Expense = { ...base(s.me), title: `${trip.title}: ${c.title || t(`tr.cat.${c.category}` as TKey)}`, amount: c.amount, currency: currencyOf(s), category: 'travel', paidBy: s.me, shared: true, date: today() }
      update((st) => { st.expenses = [e, ...st.expenses] })
      c = { ...c, expenseId: e.id }
    }
    onSave(c)
  }
  return (
    <Sheet title={v.title || t('tr.cost')} onClose={onClose} onDone={save} doneDisabled={!(v.amount > 0)}>
      <div className="chips pl-filters" style={{ margin: '0 16px 12px' }}>
        {COST_CATS.map((c) => <button key={c} className={'chip' + (v.category === c ? ' on' : '')} onClick={() => setV((x) => ({ ...x, category: c }))}>{COST_EMOJI[c]} {t(`tr.cat.${c}` as TKey)}</button>)}
      </div>
      <Section>
        <TextRow value={v.title} onChange={(title) => setV((x) => ({ ...x, title }))} placeholder={t(`tr.cat.${v.category}` as TKey)} autoFocus={!cost.title} />
        <label className="row"><span className="label" style={{ flex: 1 }}>💶 {t('amount')}</span>
          <input type="number" inputMode="decimal" min={0} value={v.amount || ''} placeholder="0" style={{ width: 110, textAlign: 'right', border: 0, background: 'none' }}
            onChange={(e) => setV((x) => ({ ...x, amount: Math.max(0, Number(e.target.value) || 0) }))} /></label>
        <TextRow value={v.url ?? ''} onChange={(url) => setV((x) => ({ ...x, url: url || undefined }))} placeholder={`🔗 ${t('tr.bookingLink')}`} />
      </Section>
      <Section footer={v.expenseId ? t('tr.inBudgetHint') : undefined}>
        <ToggleRow icon="✓" label={t('tr.booked')} on={!!v.booked} onChange={(booked) => setV((x) => ({ ...x, booked }))} />
        <ToggleRow icon="💰" label={t('tr.toBudget')} on={toBudget} onChange={(on) => !v.expenseId && setToBudget(on)} />
      </Section>
      {v.url && <Section><a className="row tap accent" href={safeUrl(v.url)} target="_blank" rel="noreferrer">🔗 {t('open_link')}</a></Section>}
    </Sheet>
  )
}
