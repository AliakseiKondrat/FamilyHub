import { useRef, useState, type CSSProperties } from 'react'
import { base, getState, other, update, useApp, visible } from '../store'
import { useAdd } from '../nav'
import { moduleLabel, translate, useT, type TKey } from '../i18n'
import {
  Avatar, Check, DateRow, Empty, GlassButton, Icon, Marks, QuickAdd, RepeatRow, Row, Screen, Section, Segmented, SelectRow, Sheet, Swipe, TextRow, VisibilityFields, WhoPicker, Em, EmojiField, haptic, toast,
} from '../ui'
import { addDays, diffDays, fmtDate, fromISO, nextDue, parseQuick, today, weekdayNames } from '../lib/date'
import { useView } from '../lib/views'
import { recordEmoji } from '../lib/emoji'
import { useLift } from '../lib/lift'
import { SortDeck } from './Sort'
import type { Task, Who } from '../types'

/** Completing a repeating task moves it to the next date instead of closing it. */
export function toggleTask(id: string) {
  update((st) => {
    const x = st.tasks.find((k) => k.id === id)!
    if (!x.done && x.repeat !== 'none' && x.due) { x.due = nextDue(x.due, x.repeat, x); return }
    x.done = !x.done
    x.doneAt = x.done ? new Date().toISOString() : undefined
  })
}

export function newTask(me: Task['createdBy'], partial: Partial<Task> = {}): Task {
  return { ...base(me), title: '', assignee: 'both', done: false, repeat: 'none', ...partial }
}

/** How urgent, the way Apple Reminders writes it: !, !!, !!! in front of the title. */
export function Prio({ n }: { n?: number }) {
  const t = useT()
  return n ? <span className={'prio p' + n} aria-label={t(`prio.${n}` as TKey)}>{'!'.repeat(n)}</span> : null
}
/** Urgent first, then by date and time; without a date last. */
export const byUrgency = (a: Task, b: Task) => (b.priority ?? 0) - (a.priority ?? 0) || (a.due ?? '9').localeCompare(b.due ?? '9') || (a.time ?? '99').localeCompare(b.time ?? '99')

export function useDueLabel() {
  const s = useApp()
  const t = useT()
  const d = today()
  return (due?: string) => (!due ? null : due === d ? t('today') : due === addDays(d, 1) ? t('tomorrow') : due === addDays(d, -1) ? t('yesterday') : fmtDate(due, s.lang))
}

export function TaskRow({ task, onOpen }: { task: Task; onOpen: (t: Task) => void }) {
  const d = today()
  const due = task.due
  const dueLabel = useDueLabel()(due)
  return (
    <Swipe onDelete={() => update((st) => { st.tasks = st.tasks.filter((k) => k.id !== task.id) })} onComplete={() => toggleTask(task.id)}>
      <Row
        left={<Check on={task.done} onChange={() => toggleTask(task.id)} />}
        title={<><Prio n={task.priority} /><Em x={task} />{task.title} <Marks x={task} /></>}
        dim={task.done}
        sub={(dueLabel || task.repeat !== 'none' || task.notes) && (
          <>
            {dueLabel && <span className={!task.done && due! < d ? 'red' : ''}>{dueLabel}{task.time ? `, ${task.time}` : ''}</span>}
            {task.repeat !== 'none' && <span>🔁{(task.every ?? 1) > 1 ? ` ×${task.every}` : ''}</span>}
            {task.room && <span className="tag">{task.room}</span>}
            {!!task.remindBefore && <span>⏰ −{task.remindBefore}</span>}
            {task.notes && <span>📝</span>}
          </>
        )}
        right={<Avatar who={task.assignee} />}
        onClick={() => onOpen(task)}
      />
    </Swipe>
  )
}

/** «!!! купить билеты завтра» → urgency and the rest of the line. */
export function takePrio(text: string): { text: string; priority?: Task['priority'] } {
  const m = text.match(/(?:^|\s)(!{1,3})(?=\s|$)/)
  return m ? { text: text.replace(m[0], ' ').trim(), priority: m[1].length as Task['priority'] } : { text }
}

export default function Tasks({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const [view, setView] = useView('tasks', ['who', 'sort'])
  const showDone = s.prefs.showCompletedTasks
  const setShowDone = (v: boolean) => update((st) => { st.prefs.showCompletedTasks = v })
  const [edit, setEdit] = useState<Task | null>(null)
  const [offer, setOffer] = useState(false)
  useAdd('tasks', () => setEdit(newTask(s.me)))

  const all = visible(s.tasks, s.me)
  const open = all.filter((k) => !k.done)
  const done = all.filter((k) => k.done).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''))
  const partner = s.users[other(s.me)]

  const quick = (text: string) => {
    const u = takePrio(text), p = parseQuick(u.text)
    update((st) => { st.tasks.unshift(newTask(st.me, { title: p.title || u.text || text, due: p.due, time: p.time, priority: u.priority })) })
  }

  const { title } = moduleLabel(s, 'tasks')
  return (
    <Screen title={title} back={back} accent="tasks" subtitle={open.length ? t('tk.forTwo', { n: open.length }) : undefined}
      right={<GlassButton icon="plus" label={t('add')} onClick={() => setEdit(newTask(s.me))} />}
      head={<>
        <Segmented value={view} onChange={setView} options={[{ value: 'who', label: `👫 ${t('tk.who')}` }, { value: 'sort', label: `🧹 ${t('tk.sort')}` }]} />
        {view === 'who' && <div style={{ marginTop: 12 }}><QuickAdd placeholder={t('task.placeholder')} onAdd={quick} /></div>}
      </>}>

      {view === 'who' && <>
        <Board tasks={open} onOpen={setEdit} />
        {open.some((k) => k.assignee !== other(s.me)) && <div className="wide-btn"><button onClick={() => setOffer(true)}>💌 {t('tk.offer', { name: partner.name })}</button></div>}
        {done.length > 0 && (
          <Section big header={`${t('completed')} · ${done.length}`}
            action={<button onClick={() => setShowDone(!showDone)}>{showDone ? t('hideCompleted') : t('showCompleted')}</button>}>
            {showDone ? done.map((k) => <TaskRow key={k.id} task={k} onOpen={setEdit} />) : <></>}
          </Section>
        )}
      </>}
      {view === 'sort' && <Triage onOpen={setEdit} />}

      {offer && <OfferSheet onClose={() => setOffer(false)} />}
      {edit && <TaskEditor task={edit} onClose={() => setEdit(null)} />}
    </Screen>
  )
}

/** Hand a task over; the toast takes it back. */
function assign(id: string, to: Who) {
  const before = getState().tasks.find((k) => k.id === id)
  if (!before || before.assignee === to) return
  // A surprise or a private task cannot be handed to the person it is hidden from.
  if (to !== before.createdBy && (before.privateTo || before.surpriseFor)) { haptic('error'); toast(translate(getState().lang, 'tk.hidden')); return }
  update((st) => { st.tasks = st.tasks.map((k) => (k.id === id ? { ...k, assignee: to } : k)) })
  haptic('done')
  const s = getState()
  const name = to === 'both' ? translate(s.lang, 'both') : s.users[to].name
  toast(`${before.title} → ${name}`, { label: translate(s.lang, 'undo'), onClick: () => update((st) => { st.tasks = st.tasks.map((k) => (k.id === id ? { ...k, assignee: before.assignee } : k)) }) }, 4500)
}

/** Who does what: me, the two of us, the partner. A card can be carried to another column. */
function Board({ tasks, onOpen }: { tasks: Task[]; onOpen: (k: Task) => void }) {
  const s = useApp()
  const t = useT()
  const label = useDueLabel()
  const d = today()
  const cols: { who: Who; emoji: string; title: string }[] = [
    { who: s.me, emoji: s.users[s.me].emoji, title: s.users[s.me].name }, { who: 'both', emoji: '💞', title: t('both') },
    { who: other(s.me), emoji: s.users[other(s.me)].emoji, title: s.users[other(s.me)].name },
  ]
  const box = useRef<HTMLDivElement>(null)
  const [over, setOver] = useState<Who | null>(null)
  const colAt = (x: number) => [...box.current!.querySelectorAll<HTMLElement>('.duo-col')].find((c) => { const r = c.getBoundingClientRect(); return x >= r.left && x <= r.right })?.dataset.who as Who | undefined
  useLift(box, '.board-card', {
    move: (_el, x) => setOver((was) => { const now = colAt(x) ?? null; if (now !== was && now) haptic('select'); return now }),
    drop: (el, x) => { const to = colAt(x); setOver(null); if (to) assign(el.dataset.id!, to) },
    cancel: () => setOver(null),
  })
  if (!tasks.length) return <Empty emoji="🎉" text={t('empty')} />
  return (
    <>
      <div className="duo-cols board" ref={box}>
        {cols.map((c) => {
          const items = tasks.filter((k) => k.assignee === c.who).sort(byUrgency)
          return (
            <div key={c.who} data-who={c.who} className={'duo-col' + (over === c.who ? ' over' : '')} style={{ '--c': c.who === 'both' ? 'var(--purple)' : `var(--${c.who})` } as CSSProperties}>
              <div className="duo-title"><span>{c.emoji}</span><b>{c.title}</b><i>{items.length || ''}</i></div>
              {items.map((k) => (
                <div key={k.id} data-id={k.id} className="duo-item task board-card">
                  <div className="duo-task"><Check on={false} onChange={() => toggleTask(k.id)} /><Em x={k} /><Prio n={k.priority} />{k.repeat !== 'none' && <small>🔁</small>}</div>
                  <button onClick={() => onOpen(k)}>{k.title} <Marks x={k} />{k.due && <small className={k.due < d ? 'red' : ''}>{label(k.due)}{k.time ? `, ${k.time}` : ''}</small>}{k.room && <small>{k.room}</small>}</button>
                </div>
              ))}
              <button className="duo-add" aria-label={`${t('add')}: ${c.title}`} onClick={() => onOpen(newTask(s.me, { assignee: c.who }))}><Icon name="plus" /></button>
            </div>
          )
        })}
      </div>
      <div className="section-footer board-hint">{t('tk.boardHint')}</div>
    </>
  )
}

/** Pick something of mine to ask the partner for. */
function OfferSheet({ onClose }: { onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const label = useDueLabel()
  const to = other(s.me)
  const list = visible(s.tasks, s.me).filter((k) => !k.done && k.assignee !== to && !k.privateTo && !k.surpriseFor).sort(byUrgency)
  return (
    <Sheet title={t('tk.offer', { name: s.users[to].name })} onClose={onClose}>
      <Section footer={t('tk.offerHint', { name: s.users[to].name })}>
        {list.map((k) => <Row key={k.id} title={<><Prio n={k.priority} /><Em x={k} />{k.title}</>} sub={label(k.due)} right={<Avatar who={k.assignee} />} chevron onClick={() => { assign(k.id, to); onClose() }} />)}
        {!list.length && <Row title={<span style={{ color: 'var(--label2)' }}>{t('tk.offerNone')}</span>} />}
      </Section>
    </Sheet>
  )
}

/** One task at a time: do it today, put it off, hand it over or let it go. */
function Triage({ onOpen }: { onOpen: (k: Task) => void }) {
  const s = useApp()
  const t = useT()
  const label = useDueLabel()
  const d = today()
  const partner = s.users[other(s.me)]
  const rank = (k: Task) => (k.due && k.due < d ? 0 : !k.due ? 1 : 2)
  const list = visible(s.tasks, s.me).filter((k) => !k.done && k.assignee !== other(s.me))
    .sort((a, b) => rank(a) - rank(b) || byUrgency(a, b))
  // The coming Saturday; on a Saturday or Sunday it is tomorrow or the next one.
  const wd = fromISO(d).getDay()
  const weekend = addDays(d, wd === 6 ? 1 : wd === 0 ? 6 : 6 - wd)
  const change = (id: string, patch: Partial<Task>) => {
    const was = getState().tasks.find((k) => k.id === id)!
    update((st) => { st.tasks = st.tasks.map((k) => (k.id === id ? { ...k, ...patch } : k)) })
    return () => update((st) => { st.tasks = st.tasks.map((k) => (k.id === id ? was : k)) })
  }
  const setPrio = (k: Task, n?: 1 | 2 | 3) => { haptic('select'); update((st) => { const x = st.tasks.find((y) => y.id === k.id); if (x) x.priority = x.priority === n ? undefined : n }) }
  return (
    <SortDeck items={list} empty={t('tk.sorted')}
      card={(k) => {
        const late = k.due && k.due < d ? diffDays(d, k.due) : 0
        return <>
          <button className="sorter-main" onClick={() => onOpen(k)}>
            <span className="sorter-emoji">{recordEmoji(k) ?? '✅'}</span>
            <b>{k.title} <Marks x={k} /></b>
            <small className={late ? 'red' : ''}>{late ? t('tk.lateBy', { n: late }) : k.due ? label(k.due) : t('noDate')}{k.assignee === 'both' ? ` · ${t('both')}` : ''}</small>
            {k.notes && <p>{k.notes}</p>}
          </button>
          <div className="prio-pick" role="radiogroup" aria-label={t('prio.title')}>
            {([1, 2, 3] as const).map((n) => <button key={n} role="radio" aria-checked={k.priority === n} aria-label={t(`prio.${n}` as TKey)} className={'p' + n + (k.priority === n ? ' on' : '')} onClick={() => setPrio(k, n)}>{'!'.repeat(n)}</button>)}
          </div>
        </>
      }}
      verdicts={(k) => [
        { key: 'today', emoji: '☀️', label: t('tk.v.today'), main: true, run: () => change(k.id, { due: d, time: k.due === d ? k.time : undefined }) },
        { key: 'done', emoji: '✓', label: t('tk.v.done'), run: () => { const was = k; toggleTask(k.id); return () => update((st) => { st.tasks = st.tasks.map((x) => (x.id === was.id ? was : x)) }) } },
        { key: 'tomorrow', emoji: '🌅', label: t('tomorrow'), run: () => change(k.id, { due: addDays(d, 1), time: undefined }) },
        { key: 'weekend', emoji: '⏰', label: t('tk.v.weekend'), run: () => change(k.id, { due: weekend, time: undefined }) },
        ...(!k.privateTo && !k.surpriseFor ? [{ key: 'ask', emoji: '💌', label: t('tk.v.ask', { name: partner.name }), run: () => change(k.id, { assignee: other(s.me) }) }] : []),
        { key: 'skip', emoji: '🕓', label: t('later.skip'), run: () => {} },
        { key: 'drop', emoji: '🗑️', label: t('tk.v.drop'), run: () => {
          update((st) => { st.tasks = st.tasks.filter((x) => x.id !== k.id) })
          return () => update((st) => { if (!st.tasks.some((x) => x.id === k.id)) st.tasks.unshift(k) })
        } },
      ]} />
  )
}

export function TaskEditor({ task, onClose }: { task: Task; onClose: () => void }) {
  const t = useT()
  const s = useApp()
  const [v, setV] = useState(task)
  const isNew = !useApp().tasks.some((k) => k.id === task.id)
  const save = () => update((st) => {
    if (isNew) st.tasks.unshift(v)
    else st.tasks = st.tasks.map((k) => (k.id === v.id ? v : k))
  })
  return (
    <Sheet title={isNew ? t('add') : t('edit')} onClose={onClose} onDone={save} doneDisabled={!v.title.trim()}>
      <Section>
        <TextRow value={v.title} onChange={(title) => setV({ ...v, title })} placeholder={t('title')} autoFocus={isNew} />
        <TextRow value={v.notes ?? ''} onChange={(notes) => setV({ ...v, notes })} placeholder={t('notes')} multiline />
      </Section>
      <div className="section-header" style={{ padding: '0 32px 7px' }}>{t('prio.title')}</div>
      <div style={{ margin: '0 16px 10px' }}>
        <Segmented inSheet value={String(v.priority ?? 0)} onChange={(x) => setV({ ...v, priority: (Number(x) || undefined) as Task['priority'] })}
          options={[{ value: '0', label: t('prio.0') }, { value: '1', label: `! ${t('prio.1')}` }, { value: '2', label: `!! ${t('prio.2')}` }, { value: '3', label: `!!! ${t('prio.3')}` }]} />
      </div>
      <Section>
        <DateRow label={`📅 ${t('date')}`} value={v.due} onChange={(due) => setV({ ...v, due, time: due ? v.time : undefined })} />
        {v.due && <DateRow label={`⏰ ${t('time')}`} type="time" value={v.time} onChange={(time) => setV({ ...v, time })} />}
        <RepeatRow value={v.repeat} onChange={(repeat) => setV((x) => ({ ...x, repeat, monthDay: repeat === 'monthly' && x.due ? fromISO(x.due).getDate() : undefined }))} />
        {v.repeat !== 'none' && (
          <div className="row">
            <span className="label" style={{ flex: 1 }}>{t('tk.every')}</span>
            <div className="tk-step">
              <button onClick={() => setV((x) => ({ ...x, every: Math.max(1, (x.every ?? 1) - 1) }))}>−</button>
              <b>{v.every ?? 1}</b>
              <button onClick={() => setV((x) => ({ ...x, every: Math.min(99, (x.every ?? 1) + 1) }))}>+</button>
            </div>
            <span style={{ color: 'var(--label2)', marginLeft: 8, minWidth: 44 }}>{t(`tk.unit.${v.repeat}` as TKey)}</span>
          </div>
        )}
        {v.repeat === 'weekly' && (
          <div className="tk-days">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <button key={d} className={'chip' + (v.weekdays?.includes(d) ? ' on' : '')}
                onClick={() => setV((x) => { const w = new Set(x.weekdays ?? []); if (w.has(d)) w.delete(d); else w.add(d); return { ...x, weekdays: w.size ? [...w].sort() : undefined } })}>
                {weekdayNames(s.lang)[(d + 6) % 7]}
              </button>
            ))}
          </div>
        )}
      </Section>
      {v.repeat === 'monthly' && v.due && <div className="col-hint" style={{ margin: '-8px 30px 14px' }}>{t('tk.monthHint', { d: v.monthDay ?? fromISO(v.due).getDate() })}</div>}
      {v.due && (
        <Section>
          <SelectRow label={`🔔 ${t('tk.remind')}`} value={String(v.remindBefore ?? 0)} onChange={(x) => setV((y) => ({ ...y, remindBefore: Number(x) || undefined }))}
            options={[0, 1, 2, 3, 7].map((n) => ({ value: String(n), label: n ? t('tk.daysBefore', { n }) : t('tk.onTheDay') }))} />
        </Section>
      )}
      <Section header={t('tk.room')}>
        <TextRow value={v.room ?? ''} onChange={(room) => setV((x) => ({ ...x, room: room || undefined }))} placeholder={t('tk.roomPlaceholder')} />
        <div className="tk-rooms">
          {(['kitchen', 'bath', 'bedroom', 'living', 'hall', 'balcony'] as const).map((r) => {
            const name = t(`tk.room.${r}` as TKey)
            return <button key={r} className={'chip' + (v.room === name ? ' on' : '')} onClick={() => setV((x) => ({ ...x, room: x.room === name ? undefined : name }))}>{name}</button>
          })}
        </div>
      </Section>
      <div className="section-header" style={{ padding: '0 32px 7px' }}>{t('assignee')}</div>
      <div style={{ margin: '0 16px 10px' }}><WhoPicker value={v.assignee} onChange={(assignee) => setV({ ...v, assignee })} /></div>
      <EmojiField value={v} onChange={setV} />
      <VisibilityFields value={v} onChange={setV} allowPrivate />
      {!isNew && (
        <Section>
          <button className="row tap destructive" onClick={() => { update((st) => { st.tasks = st.tasks.filter((k) => k.id !== v.id) }); onClose() }}>{t('delete')}</button>
        </Section>
      )}
    </Sheet>
  )
}
