import { describe, expect, it } from 'vitest'
import { LOOKS } from '../src/lib/catalog'
import { WALL_TOP, wallSum } from '../src/lib/walltop'

describe('the top edge of the screen', () => {
  it('knows the colour of every wallpaper as it is now (else run scripts/wall-top.mjs)', () => {
    const stale = Object.entries(LOOKS).filter(([k, l]) => l.wall && WALL_TOP[k]?.[2] !== wallSum(l.wall)).map(([k]) => k)
    expect(stale).toEqual([])
  })
})
