import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Base, Repeat, State, UserId, Who } from './types'
import { getState, other, update, useApp } from './store'
import { translate, useT, type TKey } from './i18n'
import { popWithoutAnimation, useNav } from './nav'
import { today } from './lib/date'
import { accentStyle, paintStatus, type Accent } from './theme'
import { openAdd, type AddHere } from './lib/adding'
import { guessEmoji, recordEmoji } from './lib/emoji'
import { celebrate, haptic, ms } from './lib/feel'
import { G, Icon, PATHS, lead } from './icons'
import { Ambient } from './screens/Collection'
import { seen } from './lib/rest'

export { Icon }

const Chevron = () => (
  <svg className="chev" viewBox="0 0 9 15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M1.5 1.5 7.5 7.5l-6 6" /></svg>
)

export interface Action { icon: ReactNode; label: string; onClick: () => void; /** Its place among the shortcuts of Today, where they can be carried. */ slot?: number; empty?: boolean }

/**
 * A screen: colored header (aura) behind the status bar with a large title, optional hero content,
 * glass action buttons and extra header controls; the title collapses into a glass bar on scroll.
 * Pushed screens can be dismissed with a swipe from the left edge.
 */

export function Screen({ title, accent, left, right, children, back, subtitle, hero, actions, head, auraImage, add, end, tools = 'all' }: {
  title: ReactNode; accent: Accent; left?: ReactNode; right?: ReactNode; children: ReactNode; back?: boolean
  subtitle?: ReactNode; hero?: ReactNode; actions?: Action[]; head?: ReactNode
  /** Optional picture blurred into the header (album art on the Music screen). */
  auraImage?: string
  /** What the + starts with here; without it, the section's own thing. */
  add?: AddHere
  /** Buttons after the search and the +. */
  end?: ReactNode
  /** The search and the + are on every screen; off only while a screen is being arranged, or on the search itself. */
  tools?: 'all' | 'add' | 'none'
}) {
  const nav = useNav()
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const headRef = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const [auraH, setAuraH] = useState(360)
  useDelayedFocus(ref)

  useEffect(() => {
    const el = ref.current!
    const on = () => setScrolled(el.scrollTop > 44)
    // A screen put back where it was left starts with its bar already there.
    on()
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [])

  useEffect(paintStatus, [scrolled])

  // The aura covers the header block and fades out just below it.
  useLayoutEffect(() => {
    const h = headRef.current
    if (!h) return
    const measure = () => setAuraH(h.offsetTop + h.offsetHeight + 80)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(h)
    return () => ro.disconnect()
  }, [])

  // Interactive edge-swipe back, like UINavigationController.
  const drag = useRef<{ x: number; dx: number } | null>(null)
  const onDown = (e: React.PointerEvent) => {
    if (back && e.clientX - (ref.current?.getBoundingClientRect().left ?? 0) < 24) drag.current = { x: e.clientX, dx: 0 }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current, el = ref.current
    if (!d || !el) return
    d.dx = Math.max(0, e.clientX - d.x)
    el.classList.add('dragging', 'swiped')
    el.style.transform = `translateX(${d.dx}px)`
  }
  const onUp = () => {
    const d = drag.current, el = ref.current
    drag.current = null
    if (!d || !el) return
    el.classList.remove('dragging')
    if (d.dx > el.clientWidth * 0.33) {
      el.style.transform = 'translateX(100%)'
      setTimeout(popWithoutAnimation, ms(280))
    } else { el.style.transform = ''; setTimeout(() => { if (!drag.current) el.classList.remove('swiped') }, ms(420)) }
  }

  return (
    <div className={'screen' + (back ? ' push' : '')} ref={ref} style={{ ...accentStyle(accent), '--aura-h': auraH + 'px' } as CSSProperties}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <div className="aura">{auraImage && <div className="aura-img" style={{ backgroundImage: `url("${auraImage}")` }} />}</div>
      <Ambient />
      <div className={'navbar' + (scrolled ? ' scrolled' : '')}>
        <i className="nav-bg" aria-hidden />
        <div className="navbar-row">
          <div className="navbar-side">
            {back && <button className="glass-btn lg" onClick={nav.pop} aria-label="Back"><Icon name="back" /></button>}
            {left}
          </div>
          <div className="navbar-title">{title}</div>
          <div className="navbar-side">
            {right}
            {tools === 'all' && <button className="glass-btn lg nav-search" aria-label={t('searchAll')} onClick={() => { haptic('tap'); primeKeyboard(); nav.search(accent) }}><Icon name="search" /></button>}
            {tools !== 'none' && <button className="glass-btn lg nav-add" aria-label={t('add')} onClick={() => { haptic('tap'); primeKeyboard(); openAdd({ ...add, kind: add?.kind ?? (accent === 'more' || accent === 'settings' ? undefined : accent) }) }}><Icon name="plus" /></button>}
            {end}
          </div>
        </div>
      </div>
      <div className="head" ref={headRef}>
        <div className="large-title">{title}</div>
        {subtitle && <div className="subtitle">{subtitle}</div>}
        {hero && <div className="hero-block">{hero}</div>}
        {actions && actions.length > 0 && (
          <div className="actions">
            {actions.map((a) => (
              <button key={a.label + (a.empty ? a.slot : '')} className={'action' + (a.slot != null ? ' ttile' : '') + (a.empty ? ' empty' : '')} data-kind={a.slot != null ? 'action' : undefined} data-i={a.slot} onClick={a.onClick}>
                <span className="circle lg">{typeof a.icon === 'string' ? a.icon in PATHS ? <Icon name={a.icon} /> : <G e={a.icon} /> : a.icon}</span>
                <span>{a.label}</span>
              </button>
            ))}
          </div>
        )}
        {head && <div className="head-extra">{head}</div>}
      </div>
      <div className="screen-body">{children}</div>
    </div>
  )
}

export function GlassButton({ icon, label, onClick, tint }: { icon?: string; label?: string; onClick: () => void; tint?: boolean }) {
  return (
    <button className={'glass-btn lg' + (tint ? ' tint' : '')} onClick={onClick} aria-label={label}>
      {icon ? <Icon name={icon} /> : <span>{label}</span>}
    </button>
  )
}

/* ---------- Cards / grouped lists ---------- */
export function Section({ header, footer, children, big, action, className }: {
  header?: ReactNode; footer?: ReactNode; children: ReactNode; big?: boolean; action?: ReactNode; className?: string
}) {
  return (
    <div ref={seen} className={className ? `section ${className}` : 'section'}>
      {header && !big && <div className="section-header"><span>{lead(header)}</span>{action}</div>}
      <div className="list">
        {header && big && <div className="card-head"><span>{lead(header)}</span>{action}</div>}
        {children}
      </div>
      {footer && <div className="section-footer">{footer}</div>}
    </div>
  )
}

export function Row({ icon, iconBg, title, sub, detail, onClick, chevron, left, right, dim, className, style }: {
  icon?: ReactNode; iconBg?: string; title: ReactNode; sub?: ReactNode; detail?: ReactNode; onClick?: () => void
  chevron?: boolean; left?: ReactNode; right?: ReactNode; dim?: boolean; className?: string; style?: CSSProperties
}) {
  const cls = ['row', onClick && 'tap', icon && 'with-icon', left && 'with-check', className].filter(Boolean).join(' ')
  return (
    <div className={cls} onClick={onClick} style={style} role={onClick ? 'button' : undefined}>
      {left}
      {icon && <div className="row-icon" style={{ background: iconBg ?? 'var(--fill)', color: iconBg?.startsWith('linear-gradient') ? '#fff' : undefined }}>{typeof icon === 'string' ? <G e={icon} /> : icon}</div>}
      <div className="row-main">
        <div className={'row-title' + (dim ? ' dim' : '')}>{title}</div>
        {sub && <div className="row-sub">{sub}</div>}
      </div>
      {detail != null && <div className="row-detail">{detail}</div>}
      {right}
      {chevron && <Chevron />}
    </div>
  )
}

/* The row that stands open now: touching anything else closes it. */
let closeOpen: (() => void) | undefined

/**
 * Swipe left to reveal Delete (full swipe deletes), right to tick off, like Reminders.
 * The row itself stands still and stays readable; the coloured panel slides in over its edge. The finger moves one
 * layer directly, without React, and at rest both panels are not painted at all.
 */
/** `play`: a row to try things on (settings), so nothing is asked and there is nothing to bring back. */
export function Swipe({ children, onDelete, onComplete, play }: { children: ReactNode; onDelete: () => void; onComplete?: () => void; play?: boolean }) {
  const t = useT()
  const [removing, setRemoving] = useState(false)
  const root = useRef<HTMLDivElement>(null), del = useRef<HTMLDivElement>(null), done = useRef<HTMLDivElement>(null)
  const start = useRef<{ x: number; y: number; base: number; from: number; locked?: 'h' | 'v' } | null>(null)
  const at = useRef(0)
  // One click exactly when the finger passes the point where letting go does something.
  const armed = useRef(false)
  const swallow = useRef(false)
  const hide = useRef<ReturnType<typeof setTimeout>>()
  const W = 96
  const put = (x: number, finger = false) => {
    const el = root.current
    if (!el || !del.current) return
    at.current = x
    clearTimeout(hide.current)
    el.classList.toggle('dragging', finger)
    if (x) el.dataset.side = x < 0 ? 'del' : 'done'
    // The capsule is as wide as the panel has come out, with its own round corners on all four sides.
    const paint = (p: HTMLElement, x: number) => {
      p.style.transform = `translate3d(${x}px, 0, 0)`
      const gone = `calc(100% - ${Math.max(0, Math.abs(x) - 8)}px)`
      ;(p.firstElementChild as HTMLElement).style.clipPath = `inset(6px ${x > 0 ? '2px' : gone} 6px ${x > 0 ? gone : '2px'} round var(--swipe-r))`
      // The word shows once it fits, never as a torn-off piece.
      ;(p.firstElementChild!.firstElementChild as HTMLElement).style.opacity = String(Math.min(1, Math.max(0, (Math.abs(x) - 58) / 28)))
    }
    paint(del.current, Math.min(0, x))
    if (done.current) paint(done.current, Math.max(0, x))
    if (!x) hide.current = setTimeout(() => { delete el.dataset.side }, ms(320))
  }
  const close = useRef(() => {})
  close.current = () => { put(0); if (closeOpen === closer) closeOpen = undefined }
  const closer = useRef(() => close.current()).current
  useEffect(() => () => { clearTimeout(hide.current); if (closeOpen === closer) closeOpen = undefined }, [closer])
  const remove = async () => {
    if (!play && !(await confirmDelete())) { closer(); return }
    const prev = getState()
    haptic('delete'); setRemoving(true); put(-(root.current?.clientWidth ?? innerWidth)); setTimeout(() => { onDelete(); if (!play) offerUndo(prev) }, ms(260))
  }
  const end = (cancel: boolean) => {
    const s = start.current
    start.current = null
    const go = armed.current
    armed.current = false
    root.current?.removeAttribute('data-armed')
    if (s?.locked !== 'h') return
    swallow.current = true; setTimeout(() => { swallow.current = false }, 60)
    const x = at.current
    if (cancel) return closer()
    if (go && x > 0) { celebrate(root.current); onComplete?.(); closer() }
    else if (go && x < 0) remove()
    else if (x < -W / 2) { put(-W); closeOpen = closer }
    else closer()
  }
  return (
    <div ref={root} className={'swipe' + (removing ? ' removing' : '')}
      onPointerDown={(e) => { if (closeOpen && closeOpen !== closer) closeOpen(); if (e.isPrimary && !removing) start.current = { x: e.clientX, y: e.clientY, base: at.current, from: 0 } }}
      onPointerMove={(e) => {
        const s = start.current
        if (!s) return
        const dx = e.clientX - s.x, dy = e.clientY - s.y
        if (!s.locked && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
          s.locked = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v'
          // Count from where the finger was recognised, so the panel does not jump.
          s.from = dx
          if (s.locked === 'h') try { root.current?.setPointerCapture(e.pointerId) } catch { /* the finger is already gone */ }
        }
        if (s.locked !== 'h') return
        e.stopPropagation()
        const w = root.current?.clientWidth ?? 320
        const x = Math.min(onComplete && s.base >= 0 ? W * 1.6 : 0, Math.max(-w, s.base + dx - s.from))
        const now = (!!onComplete && x > W) || x < -Math.min(W * 1.75, w * 0.6)
        if (now !== armed.current) { armed.current = now; root.current?.toggleAttribute('data-armed', now); if (now) haptic('long') }
        put(x, true)
      }}
      onPointerUp={() => end(false)} onPointerCancel={() => end(true)}
      onClickCapture={(e) => {
        if (swallow.current) { e.stopPropagation(); e.preventDefault(); return }
        if (at.current && !del.current?.contains(e.target as Node)) { e.stopPropagation(); closer() }
      }}>
      <div className="swipe-content">{children}</div>
      <div ref={del} className="swipe-actions"><div className="swipe-pill"><button onClick={remove}>{t('delete')}</button></div></div>
      {onComplete && <div ref={done} className="swipe-actions left" aria-hidden><div className="swipe-pill"><span><Icon name="check" /></span></div></div>}
    </div>
  )
}

export function Check({ on, onChange, color, label }: { on: boolean; onChange: () => void; color?: string; label?: string }) {
  return (
    <button className={'check' + (on ? ' on' : '')} style={{ '--c': color } as CSSProperties}
      onClick={(e) => { e.stopPropagation(); if (on) haptic('select'); else celebrate(e.currentTarget); onChange() }} aria-pressed={on} aria-label={label ?? translate(getState().lang, 'done')}>
      <Icon name="check" />
    </button>
  )
}

export function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <button className={'switch' + (on ? ' on' : '')} onClick={() => { haptic('select'); onChange(!on) }} role="switch" aria-checked={on} />
}

/** Segmented control whose thumb slides with a spring. */
export function Segmented<T extends string>({ value, options, onChange, inSheet }: {
  value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; inSheet?: boolean
}) {
  const i = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div className={'seg' + (inSheet ? ' in-sheet' : '')}>
      <div className="seg-thumb" style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${i * 100}%)` }} />
      {options.map((o) => (
        <button key={o.value} className={o.value === value ? 'on' : ''} onClick={() => { if (o.value !== value) haptic('select'); onChange(o.value) }}>{lead(o.label)}</button>
      ))}
    </div>
  )
}

export function Empty({ emoji, text }: { emoji: string; text: ReactNode }) {
  return <div className="empty"><div className="e-emoji">{emoji}</div>{text}</div>
}

export function QuickAdd({ placeholder, onAdd }: { placeholder: string; onAdd: (text: string) => void }) {
  const [v, setV] = useState('')
  const submit = () => { if (v.trim()) { onAdd(v.trim()); setV('') } }
  return (
    <div className="quick lg">
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} enterKeyHint="done"
        onKeyDown={(e) => { if (e.key === 'Enter') submit() }} />
      <button className="plus" disabled={!v.trim()} onClick={submit} aria-label="Add"><Icon name="plus" /></button>
    </div>
  )
}

/**
 * iOS shows the keyboard only for a field focused inside the tap itself, and our fields appear after a slide-in.
 * So a hidden field takes the focus at once and hands it over when the real one is there.
 */
export function primeKeyboard() {
  if (!matchMedia('(pointer: coarse)').matches) return
  const el = document.createElement('input')
  el.className = 'key-primer'
  el.setAttribute('aria-hidden', 'true')
  el.tabIndex = -1
  document.body.appendChild(el)
  el.focus({ preventScroll: true })
  setTimeout(() => el.remove(), 900)
}

/**
 * Focus the field marked data-autofocus once the slide-in has finished, without scrolling the page.
 * Focusing during the animation made iOS shove the whole app up to make room for the keyboard.
 */
function useDelayedFocus(ref: React.RefObject<HTMLElement>, when: unknown = true) {
  useEffect(() => {
    if (!when) return
    const id = setTimeout(() => ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true }), 460)
    return () => clearTimeout(id)
  }, [when]) // eslint-disable-line react-hooks/exhaustive-deps
}

/* ---------- Delete confirmation ---------- */
/** True when it's fine to delete: the setting is off, or the person confirmed. */
export function confirmDelete(): Promise<boolean> {
  const s = getState()
  return s.prefs.confirmDelete ? ask(translate(s.lang, 'confirmDelete'), { ok: translate(s.lang, 'delete'), danger: true }) : Promise.resolve(true)
}

/** The app's own question instead of the browser's grey box. Resolves to true only for the main button. */
export function ask(text: string, o: { ok?: string; danger?: boolean } = {}): Promise<boolean> {
  const lang = getState().lang
  return new Promise((resolve) => {
    const back = document.activeElement as HTMLElement | null
    const wrap = document.createElement('div')
    wrap.className = 'ask-wrap'
    const box = document.createElement('div')
    box.className = 'ask'
    box.setAttribute('role', 'alertdialog')
    box.setAttribute('aria-modal', 'true')
    const p = document.createElement('p')
    p.id = 'ask-text'
    p.textContent = text
    box.setAttribute('aria-labelledby', p.id)
    const no = document.createElement('button')
    no.textContent = translate(lang, 'cancel')
    const yes = document.createElement('button')
    yes.className = o.danger ? 'danger' : 'main'
    yes.textContent = o.ok ?? translate(lang, 'done')
    const row = document.createElement('div')
    row.append(no, yes)
    box.append(p, row)
    wrap.append(box)
    let over = false
    const finish = (v: boolean) => {
      if (over) return
      over = true
      document.removeEventListener('keydown', key, true)
      wrap.classList.add('out')
      setTimeout(() => wrap.remove(), ms(180))
      back?.focus?.({ preventScroll: true })
      resolve(v)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false) }
      if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === no ? yes : no).focus() }
    }
    no.onclick = () => { haptic('tap'); finish(false) }
    yes.onclick = () => finish(true)
    wrap.onclick = (e) => { if (e.target === wrap) finish(false) }
    document.addEventListener('keydown', key, true)
    document.body.append(wrap)
    haptic('long')
    no.focus({ preventScroll: true })
  })
}
// Every button that deletes a record is a .row.destructive labelled with one of these words;
// catch them in one place instead of wiring each editor.
const DELETE_WORDS: TKey[] = ['delete', 'ls.delete']
let confirmed: Element | null = null
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest?.('.row.destructive')
    if (!el || !DELETE_WORDS.some((k) => el.textContent?.trim() === translate(getState().lang, k))) return
    if (getState().prefs.confirmDelete && confirmed !== el) {
      // Hold the press, ask, and press it again for the person once they agree.
      e.stopPropagation(); e.preventDefault()
      void confirmDelete().then((ok) => { if (ok && el.isConnected) { confirmed = el; (el as HTMLElement).click(); confirmed = null } })
      return
    }
    haptic('delete')
    const prev = getState()
    setTimeout(() => offerUndo(prev), 0)
  }, true)
}

export { haptic, celebrate }

/* ---------- Sheet (modal card from the bottom, drag down to dismiss) ---------- */
/** Each open sheet gets its own history entry, so the system back gesture closes the sheet first, like a native app. */
let sheetSeq = 0

const ShutSheet = createContext<(after?: () => void) => void>(() => {})
/** For a button inside a sheet: slide it away, then do the rest. */
export const useShutSheet = () => useContext(ShutSheet)

export function Sheet({ title, onClose, onDone, doneDisabled, children }: {
  title?: ReactNode; onClose: () => void; onDone?: () => void; doneDisabled?: boolean; children: ReactNode
}) {
  const [closing, setClosing] = useState(false)
  const [dy, setDy] = useState(0)
  const start = useRef<number | null>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  useDelayedFocus(sheetRef)
  const myId = useRef(0)
  const leaving = useRef(false)
  const close = (after?: () => void, fromBack = false) => {
    if (leaving.current && !fromBack) return
    // Closed by a button or a swipe: take our history entry back out (the back gesture already did that itself).
    if (!fromBack && history.state?.sheet === myId.current) history.back()
    leaving.current = true
    setClosing(true)
    setTimeout(() => { after?.(); onClose() }, ms(240))
  }
  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    const id = ++sheetSeq
    myId.current = id
    leaving.current = false
    let pushed = false
    // Deferred, so React's development double-mount doesn't leave a stray entry behind.
    const t = setTimeout(() => { history.pushState({ ...(history.state ?? {}), sheet: id }, ''); pushed = true }, 0)
    const onPop = () => { if (pushed && !leaving.current && (history.state?.sheet ?? 0) < id) closeRef.current(undefined, true) }
    window.addEventListener('popstate', onPop)
    return () => {
      clearTimeout(t)
      window.removeEventListener('popstate', onPop)
      // Gone without closing (its screen went away): drop our entry too.
      if (pushed && !leaving.current && history.state?.sheet === id) { leaving.current = true; history.back() }
    }
  }, [])
  // A finger may pull the window down by any part of it, as long as what lies under the finger is scrolled to its top.
  useEffect(() => {
    const el = sheetRef.current
    if (!el) return
    let from: { x: number; y: number } | null = null, pulling = false, now = 0, trail: { y: number; at: number }[] = []
    const begin = (e: TouchEvent) => {
      from = null; pulling = false; now = 0; trail = []
      const on = e.target as HTMLElement
      if (leaving.current || e.touches.length > 1 || on.closest('input[type="range"], textarea, select, [data-nodrag]')) return
      for (let n: HTMLElement | null = on; n && n !== el; n = n.parentElement) if (n.scrollTop > 0) return
      from = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }
    const move = (e: TouchEvent) => {
      if (!from) return
      const { clientX: x, clientY: y } = e.touches[0], down = y - from.y
      if (!pulling) {
        // Up or sideways: scrolling or a swipe of a row, not ours.
        if (down < -4 || Math.abs(x - from.x) > Math.max(8, down)) { from = null; return }
        // Say it at once: later the browser has already begun to scroll and keeps the finger to itself.
        if (down > 0) { if (!e.cancelable) { from = null; return } e.preventDefault() }
        if (down < 8) return
        pulling = true
      }
      e.preventDefault()
      // The last tenth of a second tells a flick from a slow pull.
      trail = [...trail.filter((p) => e.timeStamp - p.at < 100), { y, at: e.timeStamp }]
      now = Math.max(0, down - 8)
      start.current = from.y
      setDy(now)
    }
    const end = (e: TouchEvent) => {
      if (pulling) {
        start.current = null
        const a = trail[0], z = trail[trail.length - 1]
        const speed = a && z.at > a.at && e.timeStamp - z.at < 80 ? (z.y - a.y) / (z.at - a.at) : 0
        if (e.type === 'touchend' && (now > 110 || (now > 30 && speed > 0.3))) closeRef.current(); else setDy(0)
      }
      from = null; pulling = false
    }
    el.addEventListener('touchstart', begin, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    return () => { el.removeEventListener('touchstart', begin); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end) }
  }, [])
  // On iPad and a computer the window stands in the middle.
  const mid = document.documentElement.dataset.layout === 'wide' ? 'translateX(-50%) ' : ''
  const style = { '--from': `${mid}translateY(${dy}px)`, transform: dy && !closing ? `${mid}translateY(${dy}px)` : undefined } as CSSProperties
  const shut = useRef((after?: () => void) => closeRef.current(after)).current
  // Portal to <body> so the sheet sits above the tab bar regardless of which screen opened it.
  return createPortal(
    <>
      <div className={'backdrop' + (closing ? ' closing' : '')} onClick={() => close()} />
      <div ref={sheetRef} className={'sheet' + (closing ? ' closing' : '') + (start.current != null ? ' dragging' : '')} style={style}>
        <div
          onPointerDown={(e) => {
            // Fingers are looked after by the whole window (above); this is for a mouse.
            if (e.pointerType === 'touch') return
            // Capturing the pointer on a button would steal its click (Close / Done stopped working).
            if ((e.target as HTMLElement).closest('button')) return
            start.current = e.clientY; (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
          }}
          onPointerMove={(e) => { if (e.pointerType !== 'touch' && start.current != null) setDy(Math.max(0, e.clientY - start.current)) }}
          onPointerUp={(e) => { if (e.pointerType === 'touch') return; start.current = null; if (dy > 110) close(); else setDy(0) }}
          onPointerCancel={(e) => { if (e.pointerType === 'touch') return; start.current = null; setDy(0) }}
        >
          <div className="sheet-grabber" />
          <div className="sheet-head">
            <button className="glass-btn lg" onClick={() => close()} aria-label="Close"><Icon name="close" /></button>
            <div className="sheet-title">{title}</div>
            {onDone
              ? <button className="glass-btn lg tint" disabled={doneDisabled} style={doneDisabled ? { opacity: 0.35 } : undefined}
                  onClick={() => close(onDone)} aria-label="Done"><Icon name="check" /></button>
              : <div style={{ width: 40 }} />}
          </div>
        </div>
        <div className="sheet-body"><ShutSheet.Provider value={shut}>{children}</ShutSheet.Provider></div>
      </div>
    </>,
    document.body,
  )
}

/* ---------- Form rows ---------- */
export function TextRow({ value, onChange, placeholder, autoFocus, multiline }: {
  value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean; multiline?: boolean
}) {
  return (
    <div className="row">
      {multiline
        ? <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
        : <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} data-autofocus={autoFocus || undefined} />}
    </div>
  )
}

export function DateRow({ label, value, onChange, type = 'date', clearable = true }: {
  label: ReactNode; value?: string; onChange: (v: string | undefined) => void; type?: 'date' | 'time'; clearable?: boolean
}) {
  const t = useT()
  const on = !!value
  return (
    <div className="row">
      <span className="label">{lead(label)}</span>
      {on && <input className="pill-input" type={type} value={value} onChange={(e) => onChange(e.target.value || undefined)} />}
      {clearable
        ? <Switch on={on} onChange={(v) => onChange(v ? (type === 'date' ? today() : '09:00') : undefined)} />
        : !on && <button className="chip" onClick={() => onChange(today())}>{t('add')}</button>}
    </div>
  )
}

export function SelectRow<T extends string>({ label, value, options, onChange }: {
  label: ReactNode; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void
}) {
  return (
    <div className="row">
      <span className="label" style={{ flex: 'none' }}>{lead(label)}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <Chevron />
    </div>
  )
}

export function ToggleRow({ label, sub, on, onChange, icon }: { label: ReactNode; sub?: ReactNode; on: boolean; onChange: (v: boolean) => void; icon?: string }) {
  return (
    <div className={'row' + (icon ? ' with-icon' : '')}>
      {icon && <div className="row-icon"><G e={icon} /></div>}
      {sub
        ? <div className="row-main"><div className="row-title">{lead(label)}</div><div className="row-sub">{sub}</div></div>
        : <span className="label">{lead(label)}</span>}
      <Switch on={on} onChange={onChange} />
    </div>
  )
}

/** The list with item `i` moved by `d` places. */
export function move<T>(list: T[], i: number, d: number) {
  const next = [...list]
  const j = i + d
  if (j < 0 || j >= next.length) return next
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

/** ▲▼ at the end of a row. */
export function Order({ i, n, onMove }: { i: number; n: number; onMove: (d: number) => void }) {
  return (
    <div className="order-btns" onClick={(e) => e.stopPropagation()}>
      <button disabled={i === 0} onClick={() => onMove(-1)} aria-label="Up">▲</button>
      <button disabled={i === n - 1} onClick={() => onMove(1)} aria-label="Down">▼</button>
    </div>
  )
}

export function RepeatRow({ value, onChange }: { value: Repeat; onChange: (v: Repeat) => void }) {
  const t = useT()
  const opts: Repeat[] = ['none', 'daily', 'weekly', 'monthly', 'yearly']
  return <SelectRow label={t('repeat')} value={value} onChange={onChange} options={opts.map((r) => ({ value: r, label: t(`rep.${r}`) }))} />
}

export function WhoPicker({ value, onChange, allowBoth = true }: { value: Who; onChange: (v: Who) => void; allowBoth?: boolean }) {
  const s = useApp()
  const t = useT()
  const opts: { value: Who; label: string }[] = [
    ...(allowBoth ? [{ value: 'both' as Who, label: `💞 ${t('both')}` }] : []),
    { value: 'a', label: `${s.users.a.emoji} ${s.users.a.name}` },
    { value: 'j', label: `${s.users.j.emoji} ${s.users.j.name}` },
  ]
  return <Segmented value={value} onChange={onChange} options={opts} inSheet />
}

/** "Surprise for partner" + reveal date, and "only me". Shared by every editor sheet. */
export function VisibilityFields<T extends Base>({ value, onChange, allowPrivate }: {
  value: T; onChange: (v: T) => void; allowPrivate?: boolean
}) {
  const s = useApp()
  const t = useT()
  const partner = other(s.me)
  const pName = s.users[partner].name
  // Only the author controls visibility of a record.
  if (value.createdBy !== s.me) return null
  return (
    <Section footer={value.surpriseFor ? t('surpriseHint', { name: pName }) : value.privateTo ? t('privateHint') : undefined}>
      <ToggleRow icon="🎁" label={t('surpriseFor', { name: pName })} on={!!value.surpriseFor}
        onChange={(v) => onChange({ ...value, surpriseFor: v ? partner : undefined, revealAt: v ? value.revealAt : undefined, privateTo: undefined })} />
      {value.surpriseFor && (
        <DateRow label={t('revealAt')} value={value.revealAt} onChange={(d) => onChange({ ...value, revealAt: d })} />
      )}
      {allowPrivate && (
        <ToggleRow icon="🔒" label={t('privateOnly')} on={!!value.privateTo}
          onChange={(v) => onChange({ ...value, privateTo: v ? s.me : undefined, surpriseFor: undefined, revealAt: undefined })} />
      )}
    </Section>
  )
}

/** Small badges after a title: 🎁 surprise (author's view), 🔒 private. */
export function Marks({ x }: { x: Base }) {
  const s = getState()
  return (
    <>
      {x.surpriseFor && x.createdBy === s.me && <span className="badge" style={{ '--c': 'var(--pink)' } as CSSProperties}><G e="🎁" /></span>}
      {x.privateTo && <span className="badge" style={{ '--c': 'var(--gray)' } as CSSProperties}><G e="🔒" /></span>}
      {x.example && <span className="badge example">{translate(s.lang, 'ex.badge')}</span>}
    </>
  )
}

export function Avatar({ who }: { who: Who }) {
  const s = useApp()
  if (who === 'both') return <span className="avatar" style={{ '--c': 'var(--purple)' } as CSSProperties}><G e="💞" /></span>
  return <span className="avatar" style={{ '--c': `var(--${who})` } as CSSProperties}>{s.users[who as UserId].emoji}</span>
}

let toastTimer: ReturnType<typeof setTimeout> | undefined
export function toast(text: string, action?: { label: string; onClick: () => void }, stay = 1800) {
  document.querySelector('.toast')?.remove()
  const el = document.createElement('div')
  el.className = 'toast lg' + (action ? ' with-action' : '')
  const span = document.createElement('span')
  span.textContent = text
  el.appendChild(span)
  const root = document.documentElement.style
  const hide = () => { el.classList.add('out'); setTimeout(() => { el.remove(); if (!document.querySelector('.toast')) root.removeProperty('--toast-h') }, ms(250)) }
  if (action) {
    const b = document.createElement('button')
    b.textContent = action.label
    b.onclick = () => { clearTimeout(toastTimer); hide(); action.onClick() }
    el.appendChild(b)
  }
  document.body.appendChild(el)
  // The mascot peeking in stands on top of a message, never behind it.
  root.setProperty('--toast-h', `${el.offsetHeight + 10}px`)
  clearTimeout(toastTimer)
  toastTimer = setTimeout(hide, stay)
}

/* ---------- Undo delete ---------- */
type Removed = { key: string; item: { id: string }; index: number }[]
/** Records that were in `prev` but are gone now, in every list of the state. */
function removedSince(prev: object): Removed {
  const now = getState() as unknown as Record<string, unknown>
  const out: Removed = []
  for (const [key, before] of Object.entries(prev)) {
    const after = now[key]
    if (!Array.isArray(before) || !Array.isArray(after) || !before.length || typeof before[0]?.id !== 'string') continue
    const ids = new Set(after.map((x: { id: string }) => x.id))
    before.forEach((item: { id: string }, index) => { if (!ids.has(item.id)) out.push({ key, item, index }) })
  }
  return out
}
/** After a delete, show "Deleted · Undo" for a few seconds; Undo puts the records back where they were. */
export function offerUndo(prev: object) {
  const gone = removedSince(prev)
  if (!gone.length) return
  const lang = getState().lang
  toast(translate(lang, 'deletedN'), {
    label: translate(lang, 'undo'),
    onClick: () => {
      update((st) => {
        const s = st as unknown as Record<string, { id: string }[]>
        for (const g of gone) if (!s[g.key].some((x) => x.id === g.item.id)) s[g.key].splice(Math.min(g.index, s[g.key].length), 0, g.item)
      })
      toast(translate(lang, 'restored'))
    },
  }, 4500)
}

/** For things inside a record (a line of a list, a weight): «Deleted · Undo» with its own way back. */
export function undoToast(back: (st: State) => void) {
  const lang = getState().lang
  haptic('delete')
  toast(translate(lang, 'deletedN'), { label: translate(lang, 'undo'), onClick: () => { update(back); toast(translate(lang, 'restored')) } }, 4500)
}

export function Stars({ value, onChange }: { value?: number; onChange?: (v: number) => void }) {
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} className={(value ?? 0) >= n ? 'on' : ''} onClick={() => onChange?.(n === value ? 0 : n)} disabled={!onChange}>★</button>
      ))}
    </div>
  )
}

export const EMOJIS = '🛒✅📅💰🍿🎬📺🍳🥘🍰🐶🐕🐾🏠🛋️🔑✈️🌍🧳💕❤️🌹🥂📥📌🗄️🔒📸🖼️🌸🌙☀️⭐️🎁🎉🎵📚💊🩺🚗🧹🧺💡🪴🐱🍕☕️🍷🏖️⛰️🎮🧘‍♀️💼📝' +
  '😀😍🥰😎🤩🥳😴🤒🤗👍🙌👏💪🙏👀💯🔥✨🌈⚡️❄️🌊🌿🌵🌻🍀🍁🎄🎃🦋🐝🐢🦊🐰🐻🐼🦄🐟🐦' +
  '🍎🍓🍌🥑🥦🥕🧀🥚🥐🍞🥩🍗🍣🍜🍝🥗🍔🌮🍩🍪🍫🍦🧁🍯🥛🧃🍺🍾🧊' +
  '🚲🛴🚆🚌🚕⛽️🅿️🗺️🏕️🏝️🏔️🗼🏰⛪️🏟️🎢🎡🎭🎨🎤🎧🎸🎹⚽️🏀🎾🏓⛳️🏊🚴🧗🎿' +
  '📱💻⌚️📷🔋🔌🧾💳💶💵🏦📈📊🗂️📎✂️🖊️📖🗓️⏰⏳🔔📣💬📞✉️📦🏷️🧸🪄🛠️🔧🧯🧼🧴🪥🛁🛏️🪑🚪🪟🧺👕👗👟👜🕶️💍💄'
export function emojiList() {
  return [...new Intl.Segmenter().segment(EMOJIS)].map((x) => x.segment)
}

export function EmojiPicker({ value, onChange, extra = [] }: { value: string; onChange: (e: string) => void; extra?: string[] }) {
  return (
    <>
      <div className="emoji-grid">
        {[...new Set([...extra, ...emojiList()])].map((e) => <button key={e} className={e === value ? 'on' : ''} onClick={() => onChange(e)}>{e}</button>)}
      </div>
      <TextRow value={value} onChange={(v) => onChange([...new Intl.Segmenter().segment(v)].pop()?.segment ?? '')} placeholder="🙂" />
    </>
  )
}

/** The little emoji in front of a title (hand-picked or guessed); hidden when the setting is off. */
export function Em({ x }: { x: { title: string; emoji?: string } }) {
  const on = useApp().prefs.groceryEmoji
  const e = on ? recordEmoji(x) : undefined
  return e ? <span className="g-emoji">{e}</span> : null
}

/** Editor block: shows the emoji a record will get and lets you pick another, or go back to the guess. */
export function EmojiField<T extends { title: string; emoji?: string }>({ value, onChange, extra }: { value: T; onChange: (v: T) => void; extra?: string[] }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const cur = recordEmoji(value)
  const auto = guessEmoji(value.title)
  return (
    <Section>
      <div className="row tap with-icon" onClick={() => setOpen(!open)} role="button">
        <div className="row-icon">{cur ?? '∅'}</div>
        <span className="label">{t('emoji')}</span>
        <span className="row-detail">{value.emoji === undefined ? t('autoEmoji') : ''}</span>
        {value.emoji !== undefined && auto && (
          <button className="chip" onClick={(e) => { e.stopPropagation(); onChange({ ...value, emoji: undefined }) }}>{t('autoEmoji')} {auto}</button>
        )}
      </div>
      {open && <div style={{ paddingTop: 8 }}><EmojiPicker value={cur ?? ''} onChange={(emoji) => onChange({ ...value, emoji })} extra={extra} /></div>}
    </Section>
  )
}
