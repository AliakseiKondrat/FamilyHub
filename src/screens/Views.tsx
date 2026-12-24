import { useEffect, type CSSProperties } from 'react'
import { useApp } from '../store'
import { useT } from '../i18n'
import { Check, Em, Empty, Marks, Swipe, celebrate, haptic } from '../ui'
import { catEmoji, catTitle } from '../lib/cats'
import { termOf } from '../lib/terms'
import type { LineItem } from '../lib/views'
import type { Grocery } from '../types'
import { MascotFace, useVoice } from './Voice'

/* ---------- Groceries: the list as you need it in the shop ---------- */
interface GroProps { todo: Grocery[]; bought: Grocery[]; catOf: (g: Grocery) => string; toggle: (id: string) => void; remove: (id: string) => void; onEdit: (g: Grocery) => void }

/** Big rows in the order of the shelves, the whole row ticks, the screen stays on. */
export function ShopView({ todo, bought, catOf, toggle, remove, onEdit }: GroProps) {
  const s = useApp()
  const t = useT()
  useEffect(() => {
    let lock: { release: () => Promise<void> } | undefined, gone = false
    const nav = navigator as Navigator & { wakeLock?: { request: (k: 'screen') => Promise<{ release: () => Promise<void> }> } }
    const ask = () => { if (!document.hidden) nav.wakeLock?.request('screen').then((l) => { if (gone) l.release().catch(() => {}); else lock = l }).catch(() => {}) }
    ask()
    // The phone drops the lock whenever the app goes to the background.
    document.addEventListener('visibilitychange', ask)
    return () => { gone = true; document.removeEventListener('visibilitychange', ask); lock?.release().catch(() => {}) }
  }, [])
  const all = todo.length + bought.length
  const cats = s.groceryCats.filter((c) => !c.hidden)
  if (!all) return <Empty emoji="🛒" text={t('empty')} />
  return (
    <>
      <div className="shop-top" role="status">
        <b>{todo.length ? t('vw.shop.left', { n: bought.length, all }) : t('vw.shop.done')}</b>
        <span className="progress"><i style={{ width: `${(bought.length / all) * 100}%`, '--c': 'var(--green)' } as CSSProperties} /></span>
      </div>
      {cats.map((c) => {
        const items = todo.filter((g) => catOf(g) === c.id)
        return items.length > 0 && (
          <div key={c.id} className="section shop-cat">
            <div className="shop-label">{catEmoji(s, 'grocery', c.id)} {catTitle(s, 'grocery', c.id)}</div>
            <div className="list">{items.map((g) => <Swipe key={g.id} onDelete={() => remove(g.id)}><ShopRow g={g} toggle={toggle} onEdit={onEdit} /></Swipe>)}</div>
          </div>
        )
      })}
      {bought.length > 0 && !s.prefs.groceryHideBought && (
        <div className="section shop-cat">
          <div className="shop-label">🧺 {t('vw.shop.basket')}</div>
          <div className="list">{bought.map((g) => <Swipe key={g.id} onDelete={() => remove(g.id)}><ShopRow g={g} toggle={toggle} onEdit={onEdit} /></Swipe>)}</div>
        </div>
      )}
    </>
  )
}
function ShopRow({ g, toggle, onEdit }: { g: Grocery; toggle: (id: string) => void; onEdit: (g: Grocery) => void }) {
  const s = useApp()
  const t = useT()
  const term = termOf(s.terms, g.title)
  const tick = (el: HTMLElement) => { if (g.done) haptic('select'); else celebrate(el.querySelector<HTMLElement>('.shop-tick') ?? el); toggle(g.id) }
  return (
    <div className={'shop-row' + (g.done ? ' done' : '')}>
      <button className="shop-main" aria-pressed={g.done} onClick={(e) => tick(e.currentTarget)}>
        <span className="shop-tick" aria-hidden>{g.done ? '✓' : ''}</span>
        <span className="shop-name"><Em x={term && g.emoji === undefined ? { title: term.meaning } : g} />{g.done ? <s>{g.title}</s> : g.title} <Marks x={g} />{term && !g.done && <small>{term.meaning}</small>}</span>
      </button>
      <button className="shop-more" aria-label={`${t('edit')}: ${g.title}`} onClick={() => onEdit(g)}>⋯</button>
    </div>
  )
}


/* ---------- Today: two blocks for busy days, «one thing» and «the day by the clock» ---------- */
interface DayProps { line: LineItem[]; main?: LineItem; now: string; open: (x: LineItem) => void; tick: (x: LineItem) => void }
const titleOf = (x: LineItem, busy: string) => (x.event?.busy ? busy : (x.event ?? x.task)!.title)

export function FocusCard({ main, open, tick }: DayProps) {
  const t = useT()
  const v = useVoice()
  return (
    <div className="focus-card">
      <div className="focus-top">
        {v && <MascotFace size={46} />}
        <span className="focus-kind">{!main ? t('vw.focus.free') : main.kind === 'late' ? t('vw.focus.late') : main.at ? `${t('vw.focus.next')} · ${main.at}` : t('vw.focus.any')}</span>
      </div>
      <button className="focus-title" disabled={!main} onClick={() => main && open(main)}>{main ? <><Em x={(main.event ?? main.task)!} />{titleOf(main, t('busy'))}</> : t('vw.focus.freeText')}</button>
      {main?.task && <button className="focus-do" onClick={(e) => { celebrate(e.currentTarget, 'reward'); tick(main) }}>✓ {t('vw.focus.do')}</button>}
      {main?.event && <button className="focus-do quiet" onClick={() => open(main)}>{t('vw.focus.open')}</button>}
    </div>
  )
}

export function DayLine({ line, now, open, tick }: DayProps) {
  const t = useT()
  const timed = line.filter((x) => x.kind !== 'late' && x.at), any = line.filter((x) => x.kind !== 'late' && !x.at)
  const at = timed.findIndex((x) => x.at! > now)
  const nowMark = <li className="tl-now" key="now"><span>{now}</span><i /></li>
  const dot = (x: LineItem) => (
    <li key={x.id} className={'tl-item ' + x.kind + (x.past ? ' past' : '')}>
      <span className="tl-time">{x.at ?? ''}</span>
      <div className="tl-card">
        {x.task && <Check on={false} onChange={() => tick(x)} />}
        <button onClick={() => open(x)}><Em x={(x.event ?? x.task)!} />{titleOf(x, t('busy'))}{x.event?.endTime && <small>→ {x.event.endTime}</small>}</button>
      </div>
    </li>
  )
  return (
    <div className="tl-block">
      <div className="section-header"><span>{t('vw.line.day')}</span></div>
      <ul className="tl">
        {timed.map((x, i) => (i === at ? [nowMark, dot(x)] : dot(x)))}
        {at < 0 && nowMark}
        {any.map(dot)}
      </ul>
    </div>
  )
}
