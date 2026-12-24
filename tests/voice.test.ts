import { describe, expect, it } from 'vitest'
import { CATALOG } from '../src/lib/catalog'
import { say, VOICED } from '../src/lib/voice'

const mascots = CATALOG.filter((x) => x.kind === 'mascot').map((x) => x.key)

describe('the mascot as the voice', () => {
  it('every line has all fourteen parts and fits a bubble', () => {
    for (const [lang, d] of Object.entries(VOICED)) for (const [k, v] of Object.entries(d)) {
      const p = v.split('|')
      expect(p.length, `${lang}.${k}`).toBe(14)
      for (const x of p) expect(x.trim().length, `${lang}.${k}: ${x}`).toBeGreaterThan(1)
      expect(Math.max(...p.map((x) => x.length)), `${lang}.${k}`).toBeLessThanOrEqual(56)
    }
  })
  it('no two animals share a voice', () => {
    for (const d of Object.values(VOICED)) {
      const hellos = Object.values(d).map((v) => v.split('|')[0])
      expect(new Set(hellos).size).toBe(hellos.length)
    }
  })
  it('both languages voice the same animals, all of them real mascots', () => {
    expect(Object.keys(VOICED.en).sort()).toEqual(Object.keys(VOICED.ru).sort())
    for (const k of Object.keys(VOICED.ru)) expect(mascots).toContain(k)
  })
  it('a mascot without lines of its own still speaks; other languages stay plain', () => {
    for (const k of mascots) expect(say(k, 'glad', 'ru', 7)).toBeTruthy()
    expect(say('fox', 'lead', 'pl')).toBeNull()
  })
})
