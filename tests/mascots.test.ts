import { describe, expect, it } from 'vitest'
import { CATALOG } from '../src/lib/catalog'
import { CRITTERS } from '../src/lib/critters'
import { WEAR } from '../src/lib/wear'

const keys = (kind: string) => CATALOG.filter((i) => i.kind === kind).map((i) => i.key)
describe('the drawn mascots', () => {
  it('every mascot of the collection is drawn', () => { expect(keys('mascot').filter((k) => !CRITTERS[k])).toEqual([]) })
  it('everything it can wear is drawn', () => { expect(keys('hat').filter((k) => k !== 'none' && !WEAR[k])).toEqual([]) })
  it('clothes have their places on every body', () => {
    for (const [k, c] of Object.entries(CRITTERS)) {
      expect(c.top.y, k).toBeLessThan(c.eyes.y)
      expect(c.side.y, k).toBeLessThan(c.eyes.y)
      expect(c.neck.y, k).toBeGreaterThan(c.eyes.y + 20)
      expect(c.ears.dx, k).toBeGreaterThan(c.eyes.dx + c.eyes.r)
    }
  })
})
