import { describe, expect, it } from 'vitest'
import { CATALOG } from '../src/lib/catalog'
import { THEMED, THEME_PARTS, themedLines, themesNow } from '../src/lib/themed'
import { VOICED } from '../src/lib/voice'
import { getState } from '../src/store'

describe('the mascot talks about the moment', () => {
  it('every mascot of the collection has all the lines in both languages, and they fit the bubble', () => {
    const all = CATALOG.filter((x) => x.kind === 'mascot').map((x) => x.key).sort()
    for (const [lang, d] of Object.entries(THEMED)) {
      expect(Object.keys(d).sort(), lang).toEqual(all)
      for (const [k, v] of Object.entries(d)) {
        const p = v.split('|')
        expect(p.length, `${lang}.${k}`).toBe(THEME_PARTS)
        for (const x of p) { expect(x.trim(), `${lang}.${k}`).toBe(x); expect(x.length, `${lang}.${k}: ${x}`).toBeLessThanOrEqual(45); expect(x.length).toBeGreaterThan(5) }
      }
    }
    for (const d of Object.values(VOICED)) expect(Object.keys(d).sort()).toEqual(all)
  })
  it('no line is said by two animals', () => {
    for (const d of Object.values(THEMED)) { const l = Object.values(d).flatMap((v) => v.split('|')); expect(l.filter((x, i) => l.indexOf(x) !== i)).toEqual([]) }
  })
  it('knows the season, the hour and the holiday', () => {
    const s = { ...getState(), trips: [], since: undefined }
    expect(themesNow(s, new Date(2026, 11, 26, 20))).toEqual(['newyear', 'evening', 'weekend', 'winter'])
    expect(themesNow(s, new Date(2027, 6, 7, 8))).toEqual(['morning', 'summer'])
    expect(themesNow(s, new Date(2027, 1, 12, 14))).toEqual(['love', 'winter'])
    expect(themedLines('fox', 'ru', ['newyear'])).toHaveLength(2)
    expect(themedLines('fox', 'pl', ['newyear'])).toEqual([])
  })
})
