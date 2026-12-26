import { useEffect, useRef, useState, type RefObject } from 'react'
import { gaitOf } from '../lib/gait'
import { isResting } from '../lib/rest'

/**
 * The mascot walks about its room while nobody touches it: a walk, a rest with one of its habits, a walk again.
 * The button itself moves, so it can be touched on its way; the farther from us, the smaller.
 * `habit` is called when it has arrived or has nowhere to go, `leave` when it sets off by itself, `came` when it has come to the spot it was called to.
 */
export function useWander(el: RefObject<HTMLElement>, kind: string, on: boolean, reach: number, { habit, leave, came }: { habit: () => void; leave: () => void; came: () => void }) {
  const gait = gaitOf(kind)
  const [going, setGoing] = useState(false)
  /** Drawn facing left: -1 is left, 1 is right. */
  const [dir, setDir] = useState<-1 | 1>(-1)
  const at = useRef({ x: 0, y: 0 }), walking = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>()
  const cb = useRef({ habit, leave, came }); cb.current = { habit, leave, came }

  const place = (x: number, y: number, ms: number) => {
    const e = el.current
    if (!e) return
    e.style.transition = ms ? `transform ${ms}ms cubic-bezier(0.3, 0.15, 0.7, 0.85)` : 'none'
    e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(1 + y * 0.005).toFixed(3)})`
    at.current = { x, y }
  }
  /** How far it may go from the middle, either way. */
  const room = () => {
    const e = el.current, scene = e?.closest('.mascot-scene') as HTMLElement | null
    return e && scene ? Math.max(0, (scene.clientWidth - e.offsetWidth) / 2 + 4) * reach : 0
  }
  const rest = (k = 1) => {
    clearTimeout(timer.current)
    const [a, b] = gait.rest
    timer.current = setTimeout(roam, (a + Math.random() * (b - a)) * 1000 * k * (isResting() ? 3 : 1))
  }
  const go = (x: number, y: number, called = false) => {
    const max = room(), to = { x: Math.max(-max, Math.min(max, x)), y: Math.max(-24, Math.min(0, y)) }
    const far = Math.hypot(to.x - at.current.x, to.y - at.current.y)
    if (far < 6) { cb.current.habit(); if (called) cb.current.came(); rest(); return }
    if (Math.abs(to.x - at.current.x) > 3) setDir(to.x > at.current.x ? 1 : -1)
    walking.current = true; setGoing(true)
    // A whole number of steps, so it lands on its feet and a rolling panda ends the right way up.
    const step = gait.beat * 1000, ms = Math.max(1, Math.round(((far / (gait.speed * (called ? 1.6 : 1))) * 1000) / step)) * step
    place(to.x, to.y, ms)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      walking.current = false; setGoing(false)
      if (called || Math.random() < 0.6) cb.current.habit()
      if (called) cb.current.came()
      rest()
    }, ms)
  }
  const roam = () => {
    const box = el.current?.getBoundingClientRect()
    // Nobody looks: another screen on top, scrolled away, the app in the background.
    const seen = !document.hidden && box && box.bottom > 0 && box.top < innerHeight && !el.current?.closest('.covered-wrap')
    if (!seen) { rest(); return }
    const max = room()
    if (max < 12 || Math.random() < 0.25) { cb.current.habit(); rest(); return }
    // Not next to where it stands: a walk should be a walk.
    let x = 0
    for (let i = 0; i < 6; i++) { x = (Math.random() * 2 - 1) * max; if (Math.abs(x - at.current.x) > max * 0.5) break }
    cb.current.leave()
    go(x, -Math.random() * 24)
  }
  /** Stops where it is; true if it was on its way. The next walk waits a little longer. */
  const stop = () => {
    const was = walking.current
    if (was && el.current) { const m = new DOMMatrix(getComputedStyle(el.current).transform); place(m.m41, m.m42, 0) }
    walking.current = false; setGoing(false)
    if (on) rest(1.5)
    return was
  }
  /** Comes when a spot on the floor is touched, in a hurry of its own kind. */
  const call = (x: number, y: number) => { if (!on) return false; stop(); go(x, y, true); return true }

  useEffect(() => {
    if (!on) { stop(); clearTimeout(timer.current); return }
    timer.current = setTimeout(roam, 1800 + Math.random() * 1500)
    return () => clearTimeout(timer.current)
  }, [on, kind, reach]) // eslint-disable-line react-hooks/exhaustive-deps
  return { going, dir, gait, stop, call }
}
