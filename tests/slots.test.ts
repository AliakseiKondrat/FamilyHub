import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DICTS } from '../src/i18n'

/** Texts where the braces themselves are meant to be read («write {q} where the title goes»). */
const LITERAL = new Set(['wt.mySitesHint'])
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []))

describe('texts with slots', () => {
  // A page once stood under the heading «Потрогай: {name}»: its key had been given to another text.
  it('are never asked for without what goes into them', () => {
    const ru = DICTS.ru as Record<string, string>, bad: string[] = []
    for (const f of files('src')) {
      for (const m of readFileSync(f, 'utf8').matchAll(/\bt\('([\w.-]+)'\)/g)) {
        if (!LITERAL.has(m[1]) && /\{\w+\}/.test(ru[m[1]] ?? '')) bad.push(`${f}: ${m[1]} «${ru[m[1]]}»`)
      }
    }
    expect(bad).toEqual([])
  })
})
