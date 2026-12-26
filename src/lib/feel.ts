import type { Character } from '../types'
import { getState } from '../store'
import { telegramFeel } from './telegram'

/*
 * How the app feels: vibration, the pace of movement and small reactions to what you do.
 * Each character (design.mood) speaks the same words in its own way:
 *   now    — the app as it always was;
 *   calm   — short, exact, almost silent;
 *   lively — springs, sparks, a clear answer to every touch;
 *   cozy   — slow and soft, vibration like a heartbeat, the mascot is glad for you.
 */
export type Feel =
  | 'tap'      // a press that opens or moves something
  | 'select'   // a choice changed: a tab, a switch, a segment
  | 'done'     // something got finished: a task, a purchase
  | 'delete'   // something went away
  | 'error'    // it did not work
  | 'reward'   // a level, a prize, both did it
  | 'long'     // a long press caught

const moodNow = (): Character => getState().design.mood ?? 'now'

/** Milliseconds: vibrate, pause, vibrate… An empty list is a deliberate silence. */
export const PATTERNS: Record<Character, Record<Feel, number[]>> = {
  now: { tap: [8], select: [8], done: [8, 50, 14], delete: [16], error: [16, 60, 16], reward: [12, 50, 12, 50, 28], long: [14] },
  calm: { tap: [], select: [], done: [9], delete: [9], error: [14, 80, 14], reward: [9, 70, 9], long: [9] },
  lively: { tap: [10], select: [7], done: [10, 32, 10, 32, 24], delete: [26], error: [22, 45, 22, 45, 22], reward: [12, 36, 14, 36, 18, 36, 40], long: [18] },
  cozy: { tap: [6], select: [6], done: [14, 95, 26], delete: [12, 70, 8], error: [18, 110, 18], reward: [14, 95, 26, 220, 14, 95, 30], long: [16] },
}

// iOS Safari has no Vibration API, but toggling a native <input switch> (iOS 18+) plays the system haptic. One click, one strength.
let hapticLabel: HTMLLabelElement | null = null
function iosTick() {
  if (!hapticLabel) {
    hapticLabel = document.createElement('label')
    hapticLabel.setAttribute('aria-hidden', 'true')
    hapticLabel.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.tabIndex = -1
    input.setAttribute('switch', '')
    hapticLabel.appendChild(input)
    document.body.appendChild(hapticLabel)
  }
  hapticLabel.click()
}

export function haptic(kind: Feel = 'tap') {
  // Nobody is glad about a mistake: the mascot goes quiet at once.
  if (kind === 'error') joy.dispatchEvent(new Event('hush'))
  if (!getState().design.haptics) return
  const p = PATTERNS[moodNow()][kind]
  if (!p.length) return
  if (telegramFeel(kind)) return
  if (navigator.vibrate) { navigator.vibrate(p); return }
  // The iPhone only has the one click, so a pattern becomes a rhythm of clicks (three at most).
  let at = 0
  for (let i = 0, n = 0; i < p.length && n < 3; i += 2, n++) {
    if (at === 0) iosTick(); else setTimeout(iosTick, at)
    at += p[i] + (p[i + 1] ?? 0) + 40
  }
}

/* ---------- pace ---------- */
export const PACE: Record<Character, number> = { now: 1, calm: 0.78, lively: 1.08, cozy: 1.3 }
const still = () => getState().design.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches
/** A delay that has to match a CSS animation: scaled by the character, next to nothing when motion is reduced. */
export const ms = (n: number) => (still() ? 20 : Math.round(n * PACE[moodNow()]))

/* ---------- small reactions ---------- */
/** Sparks from the thing you have just finished (lively only). */
function sparks(from: Element) {
  const r = from.getBoundingClientRect()
  if (!r.width) return
  const box = document.createElement('div')
  box.className = 'sparks'
  box.setAttribute('aria-hidden', 'true')
  box.style.left = `${r.left + r.width / 2}px`
  box.style.top = `${r.top + r.height / 2}px`
  for (let i = 0; i < 9; i++) {
    const p = document.createElement('i')
    const a = (i / 9) * Math.PI * 2 + 0.3
    const d = 26 + (i % 3) * 9
    p.style.setProperty('--x', `${Math.cos(a) * d}px`)
    p.style.setProperty('--y', `${Math.sin(a) * d}px`)
    p.style.setProperty('--h', String((i * 47) % 360))
    box.appendChild(p)
  }
  document.body.appendChild(box)
  setTimeout(() => box.remove(), 700)
}

/** Whoever wants to be glad (the mascot) listens here. */
export const joy = new EventTarget()

/** Something got finished: the vibration, and what this character does about it. */
export function celebrate(from?: Element | null, kind: 'done' | 'reward' = 'done') {
  haptic(kind)
  if (still()) return
  const m = moodNow()
  if (m === 'lively' && from) sparks(from)
  if (m === 'cozy') joy.dispatchEvent(new CustomEvent('joy', { detail: kind }))
}
