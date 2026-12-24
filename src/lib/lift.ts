import { useEffect, useRef, type RefObject } from 'react'
import { haptic } from './feel'

interface Handlers {
  start?: (el: HTMLElement, x: number, y: number) => void
  /** The finger moved: `x`, `y` on the screen. */
  move: (el: HTMLElement, x: number, y: number) => void
  drop: (el: HTMLElement, x: number, y: number) => void
  cancel?: () => void
  /** Things are being arranged already: a short hold is enough, and a mouse carries at once. */
  quick?: boolean
}

/**
 * Hold a thing and carry it, like icons on a phone's home screen: after a long press a copy of the element follows
 * the finger, the page scrolls by itself near the edges, and nothing else reacts until it is let go.
 * `selector` says what inside the box can be carried; things marked `data-nolift` keep their own touch.
 */
export function useLift(box: RefObject<HTMLElement>, selector: string, h: Handlers) {
  const cb = useRef(h)
  cb.current = h
  useEffect(() => {
    interface Carry { id: number; x: number; y: number; sx: number; sy: number; ox: number; oy: number; mouse: boolean; el: HTMLElement; ghost?: HTMLElement; timer?: ReturnType<typeof setTimeout>; raf?: number }
    let c: Carry | null = null
    let swallow = 0

    const end = (dropped: boolean) => {
      const was = c
      c = null
      if (!was) return
      clearTimeout(was.timer)
      if (!was.ghost) return
      cancelAnimationFrame(was.raf!)
      was.ghost.remove()
      delete was.el.dataset.lifted
      document.documentElement.classList.remove('carrying')
      // The click that follows a carry is not a tap.
      swallow = Date.now() + 350
      if (dropped) cb.current.drop(was.el, was.x, was.y); else cb.current.cancel?.()
    }

    const lift = () => {
      if (!c || !c.el.isConnected) { c = null; return }
      clearTimeout(c.timer)
      const { el } = c
      const r = el.getBoundingClientRect()
      c.ox = c.sx - r.left; c.oy = c.sy - r.top
      const g = el.cloneNode(true) as HTMLElement
      g.classList.add('lift-ghost')
      g.setAttribute('aria-hidden', 'true')
      // The copy lives outside the screen, so it brings the section's colours along.
      const cs = getComputedStyle(el)
      for (const v of ['--a1', '--a2', '--c']) { const x = cs.getPropertyValue(v); if (x) g.style.setProperty(v, x) }
      Object.assign(g.style, { width: `${r.width}px`, height: `${r.height}px`, color: cs.color, transform: `translate(${r.left}px, ${r.top}px)` })
      document.body.appendChild(g)
      c.ghost = g
      el.dataset.lifted = ''
      document.documentElement.classList.add('carrying')
      haptic('long')
      cb.current.start?.(el, c.x, c.y)
      const scroller = el.closest<HTMLElement>('.screen, .sheet-body')
      const frame = () => {
        if (!c?.ghost) return
        c.ghost.style.transform = `translate(${c.x - c.ox}px, ${c.y - c.oy}px) scale(1.03)`
        if (scroller) {
          const top = scroller.getBoundingClientRect().top + 60, near = 90
          const speed = c.y < top + near ? -Math.min(1, (top + near - c.y) / near) : c.y > innerHeight - near ? Math.min(1, (c.y - innerHeight + near) / near) : 0
          if (speed) { const was = scroller.scrollTop; scroller.scrollTop += speed * 14; if (scroller.scrollTop !== was) cb.current.move(c.el, c.x, c.y) }
        }
        c.raf = requestAnimationFrame(frame)
      }
      c.raf = requestAnimationFrame(frame)
    }

    const down = (e: PointerEvent) => {
      if (e.button || c || !box.current) return
      const at = e.target as HTMLElement
      const el = at.closest<HTMLElement>(selector)
      if (!el || !box.current.contains(el) || at.closest('[data-nolift], input, textarea, select')) return
      c = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, ox: 0, oy: 0, mouse: e.pointerType === 'mouse', el }
      c.timer = setTimeout(lift, cb.current.quick ? 170 : 460)
    }
    const move = (e: PointerEvent) => {
      if (!c || e.pointerId !== c.id) return
      const far = Math.hypot(e.clientX - c.sx, e.clientY - c.sy) > 8
      c.x = e.clientX; c.y = e.clientY
      if (!c.ghost) {
        if (!far) return
        if (cb.current.quick && c.mouse) lift(); else { clearTimeout(c.timer); c = null; return }
      }
      if (c) cb.current.move(c.el, c.x, c.y)
    }
    const up = (e: PointerEvent) => { if (c?.id === e.pointerId) end(true) }
    const cancel = (e: PointerEvent) => { if (c?.id === e.pointerId) end(false) }
    // The browser asks at touch time whether the page may scroll, so this has to be listening from the start.
    const touch = (e: TouchEvent) => { if (c?.ghost && e.cancelable) e.preventDefault() }
    const click = (e: MouseEvent) => { if (Date.now() < swallow) { swallow = 0; e.stopPropagation(); e.preventDefault() } }
    const menu = (e: MouseEvent) => { const at = (e.target as HTMLElement).closest?.(selector); if (at && box.current?.contains(at)) e.preventDefault() }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && c?.ghost) { e.stopPropagation(); end(false) } }
    const hidden = () => { if (document.hidden) end(false) }

    document.addEventListener('pointerdown', down, true)
    document.addEventListener('pointermove', move, true)
    document.addEventListener('pointerup', up, true)
    document.addEventListener('pointercancel', cancel, true)
    document.addEventListener('touchmove', touch, { passive: false })
    document.addEventListener('click', click, true)
    document.addEventListener('contextmenu', menu, true)
    document.addEventListener('keydown', key, true)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      end(false)
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('pointermove', move, true)
      document.removeEventListener('pointerup', up, true)
      document.removeEventListener('pointercancel', cancel, true)
      document.removeEventListener('touchmove', touch)
      document.removeEventListener('click', click, true)
      document.removeEventListener('contextmenu', menu, true)
      document.removeEventListener('keydown', key, true)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
}
