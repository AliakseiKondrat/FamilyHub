import { beforeAll, describe, expect, it } from 'vitest'
import { DICTS, loadLang, translate, type TKey } from '../src/i18n'
import type { Lang } from '../src/types'

const OTHERS: Lang[] = ['en', 'pl', 'es', 'it']
beforeAll(async () => { await Promise.all(OTHERS.map(loadLang)) })

describe('languages', () => {
  it('each one arrives from its own file', () => {
    for (const l of OTHERS) expect(Object.keys(DICTS[l]!).length, l).toBeGreaterThan(1000)
    expect(translate('en', 'vw.tonight.yes')).toBe('Watch it')
  })
  it('placeholders are the same as in Russian, so no number or name goes missing', () => {
    const vars = (x: string) => [...new Set(x.match(/\{\w+\}/g) ?? [])].sort().join()
    const bad: string[] = []
    // «Это сюрприз» deliberately has no name in Russian and Polish: it would need a declined form.
    for (const l of OTHERS) for (const [k, v] of Object.entries(DICTS[l]!)) if (k !== 'surpriseFor' && vars(v as string) !== vars(DICTS.ru![k as TKey]!)) bad.push(`${l}.${k}`)
    expect(bad).toEqual([])
  })
  it('nothing on screen is left untranslated', () => {
    const missing = OTHERS.flatMap((l) => Object.keys(DICTS.ru!).filter((k) => !(k in DICTS[l]!)).map((k) => `${l}.${k}`))
    expect(missing).toEqual([])
  })
})
