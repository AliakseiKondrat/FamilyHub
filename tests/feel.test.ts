import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getState, update } from '../src/store'
import { haptic, iosBeat, PATTERNS, type Feel } from '../src/lib/feel'
import { defaultDesign } from '../src/defaults'

const vibrate = vi.fn()
beforeEach(() => {
  vibrate.mockClear()
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
  update((s) => { s.design = defaultDesign() })
})

describe('vibration', () => {
  it('every character has every word, and none buzzes for longer than half a second', () => {
    for (const [mood, words] of Object.entries(PATTERNS)) for (const [k, p] of Object.entries(words)) {
      const buzz = p.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0)
      expect(buzz, `${mood}.${k}`).toBeLessThan(500)
      if (p.length) expect(p.length % 2, `${mood}.${k} ends with a vibration`).toBe(1)
    }
  })
  it('finishing feels different from deleting and from a mistake', () => {
    for (const words of Object.values(PATTERNS)) expect(new Set([words.done, words.error, words.reward].map(String)).size).toBe(3)
  })
  it('stays silent when vibration is off', () => {
    update((s) => { s.design = { ...s.design, haptics: false } })
    for (const k of Object.keys(PATTERNS.now) as Feel[]) haptic(k)
    expect(vibrate).not.toHaveBeenCalled()
  })
  it('the calm character is silent on plain touches but still answers when something is done', () => {
    update((s) => { s.design = { ...s.design, mood: 'calm' } })
    haptic('tap'); haptic('select')
    expect(vibrate).not.toHaveBeenCalled()
    haptic('done')
    expect(vibrate).toHaveBeenCalledWith(PATTERNS.calm.done)
  })
  it('can be felt: nothing is shorter than 13 ms, and what matters is longer than a touch', () => {
    for (const [mood, w] of Object.entries(PATTERNS)) {
      for (const [k, p] of Object.entries(w)) p.forEach((x, i) => { if (i % 2 === 0) expect(x, `${mood}.${k}`).toBeGreaterThanOrEqual(13) })
      expect(Math.max(...w.done), mood).toBeGreaterThan(Math.max(0, ...w.tap))
    }
  })
  it('on the iPhone important things are a burst of clicks, never more than nine', () => {
    expect(iosBeat(PATTERNS.now.select)).toHaveLength(1)
    expect(iosBeat(PATTERNS.now.tap)).toEqual([0, 28])
    for (const w of Object.values(PATTERNS)) for (const p of Object.values(w)) {
      const b = iosBeat(p)
      expect(b.length).toBeLessThanOrEqual(9)
      for (let i = 1; i < b.length; i++) expect(b[i] - b[i - 1]).toBeGreaterThanOrEqual(28)
    }
    for (const w of Object.values(PATTERNS)) expect(iosBeat(w.done).length).toBeGreaterThan(iosBeat(w.tap).length)
  })
  it('settings saved before looks existed keep the usual character', () => {
    expect(getState().design.skin).toBeUndefined()
    haptic('tap')
    expect(vibrate).toHaveBeenCalledWith(PATTERNS.now.tap)
  })
})
