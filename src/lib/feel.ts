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
  now: { tap: [18], select: [14], done: [22, 60, 36], delete: [36], error: [34, 70, 34], reward: [26, 55, 26, 55, 64], long: [32] },
  calm: { tap: [], select: [], done: [22], delete: [20], error: [28, 90, 28], reward: [22, 80, 22], long: [20] },
  lively: { tap: [22], select: [15], done: [22, 38, 22, 38, 48], delete: [50], error: [42, 50, 42, 50, 42], reward: [24, 42, 28, 42, 34, 42, 85], long: [38] },
  cozy: { tap: [16], select: [13], done: [30, 100, 54], delete: [28, 75, 18], error: [36, 110, 36], reward: [30, 100, 54, 220, 30, 100, 62], long: [34] },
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

/** The iPhone only has the one light click. A longer buzz becomes a dense burst of them, which the hand feels as one stronger knock. */
export function iosBeat(p: number[]): number[] {
  const out: number[] = []
  let at = 0
  for (let i = 0; i < p.length; i += 2) {
    const n = p[i] >= 40 ? 3 : p[i] >= 16 ? 2 : 1
    for (let k = 0; k < n; k++) out.push(at + k * 28)
    at += (n - 1) * 28 + (p[i + 1] ?? 0) + 40
  }
  return out.slice(0, 9)
}

export function haptic(kind: Feel = 'tap') {
  // Nobody is glad about a mistake: the mascot goes quiet at once.
  if (kind === 'error') joy.dispatchEvent(new Event('hush'))
  if (!getState().design.haptics) return
  const p = PATTERNS[moodNow()][kind]
  if (!p.length) return
  if (telegramFeel(kind)) return
  if (navigator.vibrate) { navigator.vibrate(p); return }
  for (const at of iosBeat(p)) if (at) setTimeout(iosTick, at); else iosTick()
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
