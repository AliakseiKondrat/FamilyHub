import type { Character } from '../types'
import { getState } from '../store'
import { inTelegram, telegramFeel, telegramHaptics } from './telegram'
import { claimTick, scriptedClickCounts, startFingerTicks } from './fingertick'
import { detectDevice } from './platform'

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

/**
 * Milliseconds: vibrate, pause, vibrate… An empty list is a deliberate silence.
 * Nothing under 30 ms: Telegram's own table for phones with a plain motor starts at 30 for a choice and 50–80 for a press
 * (BotWebViewVibrationEffect.fallbackTimings); shorter ones end before such a motor has spun up.
 */
export const PATTERNS: Record<Character, Record<Feel, number[]>> = {
  now: { tap: [40], select: [30], done: [45, 60, 75], delete: [65], error: [60, 70, 60], reward: [45, 55, 45, 55, 110], long: [55] },
  calm: { tap: [], select: [], done: [40], delete: [35], error: [45, 90, 45], reward: [40, 80, 40], long: [35] },
  lively: { tap: [45], select: [32], done: [40, 45, 40, 45, 80], delete: [80], error: [60, 50, 60, 50, 60], reward: [40, 45, 45, 45, 55, 45, 130], long: [60] },
  cozy: { tap: [36], select: [30], done: [50, 100, 85], delete: [50, 75, 35], error: [60, 110, 60], reward: [50, 100, 85, 220, 50, 100, 95], long: [55] },
}

/**
 * How this device can vibrate at all:
 *   vibrate — Android (also inside Telegram: its own shortest touches last 7 ms, ours can be longer);
 *   telegram — the mini app on an iPhone: the real thing, for swipes and long presses too;
 *   clicks — iPhone up to iOS 26.4: a script may press the system switch, several times in a row;
 *   finger — iPhone since iOS 26.5: one click, only from a finger on a button (see fingertick.ts);
 *   none — iPad and computers have no motor, an iPhone before iOS 17.4 has no such switch.
 */
export type Way = 'vibrate' | 'telegram' | 'clicks' | 'finger' | 'none'
let apple: Way | undefined
export function wayToFeel(): Way {
  if (telegramHaptics() && !(detectDevice() === 'android' && 'vibrate' in navigator)) return 'telegram'
  if ('vibrate' in navigator) return 'vibrate'
  if (detectDevice() !== 'ios' || !('switch' in HTMLInputElement.prototype)) return 'none'
  return (apple ??= scriptedClickCounts() ? 'clicks' : 'finger')
}

// Up to iOS 26.4: toggling a native <input switch> from a script plays the system haptic. One click, one strength.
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
    const n = p[i] >= 60 ? 3 : p[i] >= 34 ? 2 : 1
    for (let k = 0; k < n; k++) out.push(at + k * 28)
    at += (n - 1) * 28 + (p[i + 1] ?? 0) + 40
  }
  return out.slice(0, 9)
}

/** What may interrupt what. A new vibration cuts off the one before it, so a mere touch must not cut off a reward. */
const WEIGHT: Record<Feel, number> = { select: 0, tap: 0, long: 1, delete: 2, done: 3, error: 4, reward: 5 }
let playing = { until: 0, weight: 0 }
/** Has anything spoken since the finger pressed? */
let spoke = false

export function haptic(kind: Feel = 'tap') {
  // Nobody is glad about a mistake: the mascot goes quiet at once.
  if (kind === 'error') joy.dispatchEvent(new Event('hush'))
  spoke = true
  if (!getState().design.haptics) return
  const p = PATTERNS[moodNow()][kind]
  if (!p.length) return
  const way = wayToFeel()
  if (way === 'none') return
  if (way === 'finger') { claimTick(); return }
  const now = Date.now()
  if (now < playing.until && WEIGHT[kind] < playing.weight) return
  playing = { until: now + p.reduce((x, y) => x + y, 0), weight: WEIGHT[kind] }
  if (way === 'telegram') telegramFeel(kind)
  else if (way === 'vibrate') navigator.vibrate(p)
  else for (const at of iosBeat(p)) if (at) setTimeout(iosTick, at); else iosTick()
}

const PRESSED = 'button, a[href], [role="button"], [role="switch"], .tap'
/**
 * Every press answers. Most rows, tiles and links only open something and never asked for vibration themselves,
 * so whatever stayed quiet by the end of the press gets a plain tap (and in the calm character stays quiet).
 */
export function pressed(e: MouseEvent) {
  const el = (e.target as Element | null)?.closest?.(PRESSED)
  if (!el || el.matches(':disabled, [aria-disabled="true"]')) return
  spoke = false
  setTimeout(() => { if (!spoke && !e.defaultPrevented) haptic('tap') }, 0)
}

/** Once, when the app starts. */
export function startFeel() {
  // Telegram's script arrives later and brings its own way, so this one is chosen by the first press, not here.
  window.addEventListener('click', (e) => { if (e.isTrusted && wayToFeel() !== 'finger') pressed(e) }, true)
  if (!inTelegram() && wayToFeel() === 'finger') startFingerTicks(() => getState().design.haptics && PATTERNS[moodNow()].tap.length > 0)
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
