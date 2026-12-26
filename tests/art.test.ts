import { describe, expect, it } from 'vitest'
import { ART } from '../src/lib/art'
import { ACHIEVEMENTS, CHAINS, MEDALS } from '../src/lib/progression'
import { CARDS, CATALOG, FLAMES, FRAMES, LOOKS, PIGGIES, SCENES, landscape } from '../src/lib/catalog'
import { CULTURES } from '../src/lib/cultures'
import { CRITTERS } from '../src/lib/critters'
import { WEAR } from '../src/lib/wear'
import { STATUS_GROUPS, defaultPrefs, upgradePrefs } from '../src/defaults'

/** Dots and little stars are drawn by the font itself: they are not emoji. */
const SIGNS = ['●', '✦', '✧', '•']
const good = (svg: string | undefined) => !!svg && svg.length > 40 && !/NaN|undefined|null/.test(svg)

describe('the collection is drawn', () => {
  it('has a drawing for every picture it shows, countries included', () => {
    const used = new Set<string>()
    for (const l of Object.values(LOOKS)) { if (l.decor) used.add(l.decor); l.ambient?.glyphs.forEach((g) => used.add(g)) }
    for (const c of CULTURES) [...c.glyphs, ...c.deco].forEach((g) => used.add(g))
    for (const c of Object.values(CARDS)) [c.frame, c.branch].forEach((g) => g && used.add(g))
    for (const p of Object.values(PIGGIES)) if (p.emoji) used.add(p.emoji)
    for (const f of Object.values(FLAMES)) { expect(f.fire ?? f.glyph).toBeTruthy(); if (f.glyph) used.add(f.glyph) }
    for (const f of Object.values(FRAMES)) for (const g of [f.deco, f.orbit]) if (g) used.add(g)
    expect([...used].filter((g) => !SIGNS.includes(g) && !good(ART[g]))).toEqual([])
  })
  it('has a landscape for every scene and every country', () => {
    const keys = [...CATALOG.filter((i) => i.kind === 'scene' && i.key !== 'none').map((i) => i.key), ...CULTURES.map((c) => `c-${c.code}`)]
    expect(keys.filter((k) => !SCENES[k]?.bg || !good(landscape(k)))).toEqual([])
  })
  it('has something for New Year on every shelf, free for everyone', () => {
    const ny = ['theme:newyear', 'atmo:midnight', 'atmo:lapland', 'mascot:snowman', 'mascot:deer', 'hat:santa', 'hat:lights', 'scene:newyear', 'scene:fireworks', 'scene:lapland', 'frame:newyear', 'flame:sparkler', 'card:newyear', 'piggy:sleigh']
    for (const id of ny) { const it = CATALOG.find((i) => i.id === id); expect(it, id).toBeTruthy(); expect(it!.rule?.m ?? 'free', id).toBe('free') }
    for (const k of ['snowman', 'deer']) expect(CRITTERS[k], k).toBeTruthy()
    for (const k of ['santa', 'lights']) expect(WEAR[k], k).toBeTruthy()
  })
})

describe('statuses', () => {
  const d = defaultPrefs().statusPresets
  it('every ready-made one of mine stands in one group, ids and names never repeat', () => {
    const groups = Object.values(STATUS_GROUPS).flat() as string[]
    expect(d.filter((p) => !p.together).map((p) => p.id).sort()).toEqual([...groups].sort())
    expect(new Set(d.map((p) => p.id)).size).toBe(d.length)
    expect(new Set(d.map((p) => `${p.together}${p.label}`)).size).toBe(d.length)
  })
  it('an older list gets the new ones once, keeps its own, and a removed one does not come back', () => {
    const old = { statusPresets: [{ id: 'work', emoji: '💼', label: 'Работаю' }, { id: 'x1', emoji: '🎣', label: 'На рыбалке' }, { id: 'x2', emoji: '🚶', label: 'гуляю' }], presetsAdded: ['rest'] }
    const one = upgradePrefs(old)
    expect(one.statusPresets.slice(0, 3)).toEqual(old.statusPresets)
    expect(one.statusPresets.some((p) => p.id === 'meet')).toBe(true)
    expect(one.statusPresets.some((p) => p.id === 'walk')).toBe(false)
    expect(one.statusPresets.some((p) => p.id === 'rest')).toBe(false)
    const less = { ...one, statusPresets: one.statusPresets.filter((p) => p.id !== 'meet') }
    expect(upgradePrefs(less).statusPresets).toEqual(less.statusPresets)
  })
})

describe('rewards are drawn too', () => {
  it('has a drawing for every achievement, chain, medal and offered avatar', () => {
    const used = [...ACHIEVEMENTS, ...CHAINS].map((x) => x.emoji).concat(MEDALS, ['🔒', '🔓', '🏷️', '🏅', '🏆', '🙂', '😊', '🧔', '👩', '👨', '👱‍♀️', '👱‍♂️', '👩‍🦰', '🧑‍🦱', '🧑', '🦊', '🐻', '🐰', '🐱', '🌸', '🌙', '⭐️', '☀️'])
    expect(used.filter((g) => !good(ART[g]))).toEqual([])
  })
})
