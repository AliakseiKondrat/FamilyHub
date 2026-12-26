import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CATALOG } from '../src/lib/catalog'
import { PRAISED, PRAISE_PARTS, praise } from '../src/lib/praise'
import { THEMED } from '../src/lib/themed'
import { VOICED } from '../src/lib/voice'

describe('the mascot is glad in many words', () => {
  it('every mascot has all the lines in both languages, and they fit the bubble', () => {
    const all = CATALOG.filter((x) => x.kind === 'mascot').map((x) => x.key).sort()
    for (const [lang, d] of Object.entries(PRAISED)) {
      expect(Object.keys(d).sort(), lang).toEqual(all)
      for (const [k, v] of Object.entries(d)) {
        const p = v.split('|')
        expect(p.length, `${lang}.${k}`).toBe(PRAISE_PARTS)
        for (const x of p) { expect(x.trim(), `${lang}.${k}`).toBe(x); expect(x.length, `${lang}.${k}: ${x}`).toBeLessThanOrEqual(42); expect(x.length, x).toBeGreaterThan(3) }
      }
    }
  })
  it('no line is said twice, by anyone, anywhere', () => {
    for (const lang of ['ru', 'en'] as const) {
      const l = Object.values(PRAISED[lang]).flatMap((v) => v.split('|'))
      const old = [VOICED[lang], THEMED[lang]].flatMap((d) => Object.values(d)).flatMap((v) => v.split('|'))
      expect([...l.filter((x, i) => l.indexOf(x) !== i), ...l.filter((x) => old.includes(x))], lang).toEqual([])
    }
  })
  it('keeps to the occasion and stays plain in other languages', () => {
    expect(['done', 'bought', 'clear', 'pet'].map((x) => praise('fox', x as 'done', 'ru').length)).toEqual([10, 2, 2, 4])
    expect(praise('fox', 'done', 'pl')).toEqual([])
  })
})

describe('never the same thing again and again', () => {
  beforeEach(() => { localStorage.clear(); vi.resetModules() })
  const lines = praise('fox', 'done', 'ru')
  it('says every line once before any comes back, even when the app is reopened', async () => {
    const heard: string[] = []
    for (let i = 0; i < lines.length; i++) {
      vi.resetModules() // reopened
      heard.push((await import('../src/lib/praise')).fresh(lines)!)
    }
    expect(new Set(heard).size).toBe(lines.length)
    // The second round does not begin with what was just said.
    const { fresh } = await import('../src/lib/praise')
    expect(heard.slice(-5)).not.toContain(fresh(lines))
  })
  it('two lines take turns; nothing to say gives null; spoilt memory does not break it', async () => {
    localStorage.setItem('fh-said', '{"a":1}')
    const { fresh } = await import('../src/lib/praise')
    const l = ['раз', 'два'], h = Array.from({ length: 6 }, () => fresh(l))
    for (let i = 1; i < 6; i++) expect(h[i]).not.toBe(h[i - 1])
    expect(fresh([])).toBeNull()
  })
})
