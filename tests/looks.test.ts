import { describe, expect, it } from 'vitest'
import { CATALOG, LOOKS } from '../src/lib/catalog'
import { contrast, readable } from '../src/lib/contrast'

describe('themes', () => {
  it('no theme was lost: every theme and atmosphere in the catalogue has its colours', () => {
    const keys = CATALOG.filter((x) => x.kind === 'theme' || x.kind === 'atmo').map((x) => x.key)
    expect(keys.length).toBeGreaterThan(100)
    for (const k of keys) expect(LOOKS[k], k).toBeTruthy()
  })
  it('links and buttons can be read on every theme, light and dark', () => {
    for (const [k, l] of Object.entries(LOOKS)) for (const pal of [l.light, l.dark]) {
      if (!pal[0]) continue
      expect(contrast(readable(pal[3], pal[1]), pal[1]), k).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('leaves a colour alone when it already reads well', () => {
    expect(readable('#0a5fd6', '#ffffff')).toBe('#0a5fd6')
  })
})
