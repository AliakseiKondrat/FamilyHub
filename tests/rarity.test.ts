import { describe, expect, it } from 'vitest'
import { CATALOG, LOOKS, SCENES, isCulture, landscape } from '../src/lib/catalog'
import { AURA, MAGIC, RARITIES, isTheme, moves, rarityOf, themesOf } from '../src/lib/rarity'
import { ART } from '../src/lib/art'

describe('levels of things', () => {
  const things = CATALOG.filter((i) => !isTheme(i)), kinds = [...new Set(things.map((i) => i.kind))]
  it('every shelf has something on every level', () => {
    for (const k of kinds) for (const r of RARITIES) expect(things.filter((i) => i.kind === k && rarityOf(i.id) === r).length, `${k} ${r}`).toBeGreaterThan(r === 'legendary' ? 1 : 2)
  })
  it('what is called epic or legendary moves, what is common or rare stands still, and only legendary things answer', () => {
    for (const i of things) {
      const n = RARITIES.indexOf(rarityOf(i.id))
      expect(moves(i), i.id).toBe(n >= 2)
      expect(!!MAGIC[i.id], i.id).toBe(n === 3)
    }
  })
  it('magic belongs to real things and is drawn', () => {
    const ids = CATALOG.map((i) => i.id)
    expect(Object.keys(MAGIC).filter((x) => !ids.includes(x))).toEqual([])
    expect(Object.keys(AURA).filter((x) => !ids.includes(`mascot:${x}`))).toEqual([])
    expect([...Object.values(MAGIC).flat(), ...Object.values(AURA)].filter((g) => !ART[g])).toEqual([])
  })
  it('the more an answer costs, the later it opens: legendary things are never free, unless it is New Year', () => {
    for (const i of things) if (rarityOf(i.id) === 'legendary' && i.id !== 'scene:fireworks') expect(i.rule?.price ?? 0, i.id).toBeGreaterThanOrEqual(250)
    expect(new Set(CATALOG.map((i) => i.id)).size).toBe(CATALOG.length)
  })
})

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
