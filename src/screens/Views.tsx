import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { update, useApp } from '../store'
import { useT, type TKey } from '../i18n'
import { Check, Em, Empty, Marks, Row, Section, Sheet, celebrate, haptic } from '../ui'
import { catEmoji, catTitle } from '../lib/cats'
import { recordEmoji } from '../lib/emoji'
import { ms } from '../lib/feel'
import { VIEWS, viewOf, type LineItem, type ViewScreen } from '../lib/views'
import type { Grocery, WatchItem } from '../types'
import { CoverBox } from '../cover'
import { MascotFace, useVoice } from './Voice'

/* ---------- choosing how a screen works ---------- */
export function ViewButton({ screen, row }: { screen: ViewScreen; row?: boolean }) {
  const s = useApp()
  const t = useT()
  const [open, setOpen] = useState(false)
  const cur = viewOf(s, screen)
  const name = (v: string) => t(`vw.${screen}.${v}` as TKey)
  return (
    <>
      {row ? (
        <Section className="compact"><Row icon="🎛️" title={t('vw.title')} detail={name(cur)} chevron onClick={() => setOpen(true)} /></Section>
      ) : (
        <button className="glass-btn lg" onClick={() => setOpen(true)} aria-label={t('vw.title')}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.6" /><circle cx="8" cy="17" r="2.6" /></svg>
        </button>
      )}
      {open && (
        <Sheet title={t('vw.title')} onClose={() => setOpen(false)}>
          <div className="vw-list" role="radiogroup">
            {VIEWS[screen].map((v) => (
              <button key={v} role="radio" aria-checked={v === cur} className={'vw-pick' + (v === cur ? ' on' : '')}
                onClick={() => { haptic('select'); update((st) => { st.prefs.views = { ...st.prefs.views, [screen]: v } }); setTimeout(() => setOpen(false), ms(220)) }}>
                <strong>{name(v)}</strong>
                <span>{t(`vw.${screen}.${v}Sub` as TKey)}</span>
              </button>
            ))}
          </div>
          <div className="section-footer" style={{ margin: '0 24px 20px' }}>{t('vw.note')}</div>
        </Sheet>
      )}
    </>
  )
}

/** Hold to open, tap to tick: used where the whole tile is the button. */
function useHold(onHold: () => void, onTap: (el: HTMLElement) => void) {
  const id = useRef<ReturnType<typeof setTimeout>>()
  const held = useRef(false)
  useEffect(() => () => clearTimeout(id.current), [])
  return {
    onPointerDown: () => { held.current = false; clearTimeout(id.current); id.current = setTimeout(() => { held.current = true; haptic('long'); onHold() }, 480) },
    onPointerUp: () => clearTimeout(id.current), onPointerCancel: () => clearTimeout(id.current), onPointerLeave: () => clearTimeout(id.current),
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    onClick: (e: { currentTarget: HTMLElement }) => { if (!held.current) onTap(e.currentTarget) },
  }
}

/* ---------- Groceries: «in the shop» and «tiles» ---------- */
interface GroProps { todo: Grocery[]; bought: Grocery[]; catOf: (g: Grocery) => string; toggle: (id: string) => void; onEdit: (g: Grocery) => void }

/** Big rows in the order of the shelves, the whole row ticks, the screen stays on. */
export function ShopView({ todo, bought, catOf, toggle, onEdit }: GroProps) {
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
            <div className="list">{items.map((g) => <ShopRow key={g.id} g={g} toggle={toggle} onEdit={onEdit} />)}</div>
          </div>
        )
      })}
      {bought.length > 0 && !s.prefs.groceryHideBought && (
        <div className="section shop-cat">
          <div className="shop-label">🧺 {t('vw.shop.basket')}</div>
          <div className="list">{bought.map((g) => <ShopRow key={g.id} g={g} toggle={toggle} onEdit={onEdit} />)}</div>
        </div>
      )}
    </>
  )
}
function ShopRow({ g, toggle, onEdit }: { g: Grocery; toggle: (id: string) => void; onEdit: (g: Grocery) => void }) {
  const t = useT()
  const tick = (el: HTMLElement) => { if (g.done) haptic('select'); else celebrate(el.querySelector<HTMLElement>('.shop-tick') ?? el); toggle(g.id) }
  return (
    <div className={'shop-row' + (g.done ? ' done' : '')}>
      <button className="shop-main" aria-pressed={g.done} onClick={(e) => tick(e.currentTarget)}>
        <span className="shop-tick" aria-hidden>{g.done ? '✓' : ''}</span>
        <span className="shop-name"><Em x={g} />{g.done ? <s>{g.title}</s> : g.title} <Marks x={g} /></span>
      </button>
      <button className="shop-more" aria-label={`${t('edit')}: ${g.title}`} onClick={() => onEdit(g)}>⋯</button>
    </div>
  )
}

/** A wall of pictures: what to buy on top, what the two of you usually buy below. */
export function TilesView({ todo, bought, catOf, toggle, onEdit }: GroProps) {
  const t = useT()
  if (!todo.length && !bought.length) return <Empty emoji="🛒" text={t('empty')} />
  return (
    <>
      <div className="section-header tiles-h"><span>{t('vw.tiles.buy')}{todo.length ? ` · ${todo.length}` : ''}</span></div>
      {todo.length > 0 ? <div className="tiles">{todo.map((g) => <Tile key={g.id} g={g} on cat={catOf(g)} toggle={toggle} onEdit={onEdit} />)}</div>
        : <div className="section-footer" style={{ margin: '0 24px 14px' }}>{t('vw.shop.done')}</div>}
      {bought.length > 0 && <>
        <div className="section-header tiles-h"><span>{t('vw.tiles.usual')}</span></div>
        <div className="tiles">{bought.map((g) => <Tile key={g.id} g={g} cat={catOf(g)} toggle={toggle} onEdit={onEdit} />)}</div>
      </>}
      <div className="section-footer" style={{ margin: '4px 24px 20px' }}>{t('vw.tiles.hint')}</div>
    </>
  )
}
function Tile({ g, on, cat, toggle, onEdit }: { g: Grocery; on?: boolean; cat: string; toggle: (id: string) => void; onEdit: (g: Grocery) => void }) {
  const s = useApp()
  const hold = useHold(() => onEdit(g), (el) => { if (on) celebrate(el); else haptic('select'); toggle(g.id) })
  return (
    <button className={'tile' + (on ? ' on' : '')} aria-pressed={!on} {...hold}>
      <span className="tile-e">{recordEmoji(g) ?? catEmoji(s, 'grocery', cat)}</span>
      <span className="tile-t">{g.title}</span>
    </button>
  )
}

/* ---------- Watch: «card for tonight» and «shelves» ---------- */
interface WatchProps { all: WatchItem[]; ep: (w: WatchItem) => string; kindEmoji: Record<string, string>; onEdit: (w: WatchItem) => void; start: (w: WatchItem) => void; next: (w: WatchItem) => void; finish: (w: WatchItem) => void }

/** One title at a time: throw it right to watch tonight, left to see the next one. */
export function TonightView({ all, kindEmoji, onEdit, start }: WatchProps) {
  const t = useT()
  const want = all.filter((w) => w.status === 'want')
  const [skipped, setSkipped] = useState<string[]>([])
  const [x, setX] = useState(0)
  const [drag, setDrag] = useState(false)
  const from = useRef<{ x: number; y: number } | null>(null)
  const moved = useRef(false)
  const past = useRef(false)
  // Skipped cards go under the pack instead of vanishing.
  const deck = [...want.filter((w) => !skipped.includes(w.id)), ...skipped.flatMap((id) => want.filter((w) => w.id === id))]
  const top = deck[0]
  if (!top) return <Empty emoji="🍿" text={t('empty')} />
  const fly = (dir: 1 | -1) => {
    setDrag(false); setX(dir * innerWidth * 1.2)
    haptic(dir > 0 ? 'done' : 'select')
    setTimeout(() => { if (dir > 0) start(top); else setSkipped((l) => [...l.filter((id) => id !== top.id), top.id]); setX(0) }, ms(240))
  }
  const LIMIT = 90
  return (
    <div className="deck-wrap">
      <div className="deck">
        {deck[1] && <div className="deck-card under" key={'u' + deck[1].id}><CoverBox className="poster-img" src={deck[1].poster} fallback={kindEmoji[deck[1].kind]} /></div>}
        <div className={'deck-card' + (drag ? ' drag' : '')} key={top.id} role="button" tabIndex={0} aria-label={top.title}
          style={{ transform: `translateX(${x}px) rotate(${x / 22}deg)` }}
          onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; moved.current = past.current = false; e.currentTarget.setPointerCapture(e.pointerId) }}
          onPointerMove={(e) => {
            if (!from.current) return
            const dx = e.clientX - from.current.x
            if (Math.abs(dx) > 6) { moved.current = true; setDrag(true) }
            if (Math.abs(dx) > LIMIT !== past.current) { past.current = !past.current; haptic('long') }
            setX(dx)
          }}
          onPointerUp={() => { from.current = null; if (Math.abs(x) > LIMIT) fly(x > 0 ? 1 : -1); else { setDrag(false); setX(0); if (!moved.current) onEdit(top) } }}
          onPointerCancel={() => { from.current = null; setDrag(false); setX(0) }}
          onKeyDown={(e) => { if (e.key === 'ArrowRight') fly(1); else if (e.key === 'ArrowLeft') fly(-1); else if (e.key === 'Enter') onEdit(top) }}>
          <CoverBox className="poster-img" src={top.poster} fallback={kindEmoji[top.kind]} />
          <div className="deck-cap"><b>{top.title}</b><span>{[t(`wk.${top.kind}`), top.year].filter(Boolean).join(' · ')}</span></div>
          <span className="deck-mark yes" style={{ opacity: Math.max(0, x / LIMIT) }}>{t('vw.tonight.yes')}</span>
          <span className="deck-mark no" style={{ opacity: Math.max(0, -x / LIMIT) }}>{t('vw.tonight.no')}</span>
        </div>
      </div>
      <div className="deck-btns">
        <button className="glass-btn lg" disabled={deck.length < 2} onClick={() => fly(-1)}>↩︎ {t('vw.tonight.no')}</button>
        <button className="glass-btn lg tint" onClick={() => fly(1)}>▶︎ {t('vw.tonight.yes')}</button>
      </div>
    </div>
  )
}

/** Everything on one screen: what you are in the middle of comes first, with «next episode» one tap away. */
export function ShelvesView({ all, ep, kindEmoji, onEdit, next, finish }: WatchProps) {
  const t = useT()
  const now = all.filter((w) => w.status === 'watching')
  const shelf = (title: string, items: WatchItem[], sub?: (w: WatchItem) => ReactNode) => items.length > 0 && (
    <>
      <div className="section-header"><span>{title} · {items.length}</span></div>
      <div className="shelf">
        {items.map((w) => (
          <button key={w.id} className="poster" onClick={() => onEdit(w)}>
            <CoverBox className="poster-img" src={w.poster} fallback={kindEmoji[w.kind]} />
            <div className="poster-title">{w.title} <Marks x={w} /></div>
            {sub && <div className="poster-sub">{sub(w)}</div>}
          </button>
        ))}
      </div>
    </>
  )
  if (!all.length) return <Empty emoji="🍿" text={t('empty')} />
  return (
    <>
      {now.length > 0 && <Section big header={t('vw.shelves.now')}>
        {now.map((w) => (
          <div key={w.id} className="now-row">
            <button className="now-main" onClick={() => onEdit(w)}>
              <CoverBox className="poster-img" src={w.poster} fallback={kindEmoji[w.kind]} />
              <span><b>{w.title}</b><small>{ep(w) || t(`wk.${w.kind}`)}</small></span>
            </button>
            {w.kind === 'series'
              ? <button className="chip on" onClick={() => { haptic('done'); next(w) }}>{t('vw.shelves.next')}</button>
              : <button className="chip on" onClick={(e) => { celebrate(e.currentTarget); finish(w) }}>✓ {t('ws.done')}</button>}
          </div>
        ))}
      </Section>}
      {shelf(t('ws.want'), all.filter((w) => w.status === 'want'))}
      {shelf(t('ws.done'), all.filter((w) => w.status === 'done'), (w) => Object.values(w.rating ?? {}).filter(Boolean).map((r) => `${r}★`).join(' '))}
    </>
  )
}

/* ---------- Today: «one thing» and «the day in a line» ---------- */
interface DayProps { line: LineItem[]; main?: LineItem; now: string; tomorrow: ReactNode; open: (x: LineItem) => void; tick: (x: LineItem) => void }
const titleOf = (x: LineItem, busy: string) => (x.event?.busy ? busy : (x.event ?? x.task)!.title)

export function FocusView({ line, main, open, tick, tomorrow }: DayProps) {
  const t = useT()
  const v = useVoice()
  const rest = line.filter((x) => x !== main && !x.past)
  return (
    <>
      <div className="focus-card">
        <div className="focus-top">
          {v && <MascotFace size={46} />}
          <span className="focus-kind">{!main ? t('vw.focus.free') : main.kind === 'late' ? t('vw.focus.late') : main.at ? `${t('vw.focus.next')} · ${main.at}` : t('vw.focus.any')}</span>
        </div>
        <button className="focus-title" disabled={!main} onClick={() => main && open(main)}>{main ? <><Em x={(main.event ?? main.task)!} />{titleOf(main, t('busy'))}</> : t('vw.focus.freeText')}</button>
        {main?.task && <button className="focus-do" onClick={(e) => { celebrate(e.currentTarget, 'reward'); tick(main) }}>✓ {t('vw.focus.do')}</button>}
        {main?.event && <button className="focus-do quiet" onClick={() => open(main)}>{t('vw.focus.open')}</button>}
      </div>
      {rest.length > 0 && <Section big header={`${t('vw.focus.then')} · ${rest.length}`}>
        {rest.slice(0, 4).map((x) => <LineRow key={x.id} x={x} open={open} tick={tick} />)}
      </Section>}
      {tomorrow}
    </>
  )
}
function LineRow({ x, open, tick }: { x: LineItem; open: (x: LineItem) => void; tick: (x: LineItem) => void }) {
  const t = useT()
  return <Row left={x.task ? <Check on={false} onChange={() => tick(x)} /> : <div className="time-col">{x.at ?? '—'}</div>}
    title={<><Em x={(x.event ?? x.task)!} />{titleOf(x, t('busy'))}</>} sub={x.task && x.at} onClick={() => open(x)} />
}

export function LineView({ line, now, open, tick, tomorrow }: DayProps) {
  const t = useT()
  const late = line.filter((x) => x.kind === 'late'), timed = line.filter((x) => x.kind !== 'late' && x.at), any = line.filter((x) => x.kind !== 'late' && !x.at)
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
    <>
      {late.length > 0 && <><div className="section-header"><span>{t('vw.focus.late')}</span></div><ul className="tl">{late.map(dot)}</ul></>}
      <div className="section-header"><span>{t('vw.line.day')}</span></div>
      <ul className="tl">
        {timed.map((x, i) => (i === at ? [nowMark, dot(x)] : dot(x)))}
        {at < 0 && nowMark}
      </ul>
      {!line.length && <div className="section-footer" style={{ margin: '0 24px 14px' }}>{t('vw.focus.freeText')}</div>}
      {any.length > 0 && <><div className="section-header"><span>{t('vw.focus.any')}</span></div><ul className="tl">{any.map(dot)}</ul></>}
      {tomorrow}
    </>
  )
}
