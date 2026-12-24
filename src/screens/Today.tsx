import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { boughtAgain } from '../lib/pantry'
import { G, ModIcon, lead } from '../icons'
import { update, useApp, visible } from '../store'
import { moduleLabel, useT, type TKey } from '../i18n'
import { useNav } from '../nav'
import {
  haptic, toast, Avatar, Check, GlassButton, Marks, Row, Screen, Section, type Action, Em,
} from '../ui'
import { addDays, diffDays, fmtDate, fmtMoney, today } from '../lib/date'
import { cycleDay, nextStart, periodDays } from '../lib/cycle'
import { PET_EMOJI } from '../lib/categories'
import type { CalEvent, ModuleId, Task, TodayBlock } from '../types'
import { dayAgenda, EventEditor, newEvent } from './Calendar'
import { newTask, TaskEditor, TaskRow, toggleTask } from './Tasks'
import { MemoryCard, memoryOf } from './Photos'
import { currencyOf, monthSpending } from './Budget'
import { epLabel } from './Watch'
import { Cover, player } from './Music'
import { StatusChips } from './Statuses'
import { RitualCard } from './Us'
import { findDeviceUrl, usePlatform } from '../lib/platform'
import { dayLine, mainThing, type LineItem } from '../lib/views'
import { DayLine, FocusCard } from './Views'
import { laterNotes } from './Later'
import { actionChoices, BlockBoard, resetToday, TilePicker, useStats } from './TodaySetup'

export default function Today({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const platform = usePlatform()
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [editEvent, setEditEvent] = useState<CalEvent | null>(null)
  const d = today()
  const me = s.users[s.me]

  const h = new Date().getHours()
  const greet = h < 5 ? 'greet.night' : h < 12 ? 'greet.morning' : h < 18 ? 'greet.day' : h < 23 ? 'greet.evening' : 'greet.night'

  const ag = dayAgenda(s, d)
  const tasksNow = visible(s.tasks, s.me).filter((k) => !k.done && k.due && k.due <= d)
    .sort((a, b) => ((a.due ?? '') + (a.time ?? '')).localeCompare((b.due ?? '') + (b.time ?? '')))
  const toBuy = visible(s.groceries, s.me).filter((g) => !g.done)
  const dinners = visible(s.meals, s.me).filter((m) => m.date === d)
  const watching = visible(s.watch, s.me).filter((w) => w.status === 'watching')
  const later = laterNotes(s)
  const stat = useStats()
  const [editing, setEditing] = useState(false)
  const [picker, setPicker] = useState<{ kind: 'stat' | 'action'; slot: number } | null>(null)
  // Escape leaves the setup mode, as on a computer.
  useEffect(() => {
    if (!editing) return
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.sheet')) setEditing(false) }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [editing])
  const trip = visible(s.trips, s.me).filter((tr) => tr.end >= d).sort((a, b) => a.start.localeCompare(b.start))[0]
  // Money for the next trip: a savings goal named like it, else its booked costs against its budget.
  const tripMoney = (() => {
    if (!trip) return null
    const names = [trip.title, trip.destination].filter(Boolean).map((x) => x.toLowerCase())
    const goal = visible(s.goals, s.me).find((g) => names.some((n) => g.title.toLowerCase().includes(n) || n.includes(g.title.toLowerCase())))
    if (goal) return { saved: goal.saved, target: goal.target }
    const booked = (trip.costs ?? []).filter((c) => c.booked).reduce((a, c) => a + c.amount, 0)
    return booked || trip.budget ? { saved: booked, target: trip.budget } : null
  })()
  const petSoon = visible(s.petRecords, s.me).filter((r) => r.nextDue && diffDays(r.nextDue, d) <= 7)
  const ideas = visible(s.notes, s.me).filter((n) => n.module === 'dates' && !n.done)
  // Same idea for the whole day, different tomorrow.
  const idea = ideas.length ? ideas[Number(d.replace(/-/g, '')) % ideas.length] : undefined
  const track = visible(s.music, s.me)[0]
  const spend = monthSpending(s, d.slice(0, 7))

  // Cycle: Julia sees her cycle day; the partner only learns that a period is on or near.
  const period = periodDays(s)
  const next = nextStart(s)
  let cycleLine: string | undefined
  if (s.me === 'j') {
    const cd = cycleDay(s)
    if (cd) cycleLine = `🌸 ${t('cycleDay', { n: cd })}`
  } else if (period.has(d)) cycleLine = t('periodNow', { name: s.users.j.name })
  else if (next && diffDays(next, d) <= 3) cycleLine = t('periodSoon', { name: s.users.j.name, n: diffDays(next, d) })

  const shortcut = (m: ModuleId, slot: number): Action => {
    const l = moduleLabel(s, m)
    const onClick = editing ? () => { haptic('select'); setPicker({ kind: 'action', slot }) }
      : m === 'tasks' ? () => setEditTask(newTask(s.me, { due: d }))
      : m === 'calendar' ? () => setEditEvent(newEvent(s.me, d))
      : () => nav.open(m)
    return { icon: <ModIcon id={m} />, label: l.title, onClick, slot }
  }
  const actions = s.prefs.todayActions.filter((m) => actionChoices(s).includes(m)).slice(0, 4).map(shortcut)
  // In the setup mode an unused place waits for a shortcut.
  if (editing) while (actions.length < 4) { const slot = actions.length; actions.push({ icon: 'plus', label: t('add'), slot, empty: true, onClick: () => { haptic('select'); setPicker({ kind: 'action', slot }) } }) }

  const now = `${String(h).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`
  const line = dayLine(s, d, now)
  const dayProps = {
    line, now, main: mainThing(line),
    open: (x: LineItem) => { if (x.event) setEditEvent(x.event); else if (x.task) setEditTask(x.task) },
    tick: (x: LineItem) => { if (x.task) toggleTask(x.task.id) },
  }

  const blocks: Record<TodayBlock, () => ReactNode> = {
    ritual: () => <RitualCard key="ritual" />,
    thought: () => {
      // The partner's latest note to me (last 3 days), else a warm line that changes every day.
      const since = new Date(Date.now() - 3 * 86400000).toISOString(), now = new Date().toISOString()
      const note = visible(s.loveNotes, s.me).filter((n) => n.to === s.me && n.deliverAt <= now && n.deliverAt >= since).sort((a, b) => b.deliverAt.localeCompare(a.deliverAt))[0]
      const n = Math.floor(Date.parse(d + 'T12:00:00Z') / 86400000) % 12 + 1
      return (
        <div key="thought" className="banner thought-card">
          <span className="big-emoji"><G e="💗" /></span>
          <div>
            <b>{note ? note.text : t(`thought.${n}` as TKey)}</b>
            <span>{note ? t('thought.from', { name: s.users[note.createdBy].name }) : t('thought.title')}</span>
          </div>
        </div>
      )
    },
    trip: () => trip && (
      <button key="trip" className="banner" onClick={() => nav.push({ trip: trip.id })}>
        <span className="big-emoji"><G e="✈️" /></span>
        <div>
          <b>{trip.start <= d ? t('tripNow', { place: trip.title }) : t('tripIn', { place: trip.title, n: diffDays(trip.start, d) })}</b>
          <span>{fmtDate(trip.start, s.lang)} – {fmtDate(trip.end, s.lang)}</span>
          {tripMoney && <span className="trip-money"><G e="💰" /> {fmtMoney(tripMoney.saved, currencyOf(s), s.lang)}{tripMoney.target ? ` / ${fmtMoney(tripMoney.target, currencyOf(s), s.lang)}` : ''}
            {tripMoney.target ? <i className="trip-bar"><i style={{ width: `${Math.min(100, (tripMoney.saved / tripMoney.target) * 100)}%` }} /></i> : null}</span>}
        </div>
      </button>
    ),
    events: () => ag.events.length > 0 && (
      <Section key="events" big header={t('todayEvents')}>
        {ag.events.map((e) => (
          <Row key={e.id} onClick={() => setEditEvent(e)}
            left={<div className="time-col">{e.time ?? '—'}</div>}
            title={<>{!e.busy && <Em x={e} />}{e.busy ? t('busy') : e.title} <Marks x={e} /></>} sub={[e.endTime && `→ ${e.endTime}`, e.calendar].filter(Boolean).join(' · ') || undefined}
            right={<Avatar who={e.who} />} />
        ))}
      </Section>
    ),
    tasks: () => (
      <Section key="tasks" big header={t('todayTasks')} action={<button onClick={() => nav.open('tasks')}>{t('all')}</button>}>
        {tasksNow.length
          ? tasksNow.map((k) => <TaskRow key={k.id} task={k} onOpen={setEditTask} />)
          : <Row title={<span style={{ color: 'var(--label2)' }}>{t('nothingToday')}</span>} />}
      </Section>
    ),
    budget: () => (
      <button key="budget" className="banner" onClick={() => nav.open('budget')}>
        <span className="big-emoji"><G e="💰" /></span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <b className="money">{fmtMoney(spend.spent, currencyOf(s), s.lang)}{spend.limit ? <span> / {fmtMoney(spend.limit, currencyOf(s), s.lang)}</span> : null}</b>
          {spend.limit > 0 && <div className="progress"><i style={{ width: Math.min(100, (spend.spent / spend.limit) * 100) + '%', '--c': spend.spent > spend.limit ? 'var(--red)' : 'var(--green)' } as CSSProperties} /></div>}
        </div>
      </button>
    ),
    pet: () => petSoon.length > 0 && (
      <Section key="pet" big header={`${s.pet.emoji} ${t('petDue', { name: s.pet.name || t('pet') })}`}>
        {petSoon.map((r) => {
          const n = diffDays(r.nextDue!, d)
          return <Row key={r.id} icon={PET_EMOJI[r.kind]} title={r.title} chevron onClick={() => nav.open('pet')}
            detail={<span style={{ color: n < 0 ? 'var(--red)' : n <= 1 ? 'var(--orange)' : undefined }}>
              {n === 0 ? t('today') : n === 1 ? t('tomorrow') : n < 0 ? t('daysAgo', { n: -n }) : t('inDays', { n })}</span>} />
        })}
      </Section>
    ),
    music: () => track && (
      <button key="music" className="banner" onClick={() => nav.open('music')}>
        <Cover track={track} size={46} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <b style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{track.title}</b>
          <span>{track.artist} · {t('fromName', { name: s.users[track.createdBy].name })}</span>
        </div>
        {track.preview && <span className="circle" style={{ width: 38, height: 38, fontSize: 15, background: 'var(--fill)' }}
          onClick={(e) => { e.stopPropagation(); player.toggle(track) }}>▶︎</span>}
      </button>
    ),
    memories: () => !!memoryOf(s)?.years && <MemoryCard compact />,
    groceries: () => toBuy.length > 0 && (
      <Section big header={moduleLabel(s, 'groceries').title} action={<button onClick={() => nav.open('groceries')}>{t('all')}</button>}>
        {toBuy.slice(0, 5).map((g) => (
          <Row key={g.id} left={<Check on={false} color="var(--green)" onChange={() => update((st) => { const x = st.groceries.find((y) => y.id === g.id); if (x) { x.done = true; x.doneAt = d; boughtAgain(st, x.title) } })} />}
            title={<><Em x={g} />{g.title} <Marks x={g} /></>} onClick={() => nav.open('groceries')} />
        ))}
        {toBuy.length > 5 && <Row title={<span style={{ color: 'var(--label2)' }}>{t('andMore', { n: toBuy.length - 5 })}</span>} chevron onClick={() => nav.open('groceries')} />}
      </Section>
    ),
    dinner: () => dinners.length > 0 && (
      <Section big header={`🍽️ ${t('block.dinner')}`}>
        {dinners.map((m) => <Row key={m.id} title={m.title} chevron onClick={() => nav.open('recipes')} />)}
      </Section>
    ),
    watch: () => watching.length > 0 && (
      <Section big header={`🍿 ${t('block.watch')}`}>
        {watching.slice(0, 3).map((w) => <Row key={w.id} title={<><Em x={w} />{w.title}</>} sub={epLabel(w, t) || undefined} chevron onClick={() => nav.open('watch')} />)}
      </Section>
    ),
    inbox: () => later.length > 0 && (
      <Section><Row icon={<ModIcon id="inbox" />} title={moduleLabel(s, 'inbox').title} sub={later.slice(0, 3).map((n) => n.title).join(' · ')} detail={String(later.length)} chevron onClick={() => nav.open('inbox')} /></Section>
    ),
    focus: () => <FocusCard {...dayProps} />,
    line: () => line.length > 0 && <DayLine {...dayProps} />,
    dateIdea: () => idea && (
      <Section key="dateIdea" big header={`💕 ${t('dateIdea')}`}>
        <Row title={<><Em x={idea} />{idea.title}</>} sub={idea.tags?.map((tg) => <span key={tg} className="tag">{tg}</span>)} chevron onClick={() => nav.open('dates')} />
      </Section>
    ),
    tomorrow: () => (
      <Section key="tomorrow">
        <Row icon="📆" title={t('tomorrow')} sub={summary(dayAgenda(s, addDays(d, 1)))} chevron onClick={() => nav.open('calendar')} />
      </Section>
    ),
  }

  return (
    <Screen title={t(greet as 'greet.day', { name: me.name })} accent="today" back={back}
      subtitle={<span className="cap" style={{ display: 'block' }}>{fmtDate(d, s.lang, { weekday: 'long', day: 'numeric', month: 'long' })}</span>}
      tools={editing ? 'none' : 'all'}
      left={editing ? <GlassButton label={t('setup.reset')} onClick={() => { const back = resetToday(); toast(t('setup.wasReset'), { label: t('undo'), onClick: back }, 5000) }} />
        /* Find My does the location sharing itself; we only jump to it. */
        : <GlassButton label="📍" onClick={() => { if (platform === 'android') window.open(findDeviceUrl(platform), '_blank'); else location.href = findDeviceUrl(platform) }} />}
      right={editing ? <GlassButton label={t('done')} tint onClick={() => { haptic('done'); setEditing(false); toast(t('setup.saved')) }} /> : undefined}
      end={editing ? undefined : <GlassButton label={me.emoji} onClick={() => nav.settings()} />}
      hero={<>
        <StatusChips />
        {cycleLine && (
          <button className="hero-sub cycle-line" style={{ marginTop: 12 }} aria-pressed={!s.prefs.hideCycle}
            aria-label={t(s.prefs.hideCycle ? 'cycle.show' : 'cycle.hide')}
            onClick={() => { haptic(); update((st) => { st.prefs = { ...st.prefs, hideCycle: !st.prefs.hideCycle } }) }}>
            <span>{lead(s.prefs.hideCycle ? `🌸 ${t('cycle.hidden')}` : cycleLine)}</span>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
              {!s.prefs.hideCycle && <path d="M3 3l18 18" />}
            </svg>
          </button>
        )}
        <div className={'hero-row stats' + (editing ? ' arranging' : '')} style={{ marginTop: cycleLine ? 12 : 0 }}>
          {s.prefs.todayStats.map((id, i) => {
            const x = stat(id)
            return (
              <button key={id} className="ttile hero-stat" data-kind="stat" data-i={i} onClick={() => { if (editing) { haptic('select'); setPicker({ kind: 'stat', slot: i }) } else if (x.to) nav.open(x.to) }}>
                <div className="hero-num">{x.value}</div><div className="hero-lbl">{x.label}</div>
              </button>
            )
          })}
        </div>
      </>}
      actions={actions}>
      <BlockBoard editing={editing} setEditing={setEditing} render={(id) => blocks[id]?.()} />
      {!editing && <Section className="setup-row" footer={t('setup.how')}><Row icon="✨" title={t('setup.open')} chevron onClick={() => { haptic('long'); setEditing(true); toast(t('setup.hint'), undefined, 4000) }} /></Section>}
      {picker && <TilePicker {...picker} onClose={() => setPicker(null)} />}
      {editTask && <TaskEditor task={editTask} onClose={() => setEditTask(null)} />}
      {editEvent && <EventEditor event={editEvent} onClose={() => setEditEvent(null)} />}
    </Screen>
  )
}

function summary(a: ReturnType<typeof dayAgenda>) {
  const items = [...a.events.map((e) => (e.time ? `${e.time} ${e.title}` : e.title)), ...a.tasks.map((k) => k.title)]
  return items.length ? items.slice(0, 3).join(' · ') : '—'
}
