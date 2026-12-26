import { describe, expect, it } from 'vitest'
import { CATALOG, LOOKS, SCENES, isCulture, landscape } from '../src/lib/catalog'
import { RARITIES, isTheme, rarityOf, themesOf } from '../src/lib/rarity'

describe('levels of themes', () => {
  it('every theme of ours stands on exactly one level, none is lost', () => {
    const ours = CATALOG.filter((i) => isTheme(i) && !isCulture(i)).map((i) => i.id)
    expect(RARITIES.flatMap(themesOf).map((i) => i.id).sort()).toEqual([...ours].sort())
    for (const r of RARITIES) expect(themesOf(r).length, r).toBeGreaterThan(2)
  })
  it('a level keeps its promise: each next one has everything of the one before', () => {
    for (const i of CATALOG.filter(isTheme)) {
      const l = LOOKS[i.key], n = RARITIES.indexOf(rarityOf(i.id))
      if (i.key !== 'classic') expect(l.wall, i.id).toBeTruthy()
      if (n >= 1) expect(l.decor, i.id).toBeTruthy()
      if (n >= 2) { expect(l.ambient, i.id).toBeTruthy(); expect(SCENES[l.scene!]?.bg, i.id).toBeTruthy(); expect(landscape(l.scene!).length, i.id).toBeGreaterThan(40) }
      expect(!!l.sky, i.id).toBe(n === 3)
    }
  })
  it('levels do not touch who gets what: free themes stay free', () => {
    for (const id of ['theme:classic', 'theme:paper', 'theme:mint', 'theme:newyear', 'atmo:midnight', 'atmo:lapland']) expect(CATALOG.find((i) => i.id === id)?.rule, id).toBeUndefined()
  })
})
