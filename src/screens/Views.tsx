import { useEffect, useState, type CSSProperties } from 'react'
import { G, CatIcon } from '../icons'
import { getState, update, useApp } from '../store'
import { useT } from '../i18n'
import { Check, Em, Empty, Icon, Marks, Section, Sheet, Swipe, celebrate, haptic, offerUndo, toast } from '../ui'
import { catTitle } from '../lib/cats'
import { today } from '../lib/date'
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
  const [basket, setBasket] = useState(false)
  // The basket is today's shopping; what was bought before waits in it separately and does not count.
  const now = bought.filter(boughtToday), all = todo.length + now.length
  const cats = s.groceryCats.filter((c) => !c.hidden)
  if (!all && !bought.length) return <Empty emoji="🛒" text={t('empty')} />
  return (
    <>
      <button className="shop-top" onClick={() => { haptic('select'); setBasket(true) }} aria-label={`${t('vw.shop.basket')}: ${now.length}. ${t('vw.shop.look')}`}>
        <span className="shop-basket" aria-hidden><G e="🧺" /></span>
        <span className="shop-count">
          <b>{todo.length || !now.length ? t('vw.shop.left', { n: now.length, all }) : t('vw.shop.done')}</b>
          <small>{t('vw.shop.look')}</small>
          <span className="progress"><i style={{ width: `${all ? (now.length / all) * 100 : 0}%`, '--c': 'var(--green)' } as CSSProperties} /></span>
        </span>
        <Icon name="fwd" />
      </button>
      {cats.map((c) => {
        const items = todo.filter((g) => catOf(g) === c.id)
        return items.length > 0 && (
          <div key={c.id} className="section shop-cat">
            <div className="shop-label"><CatIcon kind="grocery" id={c.id} /> {catTitle(s, 'grocery', c.id)}</div>
            <div className="list">{items.map((g) => <Swipe key={g.id} onDelete={() => remove(g.id)} onComplete={() => toggle(g.id)}><ShopRow g={g} toggle={toggle} onEdit={onEdit} /></Swipe>)}</div>
          </div>
        )
      })}
      {now.length > 0 && !s.prefs.groceryHideBought && (
        <div className="section shop-cat">
          <div className="shop-label"><G e="🧺" /> {t('vw.shop.basket')}</div>
          <div className="list">{now.map((g) => <Swipe key={g.id} onDelete={() => remove(g.id)}><ShopRow g={g} toggle={toggle} onEdit={onEdit} /></Swipe>)}</div>
        </div>
      )}
      {basket && <BasketSheet todo={todo} bought={bought} toggle={toggle} remove={remove} onEdit={onEdit} onClose={() => setBasket(false)} />}
    </>
  )
}
const boughtToday = (g: Grocery) => g.doneAt === today()

/** What is already in the basket: look, take something out, or empty it after the shop. */
function BasketSheet({ todo, bought, toggle, remove, onEdit, onClose }: Omit<GroProps, 'catOf'> & { onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const now = bought.filter(boughtToday), before = bought.filter((g) => !boughtToday(g))
  const rows = (list: Grocery[]) => list.map((g) => <Swipe key={g.id} onDelete={() => remove(g.id)}><ShopRow g={g} toggle={toggle} onEdit={onEdit} /></Swipe>)
  const clear = () => {
    const prev = getState(), ids = new Set(bought.map((g) => g.id))
    haptic('delete')
    update((st) => { st.groceries = st.groceries.filter((g) => !ids.has(g.id)) })
    offerUndo(prev)
  }
  const back = () => {
    const ids = now.map((g) => [g.id, g.doneAt] as const)
    haptic('select')
    update((st) => { for (const g of st.groceries) if (ids.some(([id]) => id === g.id)) { g.done = false; g.doneAt = undefined } })
    toast(t('vw.shop.backDone'), { label: t('undo'), onClick: () => update((st) => { for (const [id, at] of ids) { const g = st.groceries.find((x) => x.id === id); if (g) { g.done = true; g.doneAt = at } } }) }, 4500)
  }
  return (
    <Sheet title={`🧺 ${t('vw.shop.basket')} · ${now.length}`} onClose={onClose}>
      {!bought.length && <Empty emoji="🧺" text={t('vw.shop.none')} />}
      {now.length > 0 && <Section header={t('vw.shop.now')} footer={t('vw.shop.takeOut')}>{rows(now)}</Section>}
      {before.length > 0 && <Section header={`${t('vw.shop.before')} · ${before.length}`} footer={now.length ? undefined : t('vw.shop.takeOut')}>{rows(before)}</Section>}
      {todo.length > 0 && now.length > 0 && <div className="section-footer basket-left">{t('vw.shop.still', { n: todo.length })}</div>}
      {bought.length > 0 && (
        <Section>
          {now.length > 1 && <button className="row tap accent" onClick={back}>↩︎ {t('vw.shop.back')}</button>}
          <button className="row tap" onClick={() => { haptic('select'); update((st) => { st.prefs.groceryHideBought = !st.prefs.groceryHideBought }) }}>{s.prefs.groceryHideBought ? `👁️ ${t('vw.shop.showBelow')}` : `🙈 ${t('vw.shop.hideBelow')}`}</button>
          <button className="row tap destructive" onClick={clear}><G e="🧹" /> {t('clearBought')}</button>
        </Section>
      )}
    </Sheet>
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
