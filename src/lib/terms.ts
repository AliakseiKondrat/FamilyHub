import type { State, Term } from '../types'
import { guessCategory } from './categories'

/*
 * Our own words for things: «фрытки» = замороженная картошка фри. The list keeps the word you wrote;
 * the shelf, the picture and «is it already on the list?» come from what it means.
 */

const norm = (x: string) => x.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** The term a title is (or contains as whole words); the longest one wins. */
export function termOf(terms: Term[], title: string): Term | undefined {
  const t = ` ${norm(title)} `
  return terms.filter((x) => norm(x.word) && t.includes(` ${norm(x.word)} `)).sort((a, b) => norm(b.word).length - norm(a.word).length)[0]
}

/** What the title stands for in plain words, for guessing a shelf or a picture. */
export function plain(terms: Term[], title: string) {
  const x = termOf(terms, title)
  return x ? x.meaning || title : title
}

/** «Фрытки» and «замороженная картошка фри» are one and the same thing on the list. */
export function sameThing(terms: Term[], a: string, b: string) {
  const full = (x: string) => { const m = terms.find((k) => norm(k.word) === norm(x)); return norm(m?.meaning || x) }
  return norm(a) === norm(b) || full(a) === full(b)
}

/** The shelf for a title: ours if we said so, else guessed from the meaning; hidden shelves fall back to «other». */
export function shelfOf(s: Pick<State, 'terms' | 'groceryCats'>, title: string): string {
  const cats = s.groceryCats.filter((c) => !c.hidden).map((c) => c.id)
  const own = termOf(s.terms, title)?.category
  const guess = own && cats.includes(own) ? own : guessCategory(plain(s.terms, title))
  return cats.includes(guess) ? guess : 'other'
}
