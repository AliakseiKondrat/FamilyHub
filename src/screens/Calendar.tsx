import { useRef, useState, type CSSProperties } from 'react'
import { base, other, update, useApp, visible } from '../store'
import { moduleLabel, useT } from '../i18n'
import {
  Avatar, Check, DateRow, GlassButton, Icon, Marks, RepeatRow, Row, Screen, Section, Segmented, Sheet, TextRow, ToggleRow, VisibilityFields, WhoPicker, haptic, Em, EmojiField,
} from '../ui'
import { addDays, fmtDate, fromISO, LOCALES, occursOn, toISO, today, weekdayNames } from '../lib/date'
import { periodDays } from '../lib/cycle'
import { PET_EMOJI } from '../lib/categories'
import { useAdd, useNav } from '../nav'
import { bothFree, useView } from '../lib/views'
import type { CalEvent, State, Task, Who } from '../types'
import { newTask, Prio, TaskEditor, TaskRow, toggleTask } from './Tasks'

/** ISO-8601 week number of a YYYY-MM-DD date. */
function isoWeek(iso: string) {
  const d = fromISO(iso)
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7))
  return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7)
}

const whoColor = (w: Who) => (w === 'both' ? 'var(--purple)' : `var(--${w})`)

/** Everything that lands on a given day, already filtered for the current user. */
export function dayAgenda(s: State, day: string) {
  const events = visible(s.events, s.me).filter((e) => occursOn(e.date, e.repeat, day, e.endDate))
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
  const tasks = visible(s.tasks, s.me).filter((k) => k.due === day)
  const trips = visible(s.trips, s.me).filter((tr) => tr.start <= day && tr.end >= day)
  const pet = visible(s.petRecords, s.me).filter((r) => r.nextDue === day)
  return { events, tasks, trips, pet }
}

export default function Calendar({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const [sel, setSel] = useState(today())
  const [month, setMonth] = useState(() => sel.slice(0, 7))
  const [editEvent, setEditEvent] = useState<CalEvent | null>(null)
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [view, setView] = useView('calendar', ['month', 'week'])
  const dayRef = useRef<HTMLDivElement>(null)
  const period = periodDays(s)
  useAdd('calendar', () => setEditEvent(newEvent(s.me, sel)))

  // Monday-first grid covering the whole month.
  const first = fromISO(month + '-01')
  const ws = s.prefs.weekStart
  const offset = (first.getDay() - ws + 7) % 7
  const wdNames = weekdayNames(s.lang)
  const weekdays = ws === 0 ? [wdNames[6], ...wdNames.slice(0, 6)] : wdNames
  const gridStart = addDays(toISO(first), -offset)
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const cells = Math.ceil((offset + daysInMonth) / 7) * 7
  const [slide, setSlide] = useState<'slide-l' | 'slide-r' | ''>('')
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const swallow = useRef(false)
  const shiftMonth = (n: number) => {
    const d = new Date(first.getFullYear(), first.getMonth() + n, 1)
    setSlide(n > 0 ? 'slide-l' : 'slide-r')
    setMonth(toISO(d).slice(0, 7))
  }

  const pickDay = (day: string) => {
    haptic('select'); setSel(day)
    if (day.slice(0, 7) !== month) shiftMonth(day < month ? -1 : 1)
    // The day opens under the month: bring it up if it is below the fold.
    setTimeout(() => dayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 40)
  }
  const goToday = () => { setSel(today()); setMonth(today().slice(0, 7)) }

  const { title } = moduleLabel(s, 'calendar')
  return (
    <Screen title={title} back={back} accent="calendar"
      right={<>
        <GlassButton label={t('today')} onClick={goToday} />
        <GlassButton icon="plus" label={t('newEvent')} onClick={() => setEditEvent(newEvent(s.me, sel))} />
      </>}
      head={<Segmented value={view} onChange={setView} options={[{ value: 'month', label: `🗓️ ${t('cal.month')}` }, { value: 'week', label: `📃 ${t('cal.week')}` }]} />}>
      {view === 'week' && <WeekList day={sel} onDay={setSel} open={(day) => { setView('month'); setMonth(day.slice(0, 7)); setSel(day) }} onEvent={setEditEvent} onTask={setEditTask} />}
      {view === 'month' && <div className="cal">
        <div className="cal-head">
          <div className="cal-month">{new Intl.DateTimeFormat(LOCALES[s.lang], { month: 'long', year: 'numeric' }).format(first)}</div>
          <div className="cal-nav">
            <button onClick={() => shiftMonth(-1)} aria-label="Previous"><Icon name="back" /></button>
            <button onClick={() => shiftMonth(1)} aria-label="Next"><Icon name="fwd" /></button>
          </div>
        </div>
        <div className={'cal-grid ' + slide + (s.prefs.weekNumbers ? ' weeknums' : '')} key={month} style={{ touchAction: 'pan-y' }}
          onPointerDown={(e) => { swipe.current = { x: e.clientX, y: e.clientY } }}
          onPointerUp={(e) => {
            // Swipe left/right over the month to flip it, like the iOS calendar.
            const st = swipe.current
            swipe.current = null
            if (!st) return
            const dx = e.clientX - st.x, dy = e.clientY - st.y
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { swallow.current = true; haptic(); shiftMonth(dx < 0 ? 1 : -1) }
          }}
          onClickCapture={(e) => { if (swallow.current) { swallow.current = false; e.stopPropagation() } }}>
          {s.prefs.weekNumbers && <div className="cal-wd" />}
          {weekdays.map((w) => <div key={w} className="cal-wd">{w}</div>)}
          {Array.from({ length: cells }, (_, i) => {
            const day = addDays(gridStart, i)
            // Each row starts with its ISO week number (taken from the row's Monday).
            const wk = s.prefs.weekNumbers && i % 7 === 0 && <div key={'w' + day} className="cal-wk">{isoWeek(addDays(day, ws === 0 ? 1 : 0))}</div>
            const a = dayAgenda(s, day)
            const dots = [
              ...a.events.slice(0, 2).map((e) => e.color ?? whoColor(e.who)),
              ...(a.tasks.length ? ['var(--orange)'] : []),
              ...(a.trips.length ? ['var(--indigo)'] : []),
              ...(a.pet.length ? ['var(--brown)'] : []),
            ].slice(0, 3)
            const cls = ['day', day.slice(0, 7) !== month && 'out', day === today() && 'today', day === sel && 'sel', period.has(day) && 'period']
            return [wk,
              <button key={day} className={cls.filter(Boolean).join(' ')} aria-label={fmtDate(day, s.lang, { weekday: 'long', day: 'numeric', month: 'long' })} aria-pressed={day === sel} onClick={() => pickDay(day)}>
                <span className="num">{fromISO(day).getDate()}</span>
                <span className="dots">{dots.map((c, k) => <i key={k} style={{ '--c': c } as CSSProperties} />)}</span>
              </button>]
          })}
        </div>
      </div>}

      {view === 'month' && <div ref={dayRef} className="day-anchor"><DayTogether day={sel} onEvent={setEditEvent} onTask={setEditTask} onDay={pickDay} /></div>}

      <Section footer={t('gHow')}>
        <Row icon={<span style={{ fontWeight: 800, color: '#4285f4' }}>G</span>} title={t('connectGoogle')} chevron onClick={() => nav.settings('google')} />
      </Section>

      {editEvent && <EventEditor event={editEvent} onClose={() => setEditEvent(null)} />}
      {editTask && <TaskEditor task={editTask} onClose={() => setEditTask(null)} />}
    </Screen>
  )
}

const isWho = (x: Who, w: Who) => x === w

/** One day of the two of us side by side: my column, what we do together, the partner's column, and when both are free. */
export function DayTogether({ day, onEvent, onTask, onDay }: { day: string; onEvent: (e: CalEvent) => void; onTask: (k: Task) => void; onDay?: (d: string) => void }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const ag = dayAgenda(s, day)
  const isPeriod = periodDays(s).has(day)
  const d = today()
  // For today only the hours still ahead count.
  const now = `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`
  const free = day < d ? null : bothFree(ag.events, day === d && now > '08:00' ? now : '08:00')
  const cols: { who: Who; title: string }[] = [
    { who: s.me, title: s.users[s.me].name }, { who: 'both', title: t('both') }, { who: other(s.me), title: s.users[other(s.me)].name },
  ]
  const add = (who: Who, time?: string, endTime?: string) => onEvent({ ...newEvent(s.me, day), who, time, endTime })
  return (
    <div className="duo">
      <div className="duo-head">
        {onDay && <button className="duo-nav" aria-label={t('cal.prevDay')} onClick={() => onDay(addDays(day, -1))}><Icon name="back" /></button>}
        <b className="cap">{fmtDate(day, s.lang, { weekday: 'long', day: 'numeric', month: 'long' })}</b>
        {onDay && <button className="duo-nav" aria-label={t('cal.nextDay')} onClick={() => onDay(addDays(day, 1))}><Icon name="fwd" /></button>}
      </div>
      {(isPeriod || ag.trips.length > 0 || ag.pet.length > 0) && <div className="duo-all">
        {isPeriod && (s.me === 'j'
          ? <button className="duo-wide" onClick={() => nav.open('cycle')}><span>🌸</span>{t('inPeriod')}</button>
          : <div className="duo-wide still"><span>🌸</span>{t('periodNow', { name: s.users.j.name }).replace('🌸 ', '')}</div>)}
        {ag.trips.map((tr) => <button key={tr.id} className="duo-wide" onClick={() => nav.push({ trip: tr.id })}><span>{tr.emoji || '✈️'}</span>{tr.title}</button>)}
        {ag.pet.map((r) => <button key={r.id} className="duo-wide" onClick={() => nav.open('pet')}><span>{PET_EMOJI[r.kind]}</span>{r.title}</button>)}
      </div>}
      <div className="duo-cols">
        {cols.map(({ who, title }) => {
          const ev = ag.events.filter((e) => isWho(e.who, who)), ts = ag.tasks.filter((k) => isWho(k.assignee, who))
          return (
            <div key={who} className="duo-col" style={{ '--c': whoColor(who) } as CSSProperties}>
              <div className="duo-title"><span>{who === 'both' ? '💞' : s.users[who].emoji}</span><b>{title}</b></div>
              {ev.map((e) => (
                <button key={e.id} className="duo-item" style={e.color ? { '--c': e.color } as CSSProperties : undefined} onClick={() => onEvent(e)}>
                  <small>{!e.busy && <Em x={e} />}{e.time}{e.endTime ? `–${e.endTime}` : ''}</small>
                  <span>{e.busy ? t('busy') : e.title} <Marks x={e} /></span>
                </button>
              ))}
              {ts.map((k) => (
                <div key={k.id} className={'duo-item task' + (k.done ? ' done' : '')}>
                  <div className="duo-task"><Check on={k.done} onChange={() => toggleTask(k.id)} />{k.time && <small>{k.time}</small>}<Em x={k} /><Prio n={k.priority} /></div>
                  <button onClick={() => onTask(k)}>{k.title} <Marks x={k} /></button>
                </div>
              ))}
              <button className="duo-add" aria-label={`${t('newEvent')}: ${title}`} onClick={() => add(who)}><Icon name="plus" /></button>
            </div>
          )
        })}
      </div>
      {day >= d && free !== null && (
        <button className="duo-free" onClick={() => add('both', free?.from ?? '19:00', free ? undefined : '21:00')}>
          <b>{!free ? t('cal.freeAll') : free.to === '23:00' ? t('cal.freeFrom', { h: free.from }) : t('cal.freeBetween', { a: free.from, b: free.to })}</b><span>{t('cal.plan')}</span>
        </button>
      )}
      <button className="duo-task-add" onClick={() => onTask(newTask(s.me, { due: day }))}>+ {t('cal.addTask')}</button>
    </div>
  )
}

/** Seven days one under another with everything written out. */
function WeekList({ day, onDay, open, onEvent, onTask }: { day: string; onDay: (d: string) => void; open: (d: string) => void; onEvent: (e: CalEvent) => void; onTask: (k: Task) => void }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const period = periodDays(s)
  const from = addDays(day, -((fromISO(day).getDay() - s.prefs.weekStart + 7) % 7))
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i))
  const d = today()
  const fmt = (x: string) => fmtDate(x, s.lang, { day: 'numeric', month: 'long' })
  const range = from.slice(0, 7) === days[6].slice(0, 7) ? `${fromISO(from).getDate()}–${fmt(days[6])}` : `${fmt(from)} – ${fmt(days[6])}`
  const start = useRef<{ x: number; y: number } | null>(null)
  const shift = (n: number) => { haptic('select'); onDay(addDays(day, n * 7)) }
  return (
    <div className="week" style={{ touchAction: 'pan-y' }}
      onPointerDown={(e) => { start.current = (e.target as HTMLElement).closest('.swipe') ? null : { x: e.clientX, y: e.clientY } }}
      onPointerUp={(e) => {
        const p = start.current; start.current = null
        if (!p) return
        const dx = e.clientX - p.x
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - p.y) * 1.8) shift(dx < 0 ? 1 : -1)
      }}>
      <div className="duo-head">
        <button className="duo-nav" aria-label={t('cal.prevWeek')} onClick={() => shift(-1)}><Icon name="back" /></button>
        <b>{range}</b>
        <button className="duo-nav" aria-label={t('cal.nextWeek')} onClick={() => shift(1)}><Icon name="fwd" /></button>
      </div>
      {days.map((x) => {
        const a = dayAgenda(s, x)
        const none = !a.events.length && !a.tasks.length && !a.trips.length && !a.pet.length
        return (
          <div key={x} className={'week-day' + (x === d ? ' now' : '') + (none ? ' none' : '')}>
            <div className="week-head">
              <button onClick={() => open(x)}><b className="cap">{fmtDate(x, s.lang, { weekday: 'short', day: 'numeric' })}</b>{x === d && <span>{t('today').toLowerCase()}</span>}{period.has(x) && <i aria-label={t('inPeriod')}>🌸</i>}{none && <small>{t('vw.focus.free').toLowerCase()}</small>}</button>
              <button className="duo-nav" aria-label={`${t('newEvent')}, ${fmt(x)}`} onClick={() => onEvent(newEvent(s.me, x))}><Icon name="plus" /></button>
            </div>
            {!none && <div className="list">
              {a.trips.map((tr) => <Row key={tr.id} icon={tr.emoji || '✈️'} title={tr.title} sub={tr.destination} chevron onClick={() => nav.push({ trip: tr.id })} />)}
              {a.events.map((e) => (
                <Row key={e.id} onClick={() => onEvent(e)} left={<div className="color-bar" style={{ '--c': e.color ?? whoColor(e.who) } as CSSProperties} />}
                  title={<>{!e.busy && <Em x={e} />}{e.busy ? t('busy') : e.title} <Marks x={e} /></>} detail={e.time} right={<Avatar who={e.who} />} />
              ))}
              {a.pet.map((r) => <Row key={r.id} icon={PET_EMOJI[r.kind]} title={r.title} chevron onClick={() => nav.open('pet')} />)}
              {a.tasks.map((k) => <TaskRow key={k.id} task={k} onOpen={onTask} />)}
            </div>}
          </div>
        )
      })}
    </div>
  )
}

export function newEvent(me: CalEvent['createdBy'], date: string): CalEvent {
  return { ...base(me), title: '', date, who: 'both', repeat: 'none' }
}

export function EventEditor({ event, onClose }: { event: CalEvent; onClose: () => void }) {
  const t = useT()
  const s = useApp()
  const [v, setV] = useState(event)
  const isNew = !s.events.some((e) => e.id === event.id)
  const save = () => update((st) => {
    if (isNew) st.events.push(v)
    else st.events = st.events.map((e) => (e.id === v.id ? v : e))
  })
  const allDay = !v.time
  return (
    <Sheet title={isNew ? t('newEvent') : v.calendar ?? t('edit')} onClose={onClose} onDone={v.readonly ? undefined : save} doneDisabled={!v.title.trim()}>
      {/* Events from a read-only Google calendar (someone else's, shared with us) can be viewed, not edited. */}
      {v.readonly && <div className="section-footer" style={{ margin: '-4px 14px 12px' }}>🔒 {v.calendar}</div>}
      <Section>
        <TextRow value={v.title} onChange={(title) => setV({ ...v, title })} placeholder={t('title')} autoFocus={isNew} />
      </Section>
      <Section>
        <ToggleRow label={t('allDay')} on={allDay} onChange={(on) => setV({ ...v, time: on ? undefined : '10:00', endTime: on ? undefined : '11:00' })} />
        <DateRow label={t('start')} value={v.date} clearable={false} onChange={(date) => date && setV({ ...v, date })} />
        {!allDay && <DateRow label={t('time')} type="time" value={v.time} clearable={false} onChange={(time) => setV({ ...v, time })} />}
        {!allDay && <DateRow label={t('end')} type="time" value={v.endTime} onChange={(endTime) => setV({ ...v, endTime })} />}
        {allDay && <DateRow label={t('end')} value={v.endDate} onChange={(endDate) => setV({ ...v, endDate })} />}
        <RepeatRow value={v.repeat} onChange={(repeat) => setV({ ...v, repeat })} />
      </Section>
      <div className="section-header" style={{ padding: '0 32px 7px' }}>{t('who')}</div>
      <div style={{ margin: '0 16px 10px' }}><WhoPicker value={v.who} onChange={(who) => setV({ ...v, who })} /></div>
      <Section>
        <TextRow value={v.notes ?? ''} onChange={(notes) => setV({ ...v, notes })} placeholder={t('notes')} multiline />
      </Section>
      {!v.readonly && <EmojiField value={v} onChange={setV} />}
      <VisibilityFields value={v} onChange={setV} allowPrivate />
      {!isNew && (
        <Section>
          <button className="row tap destructive" onClick={() => { update((st) => { st.events = st.events.filter((e) => e.id !== v.id) }); onClose() }}>{t('delete')}</button>
        </Section>
      )}
    </Sheet>
  )
}
