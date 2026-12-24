import { expect, it } from 'vitest'
import { safeUrl } from '../src/lib/link'

it('opens web, mail and phone links, completes a bare site, refuses the rest', () => {
  expect(safeUrl('https://a.pl/x')).toBe('https://a.pl/x')
  expect(safeUrl(' kino.pl/film ')).toBe('https://kino.pl/film')
  expect(safeUrl('kino.pl:8080/a')).toBe('https://kino.pl:8080/a')
  expect(safeUrl('tel:+48123')).toBe('tel:+48123')
  for (const x of ['javascript:alert(1)', 'JavaScript:alert(1)//a.pl', 'data:text/html,x', 'просто текст', 'слово', '', undefined]) expect(safeUrl(x), String(x)).toBeUndefined()
})
