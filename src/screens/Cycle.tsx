import { useState } from 'react'
import { uid, update, useApp } from '../store'
import { moduleLabel, useT } from '../i18n'
import { useNav } from '../nav'
import { DateRow, Empty, GlassButton, Row, Screen, Section, Sheet, Swipe, haptic, toast } from '../ui'
import { addDays, addMonths, diffDays, fmtDate, fromISO, mondayOf, today, weekdayNames } from '../lib/date'
import { avgCycle, cycleDay, forecastDays, lateBy, nextStart, periodDays } from '../lib/cycle'
import type { Period, Trip } from '../types'

/** Julia's private tracker. Her partner never gets here; they only see period days in the calendar. */
export default function Cycle({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const [edit, setEdit] = useState<Period | null>(null)
  const title = moduleLabel(s, 'cycle').title
  if (s.me !== 'j') return <Screen title={title} back={back} accent="cycle"><Empty emoji="🔒" text={t('privateHint')} /></Screen>

  const d = today()
  const periods = [...s.periods].sort((a, b) => b.start.localeCompare(a.start))
  const current = periods.find((p) => p.start <= d && (!p.end ? diffDays(d, p.start) < 10 : p.end >= d))
  const ended = current?.end === d
  const next = nextStart(s)
  const cd = cycleDay(s)
  const cyc = avgCycle(s)
  const late = current ? 0 : lateBy(s, d)
  const day = current ? diffDays(d, current.start) + 1 : 0
  const left = s.periodLength - day
  const long = (x: string) => fmtDate(x, s.lang, { day: 'numeric', month: 'long' })
  const start = () => { haptic('done'); update((st) => { st.periods.push({ id: uid(), start: today() }) }) }
  const end = () => { haptic('done'); update((st) => { const p = st.periods.find((x) => x.id === current!.id); if (p) p.end = ended ? undefined : today() }) }

  return (
    <Screen title={title} back={back} accent="cycle"
      right={<GlassButton icon="plus" label={t('cy.add')} onClick={() => setEdit({ id: uid(), start: d })} />}
      hero={<Ring day={cd} of={cyc} period={s.periodLength} />}>

      <Section footer={t('cyclePrivate', { name: s.users.a.name })}>
        <Row icon="🌸" title={t('cy.period')} detail={!current ? (periods[0] ? long(periods[0].start) : '—') : ended ? t('cy.endedToday') : left > 0 ? t('cy.moreDays', { n: left }) : t('dayN', { n: day })} />
        {next && <Row icon="🌿" title={late > 0 ? t('cy.expected') : t('cy.next')} sub={late > 0 ? t('cy.late', { n: late }) : `${long(next)} · ${next === d ? t('today') : t('inDays', { n: diffDays(next, d) })}`} />}
      </Section>
      <div className="wide-btn"><button onClick={current ? end : start}>{current ? ended ? `↩︎ ${t('cy.stillOn')}` : `✓ ${t('logEnd')}` : `🌸 ${t('logStart')}`}</button></div>

      <Forecast />

      <Section>
        <Row icon="🔄" title={t('avgCycle')} detail={`${cyc} ${t('days')}`} />
        {periods.length < 2 && <Stepper icon="📐" title={t('cy.usual')} value={s.cycleLength} min={18} max={45} onChange={(n) => update((st) => { st.cycleLength = n })} />}
        <Stepper icon="🩸" title={t('periodLength')} value={s.periodLength} min={2} max={10} onChange={(n) => update((st) => { st.periodLength = n })} />
      </Section>

      {periods.length > 0 && <Section big header={t('history')}>
        {periods.map((p, i) => (
          <Swipe key={p.id} onDelete={() => update((st) => { st.periods = st.periods.filter((x) => x.id !== p.id) })}>
            <Row icon="🌸" title={`${long(p.start)} – ${long(p.end ?? addDays(p.start, s.periodLength - 1))}`} sub={periods[i + 1] ? t('cy.after', { n: diffDays(p.start, periods[i + 1].start) }) : undefined} chevron onClick={() => setEdit(p)} />
          </Swipe>
        ))}
      </Section>}
      {edit && <PeriodSheet period={edit} onClose={() => setEdit(null)} />}
    </Screen>
  )
}

function Stepper({ icon, title, value, min, max, onChange }: { icon: string; title: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const t = useT()
  const go = (n: number) => { haptic('select'); onChange(Math.min(max, Math.max(min, n))) }
  return <Row icon={icon} title={title} detail={<span className="stepper">
    <button className="chip" aria-label={`${title} −1`} disabled={value <= min} onClick={() => go(value - 1)}>−</button>{value} {t('days')}<button className="chip" aria-label={`${title} +1`} disabled={value >= max} onClick={() => go(value + 1)}>+</button>
  </span>} />
}

/** The whole cycle as a ring: the period at its start, today as a dot. */
function Ring({ day, of, period }: { day?: number; of: number; period: number }) {
  const t = useT()
  const R = 84, L = 2 * Math.PI * R
  const at = Math.min(day ?? 0, of)
  const a = ((at - 0.5) / of) * 2 * Math.PI - Math.PI / 2
  return (
    <div className="ring" role="img" aria-label={day ? t('cy.ofN', { n: of }) + ': ' + day : t('cy.none')}>
      <svg viewBox="0 0 200 200" aria-hidden>
        <circle className="ring-bg" cx="100" cy="100" r={R} />
        {day && <circle className="ring-go" cx="100" cy="100" r={R} strokeDasharray={`${(at / of) * L} ${L}`} />}
        <circle className="ring-p" cx="100" cy="100" r={R} strokeDasharray={`${(period / of) * L} ${L}`} />
        {day && <circle className="ring-dot" cx={100 + R * Math.cos(a)} cy={100 + R * Math.sin(a)} r="11" />}
      </svg>
      <div className="ring-in"><b>{day ?? '—'}</b><span>{day ? t('cy.ofN', { n: of }) : t('cy.none')}</span></div>
    </div>
  )
}

/** A month ahead with the expected days, and what it means for the trips. */
function Forecast() {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const d = today()
  const [m, setM] = useState(0)
  const first = addMonths(d.slice(0, 7) + '-01', m), month = first.slice(0, 7)
  const guess = forecastDays(s, 6), logged = new Set([...periodDays(s)].filter((x) => !guess.has(x) || x <= d))
  const from = s.prefs.weekStart === 0 ? addDays(first, -fromISO(first).getDay()) : mondayOf(first)
  const names = weekdayNames(s.lang)
  const heads = s.prefs.weekStart === 0 ? [names[6], ...names.slice(0, 6)] : names
  const cells = Array.from({ length: 42 }, (_, i) => addDays(from, i)).filter((_, i, l) => i < 35 || l[35].startsWith(month))
  const hit = s.trips.filter((x) => x.end >= d && (!x.privateTo || x.privateTo === s.me)).filter((x) => { for (let y = x.start; y <= x.end; y = addDays(y, 1)) if (guess.has(y)) return true; return false }).sort((a, b) => a.start.localeCompare(b.start))
  const packed = (x: Trip) => x.packing.some((p) => p.title === t('cy.packItem'))
  const pack = (x: Trip) => {
    update((st) => { const k = st.trips.find((y) => y.id === x.id); if (k && !packed(k)) k.packing.push({ id: uid(), title: t('cy.packItem'), done: false, who: 'j' }) })
    haptic('done')
    toast(t('cy.packed', { x: x.title }))
  }
  return (
    <>
      <div className="section">
        <div className="section-header big"><span className="cap">{fmtDate(first, s.lang, { month: 'long', year: 'numeric' })}</span>
          <span className="mini-nav"><button aria-label={t('cy.prev')} disabled={m <= -1} onClick={() => { haptic('select'); setM(m - 1) }}>‹</button><button aria-label={t('cy.nextMonth')} disabled={m >= 5} onClick={() => { haptic('select'); setM(m + 1) }}>›</button></span></div>
        <div className="list mini-cal">
          {heads.map((x, i) => <i key={i}>{x}</i>)}
          {cells.map((x) => (
            <span key={x} className={(x.startsWith(month) ? '' : 'out ') + (logged.has(x) ? 'was ' : guess.has(x) ? 'will ' : '') + (x === d ? 'now ' : '') + (s.trips.some((k) => k.start <= x && k.end >= x) ? 'trip' : '')}>{fromISO(x).getDate()}</span>
          ))}
        </div>
        <div className="section-footer">{s.periods.length ? t('cy.guess') : t('cy.noGuess')}</div>
      </div>
      {hit.slice(0, 2).map((x) => (
        <Section key={x.id}>
          <Row icon={x.emoji || '✈️'} title={x.title} detail={`${fmtDate(x.start, s.lang)} – ${fmtDate(x.end, s.lang)}`} chevron onClick={() => nav.push({ trip: x.id })} />
          <Row title={<span style={{ fontWeight: 400 }}>{t('cy.trip')}</span>} right={packed(x) ? <span className="chip on">✓</span> : <button className="chip on" onClick={() => pack(x)}>{t('cy.pack')}</button>} />
        </Section>
      ))}
    </>
  )
}

function PeriodSheet({ period, onClose }: { period: Period; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [v, setV] = useState(period)
  const isNew = !s.periods.some((p) => p.id === period.id)
  const bad = v.start > today() || (!!v.end && v.end < v.start)
  return (
    <Sheet title={isNew ? t('cy.add') : t('cy.period')} onClose={onClose} doneDisabled={bad}
      onDone={() => update((st) => { const x = { ...v }; if (isNew) st.periods.push(x); else st.periods = st.periods.map((p) => (p.id === x.id ? x : p)) })}>
      <Section footer={bad ? t('cy.bad') : t('cy.endHint')}>
        <DateRow label={`🌸 ${t('cy.start')}`} value={v.start} clearable={false} onChange={(start) => start && setV({ ...v, start })} />
        <DateRow label={`✓ ${t('cy.end')}`} value={v.end} onChange={(end) => setV({ ...v, end })} />
      </Section>
      {!isNew && <Section><button className="row tap destructive" onClick={() => { update((st) => { st.periods = st.periods.filter((p) => p.id !== v.id) }); onClose() }}>{t('delete')}</button></Section>}
    </Sheet>
  )
}
