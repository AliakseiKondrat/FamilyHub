import { useEffect, useRef, useState, type ReactNode } from 'react'
import { G, ModIcon } from '../icons'
import { base, getState, other, uid, update, useApp, visible } from '../store'
import { moduleLabel, useT, type TKey } from '../i18n'
import { Icon, Row, Section, Sheet, haptic, toast, useShutSheet } from '../ui'
import { closeOver, openRecord, useOver, type AddHere, type AddKind, type RecordKind } from '../lib/adding'
import { addDays, fmtDate, parseQuick, today } from '../lib/date'
import type { CalEvent, Expense, Goal, Grocery, Note, Period, PetRecord, PlanItem, Recipe, Recurring, State, Task, Track, Trip, WatchItem, Wish } from '../types'
import { addItems, GroceryEditor, newGrocery } from './Groceries'
import { newTask, takePrio, TaskEditor } from './Tasks'
import { EventEditor, newEvent } from './Calendar'
import { currencyOf, ExpenseEditor, GoalSheet, newExpense, RecurringSheet } from './Budget'
import { WatchEditor } from './Watch'
import { CookMode, RecipeEditor } from './Recipes'
import { WishEditor } from './Wishlist'
import { PlaceEditor } from './Places'
import { PlanSheet, TripEditor } from './Travel'
import { LaterEditor } from './Later'
import { ListSheet } from './Lists'
import { RecordEditor } from './Pet'
import { PeriodSheet } from './Cycle'
import { Cover, fromItunes, fromLink, isMusicLink, ManualSheet, searchSongs, SendSheet, TrackSheet } from './Music'
import { NoteComposer } from './LoveNotes'

const KINDS: AddKind[] = ['tasks', 'groceries', 'calendar', 'budget', 'watch', 'recipes', 'wishlist', 'dates', 'inbox', 'lists', 'music', 'travel', 'pet', 'cycle', 'note', 'send']
/** These need more than a name (a sum, dates, a person): their form opens with the words already in it. */
const FORM_ONLY: AddKind[] = ['budget', 'travel', 'pet', 'cycle', 'note', 'send']

type Rec = { id: string; title?: string }
type Form = { kind: AddKind; rec: Rec; text: string; trip?: string }

const linkIn = (x: string) => x.match(/https?:\/\/\S+/)?.[0]
/** «кофе 15» or «15,50 zł кофе»: the sum and what it was for. */
export function parseSum(text: string): { title: string; amount: number } {
  const m = [...text.matchAll(/(?:^|\s)(\d+(?:[.,]\d{1,2})?)\s*(?:zł|zl|pln|€|eur|euro|\$|usd)?(?=\s|$)/gi)].pop()
  return m ? { title: text.replace(m[0], ' ').replace(/\s+/g, ' ').trim(), amount: parseFloat(m[1].replace(',', '.')) } : { title: text.trim(), amount: 0 }
}

/** A new record of the kind, as much of it filled in as the words and the screen give. */
export function draft(s: State, kind: AddKind, text: string, seed: Record<string, unknown> = {}): Rec {
  const url = linkIn(text), name = url ? text.replace(url, '').trim() : text.trim()
  const b = base(s.me), me = s.me
  switch (kind) {
    case 'tasks': { const u = takePrio(text), p = parseQuick(u.text); return { ...newTask(me), ...seed, title: p.title || u.text, due: p.due ?? (seed.due as string | undefined), time: p.time, priority: u.priority } as Task }
    case 'groceries': return newGroceryOf(s, name)
    case 'calendar': { const p = parseQuick(text, seed.date as string | undefined); return { ...newEvent(me, p.due ?? (seed.date as string | undefined) ?? today()), title: p.title, time: p.time } as CalEvent }
    case 'budget': { const p = parseSum(text); return { ...newExpense(s), ...seed, title: p.title, amount: p.amount } as Expense }
    case 'watch': return { ...b, kind: 'movie', status: 'want', ...seed, title: name, links: [], ...(url ? { url } : {}) } as WatchItem
    case 'recipes': return { ...b, title: name, url, tags: [], ingredients: [], someday: false, cooked: 0 } as Recipe
    case 'wishlist': return { ...b, owner: me, kind: 'gift', currency: currencyOf(s), ...seed, title: name || url || '', url } as Wish
    case 'dates': return { ...b, module: 'dates', title: name || url || '', url } as Note
    case 'lists': { const [title, ...rest] = name.split(':'); return { ...b, module: 'lists', title: title.trim(), items: lines(rest.join(':'), me) } as Note }
    case 'music': { const [a, ...r] = name.split(/\s[-–—]\s/); return { ...b, title: r.length ? r.join(' - ').trim() : name, artist: r.length ? a.trim() : '', url, likes: [] } as Track }
    case 'travel': return { ...b, title: name, destination: '', start: addDays(today(), 30), end: addDays(today(), 35), plan: [], packing: [], docs: [] } as Trip
    case 'pet': return { ...b, kind: 'vaccine', title: name, date: today(), nextDue: addDays(today(), 365) } as PetRecord
    case 'cycle': return { id: b.id, start: today() } as Period
    case 'step': { const p = parseQuick(text, seed.date as string | undefined); return { id: uid(), date: p.due ?? (seed.date as string | undefined) ?? today(), time: p.time, title: p.title } as PlanItem }
    default: return { ...b, module: 'inbox', title: name || url || '', url } as Note
  }
}
const newGroceryOf = (s: State, name: string): Grocery => (name ? newGrocery(s, name) : { ...base(s.me), title: '', category: 'other', done: false })
const lines = (x: string, by: State['me']) => x.split(/[,;\n]/).map((y) => y.trim()).filter(Boolean).map((text) => ({ id: uid(), text, by }))

/** Put a finished record in its place. */
function put(st: State, kind: AddKind, r: Rec, trip?: string) {
  switch (kind) {
    case 'tasks': st.tasks.unshift(r as Task); break
    case 'calendar': st.events.push(r as CalEvent); break
    case 'watch': st.watch.unshift(r as WatchItem); break
    case 'recipes': st.recipes.unshift(r as Recipe); break
    case 'wishlist': st.wishes.unshift(r as Wish); break
    case 'music': st.music.unshift(r as Track); break
    case 'step': st.trips.find((x) => x.id === trip)?.plan.push(r as PlanItem); break
    default: st.notes.unshift(r as Note)
  }
}

/** The record as it is saved now, whatever section it belongs to. */
function find(s: State, kind: RecordKind, id: string): Rec | undefined {
  const at = (list: Rec[]) => list.find((x) => x.id === id)
  switch (kind) {
    case 'tasks': return at(s.tasks)
    case 'groceries': return at(s.groceries)
    case 'calendar': return at(s.events)
    case 'budget': return at(s.expenses)
    case 'goal': return at(s.goals)
    case 'recurring': return at(s.recurring)
    case 'watch': return at(s.watch)
    case 'recipes': return at(s.recipes)
    case 'wishlist': return at(s.wishes)
    case 'music': return at(s.music)
    case 'travel': return at(s.trips)
    case 'pet': return at(s.petRecords)
    case 'cycle': return at(s.periods as Rec[])
    case 'step': return at(s.trips.flatMap((x) => x.plan))
    default: return at(s.notes)
  }
}

const kindName = (s: State, kind: AddKind, t: ReturnType<typeof useT>) =>
  kind === 'step' ? { emoji: '🗺️', title: t('addm.step') } : kind === 'note' ? { emoji: '💌', title: t('addm.note') } : kind === 'send' ? { emoji: '🎧', title: t('mu.send', { name: s.users[other(s.me)].name }) }
    : { emoji: moduleLabel(s, kind).emoji, title: moduleLabel(s, kind).title }

const KindIcon = ({ kind }: { kind: AddKind }) => (kind === 'step' ? <G e="🗺️" /> : kind === 'note' ? <G e="💌" /> : kind === 'send' ? <G e="🎧" /> : <ModIcon id={kind} />)

/** Lives over every screen: the + sheet, the form it leads to, and any record opened from the search or a toast. */
export default function AddHost() {
  const over = useOver()
  const [form, setForm] = useState<Form | null>(null)
  if (form) return <Editor key={form.rec.id} {...form} onClose={() => { said(form); setForm(null) }} />
  if (!over) return null
  if ('add' in over) return <AddSheet here={over.add} onForm={setForm} />
  const rec = find(getState(), over.kind, over.id)
  return rec ? <Editor key={over.id} kind={over.kind} rec={rec} text="" onClose={closeOver} /> : null

  /** Say where it went, but only if the form was really saved. */
  function said(f: Form) {
    if (find(getState(), f.kind, f.rec.id)) saidAdded(f.kind, f.rec.id)
  }
}

/** «🎬 Кино: Дюна ✓ · Открыть»: nobody is taken anywhere, but the record is one tap away. */
let label: (kind: AddKind, title: string) => { text: string; open: string } = () => ({ text: '', open: '' })
function saidAdded(kind: AddKind, id: string, title = find(getState(), kind, id)?.title ?? '') {
  const l = label(kind, title)
  toast(l.text, id && kind !== 'step' ? { label: l.open, onClick: () => openRecord(kind, id) } : undefined, 4000)
}

function AddSheet({ here, onForm }: { here: AddHere; onForm: (f: Form) => void }) {
  const t = useT()
  return <Sheet title={t('addm.title')} onClose={closeOver}><AddBody here={here} onForm={onForm} /></Sheet>
}

function AddBody({ here, onForm }: { here: AddHere; onForm: (f: Form) => void }) {
  const s = useApp()
  const t = useT()
  const shut = useShutSheet()
  const kinds = [...(here.kind === 'step' ? ['step' as const] : []), ...KINDS.filter((k) => (k === 'cycle' ? s.me === 'j' : true) && (k === here.kind || k === 'note' || k === 'send' || !s.modules[k as keyof State['modules']]?.hidden))]
  const own = here.kind && kinds.includes(here.kind) ? here.kind : undefined
  const [kind, setKind] = useState<AddKind>(own ?? 'tasks')
  const [text, setText] = useState('')
  const [into, setInto] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const once = useRef(false)
  label = (k, title) => { const l = kindName(s, k, t); return { text: `${l.emoji} ${l.title}${title ? `: ${title}` : ''} ✓`, open: t('open') } }

  const seed = kind === here.kind || !here.kind ? here.seed : undefined
  const url = linkIn(text), typed = text.trim()
  const rec = draft(s, kind, typed, seed)
  const lists = kind === 'lists' ? visible(s.notes, s.me).filter((n) => n.module === 'lists') : []
  const target = lists.find((x) => x.id === into)
  // A film or a recipe from a link and an event without a day are better finished in the form.
  const quick = !FORM_ONLY.includes(kind) && !!typed && !(url && (kind === 'watch' || kind === 'recipes')) && (kind !== 'calendar' || !!parseQuick(typed).due || !!seed?.date) && !!(rec.title || target || (kind === 'music' && url))
  const songs = useSongs(kind === 'music' && !url ? typed : '')

  const form = () => { haptic('select'); shut(() => onForm({ kind, rec, text: typed, trip: seed?.trip as string | undefined })) }
  const finish = (id: string, title?: string) => { haptic('done'); saidAdded(kind, id, title); shut() }
  const add = async () => {
    if (once.current) return
    if (!quick) { form(); return }
    once.current = true
    if (kind === 'groceries') { update((st) => addItems(st, typed)); finish('', typed) }
    else if (target) { update((st) => { const n = st.notes.find((x) => x.id === target.id); if (n) n.items = [...(n.items ?? []), ...lines(typed, st.me)] }); finish(target.id, `${target.title} ← ${typed}`) }
    else if (kind === 'music' && url) {
      const x = isMusicLink(url) ? await fromLink(s.me, url).catch(() => null) : null
      if (!x) { once.current = false; form(); return }
      update((st) => put(st, 'music', x)); finish(x.id, x.title)
    } else { update((st) => put(st, kind, rec, seed?.trip as string | undefined)); finish(rec.id, rec.title) }
  }
  const when = kind === 'tasks' ? (rec as Task).due && { d: (rec as Task).due!, time: (rec as Task).time } : (kind === 'calendar' || kind === 'step') && quick ? { d: (rec as CalEvent).date, time: (rec as CalEvent).time } : undefined
  const name = (k: AddKind) => t(`addm.${k}` as TKey)
  const chip = (k: AddKind) => (
    <button key={k} className={'chip' + (kind === k ? ' on' : '')} aria-pressed={kind === k}
      onClick={() => { haptic('select'); setKind(k); setInto(''); input.current?.focus({ preventScroll: true }) }}><KindIcon kind={k} /> {name(k)}</button>
  )
  const primary = quick ? t('add') : t('addm.next')
  return (
    <>
      <form className="quick lg add-field" onSubmit={(e) => { e.preventDefault(); add() }}>
        <span aria-hidden><KindIcon kind={kind} /></span>
        <input ref={input} data-autofocus value={text} onChange={(e) => setText(e.target.value)} placeholder={kind === 'lists' && target ? t('ls.addItems') : t(`addm.ph.${kind}` as TKey)} aria-label={name(kind)} enterKeyHint="done" />
        <button type="submit" className="plus" disabled={!typed} aria-label={primary}><Icon name={quick ? 'check' : 'fwd'} /></button>
      </form>
      {when && <div className="add-when"><G e="📅" /> {fmtDate(when.d, s.lang, { weekday: 'long', day: 'numeric', month: 'long' })}{when.time ? ` · ${when.time}` : ''}</div>}
      <div className="chips-wrap add-kinds" role="group" aria-label={t('addm.where')}>
        {here.extra && <button className="chip" onClick={() => { here.extra!.run(); shut() }}>{here.extra.emoji} {here.extra.label}</button>}
        {own && chip(own)}
        {kinds.filter((k) => k !== own).map(chip)}
      </div>
      {lists.length > 0 && <>
        <div className="section-header">{t('addm.which')}</div>
        <div className="chips-wrap add-kinds">
          <button className={'chip' + (!target ? ' on' : '')} aria-pressed={!target} onClick={() => setInto('')}>＋ {t('ls.new')}</button>
          {lists.map((n) => <button key={n.id} className={'chip' + (target === n ? ' on' : '')} aria-pressed={target === n} onClick={() => { haptic('select'); setInto(n.id) }}>{n.emoji ?? '📝'} {n.title}</button>)}
        </div>
      </>}
      <div className="wide-btn add-go"><button onClick={add}>{primary}</button></div>
      {quick && kind !== 'groceries' && !target && <div className="wide-btn soft add-more"><button onClick={form}>{t('addm.more')}</button></div>}
      {songs.length > 0 && <Section header={t('results')}>{songs.map((x) => <Row key={x.id} left={<Cover track={x} size={44} radius={10} />} title={x.title} sub={x.artist} onClick={() => { if (once.current) return; once.current = true; update((st) => put(st, 'music', x)); finish(x.id, x.title) }} />)}</Section>}
    </>
  )
}

/** Songs for the words typed so far; only the latest answer counts. */
function useSongs(q: string) {
  const [found, setFound] = useState<Track[]>([])
  useEffect(() => {
    if (q.length < 2) { setFound([]); return }
    let on = true
    const id = setTimeout(() => { searchSongs(q).then((r) => { if (on) setFound(r.slice(0, 5).map((x) => fromItunes(getState().me, x))) }).catch(() => { if (on) setFound([]) }) }, 350)
    return () => { on = false; clearTimeout(id) }
  }, [q])
  return found
}

/** Every section's own form, for a new record or one that is already there. */
function Editor({ kind, rec, text, trip, onClose }: Omit<Form, 'kind'> & { kind: RecordKind; onClose: () => void }): ReactNode {
  const s = useApp()
  const [cook, setCook] = useState<Recipe | null>(null)
  const [send, setSend] = useState<Track | null>(null)
  if (cook) return <CookMode recipe={cook} onClose={onClose} />
  if (send) return <SendSheet start={send} onClose={onClose} />
  const plan = kind === 'step' ? s.trips.find((x) => x.id === trip) : undefined
  switch (kind) {
    case 'tasks': return <TaskEditor task={rec as Task} onClose={onClose} />
    case 'groceries': return <GroceryEditor item={rec as Grocery} onClose={onClose} />
    case 'calendar': return <EventEditor event={rec as CalEvent} onClose={onClose} />
    case 'budget': return <ExpenseEditor expense={rec as Expense} onClose={onClose} />
    case 'goal': return <GoalSheet goal={rec as Goal} onClose={onClose} />
    case 'recurring': return <RecurringSheet rec={rec as Recurring} onClose={onClose} />
    case 'watch': return <WatchEditor item={rec as WatchItem} onClose={onClose} />
    case 'recipes': return <RecipeEditor recipe={rec as Recipe} onClose={onClose} onCook={setCook} />
    case 'wishlist': return <WishEditor wish={rec as Wish} onClose={onClose} />
    case 'dates': return <PlaceEditor place={rec as Note} onClose={onClose} />
    case 'lists': return <ListSheet list={rec as Note} onClose={onClose} />
    case 'music': return s.music.some((x) => x.id === rec.id) ? <TrackSheet track={rec as Track} onClose={onClose} onSend={setSend} /> : <ManualSheet track={rec as Track} onClose={onClose} />
    case 'send': return <SendSheet ask={text} onClose={onClose} />
    case 'note': return <NoteComposer start={text} onClose={onClose} />
    case 'travel': return <TripEditor trip={rec as Trip} onClose={onClose} />
    case 'pet': return <RecordEditor rec={rec as PetRecord} onClose={onClose} />
    case 'cycle': return <PeriodSheet period={rec as unknown as Period} onClose={onClose} />
    case 'step': return plan ? <PlanSheet trip={plan} item={rec as PlanItem} onClose={onClose} /> : null
    default: return <LaterEditor note={rec as Note} onClose={onClose} />
  }
}
