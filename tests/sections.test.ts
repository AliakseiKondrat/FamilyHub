import { describe, expect, it } from 'vitest'
import { LOOKS } from '../src/lib/catalog'
import { SLOTS, apart, sectionColors } from '../src/lib/sections'
import { PRESETS } from '../src/theme'

const HOME = PRESETS.indigo
describe('colours of the sections', () => {
  it('no two sections look alike in any theme', () => {
    for (const [id, look] of Object.entries(LOOKS)) {
      const c = sectionColors(look, HOME), k = Object.keys(c)
      expect(k.length).toBe(19)
      for (const x of k) for (const y of k) if (x < y) expect(apart(c[x], c[y]), `${id}: ${x} and ${y}`).toBeGreaterThan(0.07)
    }
  })
  it('today wears the colour of the theme', () => {
    expect(sectionColors({}, HOME).today).toEqual(HOME)
    for (const l of Object.values(LOOKS)) if (l.headers) expect(sectionColors(l, HOME).today).toEqual(l.headers)
  })
  it('a section keeps its hue from theme to theme, at most one gives way to today', () => {
    const plain = sectionColors({}, HOME)
    for (const [id, l] of Object.entries(LOOKS)) {
      const c = sectionColors(l, HOME)
      expect(Object.keys(SLOTS).filter((k) => apart(c[k], plain[k]) > 0.1).length, id).toBeLessThanOrEqual(2)
      for (const p of Object.values(c)) for (const x of p) expect(x).toMatch(/^#[\da-f]{6}$/i)
    }
  })
})
