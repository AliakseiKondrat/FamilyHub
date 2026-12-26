import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ModIcon, G } from '../icons'
import { getState, update, useApp, visible } from '../store'
import { moduleLabel, useT, type TKey } from '../i18n'
import { ALL_MODULES, ALL_STATS, defaultPrefs } from '../defaults'
import { Sheet, haptic, toast } from '../ui'
import { diffDays, fmtMoney, today } from '../lib/date'
import { cycleDay } from '../lib/cycle'
import { useLift } from '../lib/lift'
import { ms } from '../lib/feel'
import type { ModuleId, State, TodayBlock, TodayStat } from '../types'
import { currencyOf, monthSpending } from './Budget'
import { dayAgenda } from './Calendar'
import { laterNotes } from './Later'
import { useGame } from './Us'
import { useTogether } from './UsHub'

/*
 * Today is set up the way a phone's home screen is: hold anything and carry it. What it consists of, block by block,
 * what each number in the header means, and the setup mode itself live here; the content of the blocks is in Today.
 */

export const BLOCK_LABEL: Record<TodayBlock, { emoji: string; key: TKey }> = {
  ritual: { emoji: '🔥', key: 'block.ritual' }, thought: { emoji: '💗', key: 'block.thought' },
  events: { emoji: '📅', key: 'todayEvents' }, tasks: { emoji: '✅', key: 'todayTasks' }, trip: { emoji: '✈️', key: 'mod.travel' },
  budget: { emoji: '💰', key: 'mod.budget' }, pet: { emoji: '🐶', key: 'mod.pet' }, music: { emoji: '🎧', key: 'mod.music' },
  memories: { emoji: '📸', key: 'onThisDay' }, dateIdea: { emoji: '💕', key: 'dateIdea' }, tomorrow: { emoji: '📆', key: 'tomorrow' },
  groceries: { emoji: '🛒', key: 'mod.groceries' }, dinner: { emoji: '🍽️', key: 'block.dinner' }, watch: { emoji: '🍿', key: 'block.watch' },
  inbox: { emoji: '⏳', key: 'mod.inbox' }, focus: { emoji: '☝️', key: 'block.focus' }, line: { emoji: '🧵', key: 'vw.line.day' },
}

export interface Stat { id: TodayStat; value: string; label: string; to?: ModuleId }
/** The numbers of the header, alive: what they show right now and where a tap leads. */
export function useStats(): (id: TodayStat) => Stat {
  const s = useApp()
  const t = useT()
  const { p } = useGame()
  const together = useTogether(s)
  const d = today()
  const make = (id: TodayStat): Omit<Stat, 'id'> => {
    switch (id) {
      case 'events': return { value: String(dayAgenda(s, d).events.length), label: t('todayEvents'), to: 'calendar' }
      case 'tasks': return { value: String(visible(s.tasks, s.me).filter((k) => !k.done && k.due && k.due <= d).length), label: t('todayTasks'), to: 'tasks' }
      case 'groceries': return { value: String(visible(s.groceries, s.me).filter((g) => !g.done).length), label: moduleLabel(s, 'groceries').title, to: 'groceries' }
      case 'spent': return { value: fmtMoney(Math.round(monthSpending(s, d.slice(0, 7)).spent), currencyOf(s), s.lang), label: t('st.spent'), to: 'budget' }
      case 'trip': {
        const tr = visible(s.trips, s.me).filter((x) => x.end >= d).sort((a, b) => a.start.localeCompare(b.start))[0]
        return { value: tr ? String(Math.max(0, diffDays(tr.start, d))) : '—', label: tr ? t('st.trip', { place: tr.title }) : t('st.noTrip'), to: 'travel' }
      }
      case 'together': return { value: together ? together.toLocaleString() : '—', label: t('st.together'), to: 'couple' }
      case 'flame': return { value: `🔥 ${p.streak}`, label: t('st.flame'), to: 'us' }
      case 'level': return { value: String(p.level), label: t('st.level'), to: 'us' }
      case 'pet': {
        const r = visible(s.petRecords, s.me).filter((x) => x.nextDue && x.nextDue >= d).sort((a, b) => a.nextDue!.localeCompare(b.nextDue!))[0]
        return { value: r ? String(diffDays(r.nextDue!, d)) : '—', label: r ? t('st.pet', { x: r.title }) : t('st.noPet'), to: 'pet' }
      }
      case 'inbox': return { value: String(laterNotes(s).length), label: moduleLabel(s, 'inbox').title, to: 'inbox' }
      case 'watch': return { value: String(visible(s.watch, s.me).filter((w) => w.status !== 'done').length), label: t('more.u.watch'), to: 'watch' }
      case 'cycle': return { value: String(cycleDay(s) ?? '—'), label: t('st.cycle'), to: 'cycle' }
    }
  }
  return (id) => ({ id, ...make(id) })
}
/** The cycle day is Julia's own business. */
export const statChoices = (s: State) => ALL_STATS.filter((x) => (x !== 'cycle' || s.me === 'j') && (s.game.enabled || (x !== 'flame' && x !== 'level')))
/** Shortcuts never repeat what the tab bar already offers. */
export const actionChoices = (s: State) => ALL_MODULES.filter((m) => m !== 'today' && !s.prefs.tabs.includes(m) && !s.modules[m]?.hidden && (m !== 'cycle' || s.me === 'j'))

/** Put `x` into slot `i`; if it already sits in another slot, the two change places. */
export function place<T>(list: T[], i: number, x: T): T[] {
  const next = [...list], at = next.indexOf(x)
  if (at >= 0 && at !== i) next[at] = next[i]
  next[i] = x
  return next.filter((v) => v !== undefined)
}

/** What a slot can hold: everything there is, with its live value; the current one framed, taken ones numbered. */
export function TilePicker({ slot, kind, onClose }: { slot: number; kind: 'stat' | 'action'; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const stat = useStats()
  const actions = s.prefs.todayActions.filter((m) => actionChoices(s).includes(m)).slice(0, 4)
  const cur: string[] = kind === 'stat' ? s.prefs.todayStats : actions
  const items = kind === 'stat'
    ? statChoices(s).map((id) => { const x = stat(id); return { id: id as string, big: x.value, label: x.label } })
    : actionChoices(s).map((m) => { const l = moduleLabel(s, m); return { id: m as string, big: <ModIcon id={m} />, label: l.title } })
  const pick = (id: string) => {
    haptic('select')
    update((st) => {
      if (kind === 'stat') st.prefs = { ...st.prefs, todayStats: place(st.prefs.todayStats, slot, id as TodayStat) }
      else st.prefs = { ...st.prefs, todayActions: place(actions, slot, id as ModuleId) }
    })
    onClose()
  }
  return (
    <Sheet title={t('setup.pick')} onClose={onClose}>
      <div className="pick-grid">
        {items.map((x) => {
          const at = cur.indexOf(x.id)
          return (
            <button key={x.id} className={'pick-tile' + (at === slot ? ' on' : '')} aria-pressed={at === slot} onClick={() => pick(x.id)}>
              {at >= 0 && at !== slot && <i>{at + 1}</i>}
              <b>{x.big}</b><span>{x.label}</span>
            </button>
          )
        })}
      </div>
      <div className="section-footer" style={{ margin: '0 24px 16px' }}>{t('setup.pickHint')}</div>
      {kind === 'action' && cur[slot] && (
        <div className="section"><div className="list"><button className="row tap accent" onClick={() => {
          haptic('delete')
          update((st) => { st.prefs = { ...st.prefs, todayActions: actions.filter((_, i) => i !== slot) } })
          onClose()
        }}>{t('setup.empty')}</button></div></div>
      )}
    </Sheet>
  )
}

export function resetToday() {
  const s = getState(), was = s.prefs, d = defaultPrefs()
  update((st) => { st.prefs = { ...st.prefs, todayBlocks: d.todayBlocks, todayStats: d.todayStats, todayActions: d.todayActions } })
  haptic('delete')
  return () => update((st) => { st.prefs = { ...st.prefs, todayBlocks: was.todayBlocks, todayStats: was.todayStats, todayActions: was.todayActions } })
}

/**
 * The blocks of Today. Normally just their content; after a long press every block gets a frame, a − or + on its
 * corner and can be carried up and down while the others make room.
 */
export function BlockBoard({ editing, setEditing, render }: { editing: boolean; setEditing: (v: boolean) => void; render: (id: TodayBlock) => ReactNode }) {
  const s = useApp()
  const t = useT()
  const list = useRef<HTMLDivElement | null>(null)
  // The whole screen: numbers and shortcuts in the header are carried too.
  const root = useRef<HTMLElement | null>(null)
  const blocks = s.prefs.todayBlocks
  // While something is carried the order lives here; it is saved when the finger lets go.
  const [order, setOrder] = useState<TodayBlock[] | null>(null)
  const live = useRef<TodayBlock[] | null>(null)
  const ids = order ?? blocks.map((b) => b.id)
  const isOn = (id: TodayBlock) => blocks.find((b) => b.id === id)?.on ?? false

  const els = () => [...(list.current?.querySelectorAll<HTMLElement>(':scope > .tblock') ?? [])]
  const before = useRef<Map<string, number>>(new Map())
  const remember = () => { before.current = new Map(els().map((e) => [e.dataset.id!, e.offsetTop])) }
  const save = (next: TodayBlock[]) => update((st) => {
    const on = new Map(st.prefs.todayBlocks.map((b) => [b.id, b.on]))
    st.prefs = { ...st.prefs, todayBlocks: next.map((id) => ({ id, on: on.get(id) ?? false })) }
  })
  // The others glide to their new places.
  useLayoutEffect(() => {
    const old = before.current
    before.current = new Map()
    if (!old.size || document.documentElement.dataset.motion === 'reduce') return
    for (const e of els()) {
      const dy = (old.get(e.dataset.id!) ?? e.offsetTop) - e.offsetTop
      if (dy) e.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: ms(220), easing: 'cubic-bezier(.2,.8,.2,1)' })
    }
  })

  // Entering the setup mode changes every height: keep the held block under the finger.
  const hold = useRef<{ el: HTMLElement; top: number } | null>(null)
  useLayoutEffect(() => {
    const h = hold.current
    hold.current = null
    const sc = h?.el.closest<HTMLElement>('.screen')
    if (h && sc) sc.scrollTop += h.el.getBoundingClientRect().top - h.top
  }, [editing])

  const tileUnder = (el: HTMLElement, x: number, y: number) => document.elementsFromPoint(x, y).map((e) => (e as HTMLElement).closest<HTMLElement>('.ttile'))
    .find((e) => e && e !== el && !e.classList.contains('lift-ghost') && e.dataset.kind === el.dataset.kind)
  const mark = (el?: HTMLElement | null) => {
    const was = root.current?.querySelector('.ttile.over')
    if (was === (el ?? null)) return
    was?.classList.remove('over')
    if (el) { el.classList.add('over'); haptic('select') }
  }
  useLift(root, '.tblock, .ttile', {
    quick: editing,
    start: (el) => {
      if (!editing) { hold.current = { el, top: el.getBoundingClientRect().top }; setEditing(true); toast(t('setup.hint'), undefined, 4000) }
      if (el.classList.contains('tblock')) { live.current = blocks.map((b) => b.id); setOrder(live.current) }
    },
    move: (el, x, y) => {
      if (el.classList.contains('ttile')) { mark(tileUnder(el, x, y)); return }
      const cur = live.current, id = el.dataset.id as TodayBlock
      if (!cur || !list.current) return
      const top = list.current.getBoundingClientRect().top, zoom = list.current.getBoundingClientRect().height / Math.max(1, list.current.offsetHeight)
      const base = list.current.offsetTop
      // Places are counted from the layout, not from where a gliding block happens to be drawn.
      const others = els().filter((e) => e !== el)
      let at = others.findIndex((e) => y < top + (e.offsetTop - base + e.offsetHeight / 2) * zoom)
      if (at < 0) at = others.length
      const next = others.map((e) => e.dataset.id as TodayBlock)
      next.splice(at, 0, id)
      if (next.join() === cur.join()) return
      remember(); haptic('select')
      live.current = next; setOrder(next)
    },
    drop: (el, x, y) => {
      if (el.classList.contains('ttile')) {
        const to = tileUnder(el, x, y)
        mark(null)
        if (!to) return
        const i = Number(el.dataset.i), j = Number(to.dataset.i)
        update((st) => {
          const swap = <T,>(l: T[]) => { const n = [...l]; if (n[i] === undefined || n[j] === undefined) return l; [n[i], n[j]] = [n[j], n[i]]; return n }
          st.prefs = el.dataset.kind === 'stat' ? { ...st.prefs, todayStats: swap(st.prefs.todayStats) }
            : { ...st.prefs, todayActions: swap(st.prefs.todayActions.filter((m) => actionChoices(st).includes(m)).slice(0, 4)) }
        })
        haptic('done')
        return
      }
      if (live.current && live.current.join() !== blocks.map((b) => b.id).join()) { save(live.current); haptic('done') }
      live.current = null; setOrder(null)
    },
    cancel: () => { mark(null); live.current = null; setOrder(null) },
  })

  const step = (id: TodayBlock, dir: -1 | 1) => {
    const all = blocks.map((b) => b.id), i = all.indexOf(id), j = i + dir
    if (j < 0 || j >= all.length) return
    remember(); [all[i], all[j]] = [all[j], all[i]]; save(all); haptic('select')
  }
  const toggle = (id: TodayBlock) => {
    haptic(isOn(id) ? 'delete' : 'done')
    update((st) => { st.prefs = { ...st.prefs, todayBlocks: st.prefs.todayBlocks.map((b) => (b.id === id ? { ...b, on: !b.on } : b)) } })
  }

  useEffect(() => {
    const screen = root.current
    if (!screen || !editing) return
    screen.dataset.arranging = ''
    return () => { delete screen.dataset.arranging }
  }, [editing])
  return (
    <div className={'tblocks' + (editing ? ' editing' : '')} ref={(el) => { list.current = el; root.current = el?.closest<HTMLElement>('.screen') ?? null }}>
      {ids.map((id) => {
        const on = isOn(id)
        if (!editing && !on) return null
        const body = render(id)
        if (!editing && !body) return null
        const l = BLOCK_LABEL[id], name = t(l.key)
        // The same elements in both modes: a touch dies with the element it started on.
        return (
          <div key={id} data-id={id} className={'tblock' + (on ? '' : ' off')}
            {...(editing ? { tabIndex: 0, role: 'group', 'aria-label': `${name}. ${t('setup.keys')}` } : {})}
            onKeyDown={!editing ? undefined : (e) => {
              if (e.target !== e.currentTarget) return
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); step(id, e.key === 'ArrowUp' ? -1 : 1) }
            }}>
            {editing && <div className="tb-name"><span><G e={l.emoji} /> {name}</span>{!on ? <small>{t('setup.off')}</small> : !body && <small>{t('setup.nothing')}</small>}</div>}
            <div className="tb-body" {...(editing ? { inert: '' } : {})}>{on && body}</div>
            {editing && <button className={'tb-btn' + (on ? '' : ' plus')} data-nolift aria-label={`${t(on ? 'setup.hide' : 'setup.show')}: ${name}`} onClick={() => toggle(id)}>{on ? '−' : '+'}</button>}
          </div>
        )
      })}
    </div>
  )
}
