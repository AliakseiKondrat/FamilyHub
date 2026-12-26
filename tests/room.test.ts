import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { CATALOG } from '../src/lib/catalog'
import { GAITS } from '../src/lib/gait'
import { ROOMED, ROOM_PARTS, roomLines } from '../src/lib/room'
import { PRAISED } from '../src/lib/praise'
import { THEMED } from '../src/lib/themed'
import { VOICED } from '../src/lib/voice'

const mascots = CATALOG.filter((x) => x.kind === 'mascot').map((x) => x.key).sort()
const css = readFileSync('src/moods.css', 'utf8')

describe('the mascot walks about its room', () => {
  it('every mascot has a walk of its own, and the movements it uses are drawn', () => {
    expect(Object.keys(GAITS).sort()).toEqual(mascots)
    for (const [k, g] of Object.entries(GAITS)) {
      expect(css, `${k} ${g.step}`).toContain(`.go-${g.step} .cr-all`)
      for (const a of [g.startle, ...g.habits, ...g.answers]) expect(css, `${k} ${a}`).toMatch(new RegExp(`\\.act-${a}[ ,{]`))
      expect(new Set(g.answers).size, k).toBe(5)
      expect(g.rest[1], k).toBeGreaterThan(g.rest[0])
    }
  })
  it('no two mascots walk and jump up the same way', () => {
    const ways = Object.values(GAITS).map((g) => [g.step, g.speed, g.beat, g.startle].join())
    expect(new Set(ways).size).toBe(ways.length)
    expect(GAITS.sloth.speed).toBe(Math.min(...Object.values(GAITS).map((g) => g.speed)))
  })
  it('has words for what happens there, in both languages, short enough and never said before', () => {
    for (const lang of ['ru', 'en'] as const) {
      expect(Object.keys(ROOMED[lang]).sort()).toEqual(mascots)
      const all = Object.entries(ROOMED[lang]).flatMap(([k, v]) => { const p = v.split('|'); expect(p.length, `${lang}.${k}`).toBe(ROOM_PARTS); return p })
      for (const x of all) { expect(x.trim()).toBe(x); expect(x.length, x).toBeLessThanOrEqual(46); expect(x.length, x).toBeGreaterThan(5) }
      const old = [VOICED, THEMED, PRAISED].flatMap((d) => Object.values(d[lang])).flatMap((v) => v.split('|'))
      expect([...all.filter((x, i) => all.indexOf(x) !== i), ...all.filter((x) => old.includes(x))], lang).toEqual([])
    }
    expect(['caught', 'lots', 'called', 'came', 'walk'].map((x) => roomLines('owl', x as 'lots', 'ru').length)).toEqual([3, 2, 1, 1, 1])
    expect(roomLines('owl', 'walk', 'pl')).toEqual([])
  })
})
