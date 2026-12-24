import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getState, update } from '../src/store'
import { haptic, PATTERNS, type Feel } from '../src/lib/feel'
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
  it('settings saved before looks existed keep the app as it was', () => {
    expect(getState().design.skin).toBeUndefined()
    haptic('tap')
    expect(vibrate).toHaveBeenCalledWith([8])
  })
})
