import type { Note, Recipe, WatchItem } from '../types'

/** A ready evening out of three answers: how long, how much money, home or out. Built from our own places, recipes and films first. */
export interface Wish3 { time: 'short' | 'long'; money: 'free' | 'cheap' | 'any'; where: 'home' | 'out' }
export interface Step { emoji: string; min: number; title?: string; /** A stock idea of ours: text `dp.<key>`. */ key?: string; ref?: { kind: 'place' | 'recipe' | 'watch'; id: string } }

export const HOME_IDEAS = [['🕯️', 'candles'], ['🎲', 'games'], ['💃', 'dance'], ['📸', 'photos'], ['🛁', 'spa'], ['🧩', 'puzzle'], ['🍫', 'dessert'], ['✍️', 'letters']] as const
export const OUT_FREE = [['🌉', 'walk'], ['🌌', 'stars'], ['📷', 'shoot'], ['🏞️', 'park'], ['🎧', 'headphones'], ['🧭', 'coin']] as const
export const OUT_PAID = [['☕', 'cafe'], ['🍦', 'icecream'], ['🎬', 'cinema'], ['🖼️', 'museum'], ['🎳', 'bowling'], ['🍜', 'streetfood']] as const
export const KEYS = [...HOME_IDEAS, ...OUT_FREE, ...OUT_PAID].map((x) => x[1])

const at = <T>(l: readonly T[], n: number): T | undefined => (l.length ? l[((n % l.length) + l.length) % l.length] : undefined)

export function planEvening(w: Wish3, src: { places: Note[]; recipes: Recipe[]; watch: WatchItem[] }, n: number): Step[] {
  const stock = (l: readonly (readonly [string, string])[], k: number, min: number): Step => { const x = at(l, k)!; return { emoji: x[0], key: x[1], min } }
  const steps: Step[] = []
  if (w.where === 'home') {
    const r = at(src.recipes.filter((x) => !x.someday && (w.time === 'long' || (x.minutes ?? 40) <= 45)), n)
    const f = at(src.watch.filter((x) => x.status !== 'done'), n * 3 + 1)
    // Money is about going to the shop too: a free evening is without cooking something new.
    if (r && w.money !== 'free') steps.push({ emoji: '🍳', title: r.title, min: r.minutes ?? 45, ref: { kind: 'recipe', id: r.id } })
    else steps.push(stock(HOME_IDEAS, n, 40))
    if (f && n % 4 !== 3) steps.push({ emoji: '🍿', title: f.title, min: f.kind === 'series' ? 50 : 110, ref: { kind: 'watch', id: f.id } })
    else steps.push(stock(HOME_IDEAS, n + 3, 45))
    if (w.time === 'long') steps.push(stock(HOME_IDEAS, n + 5, 40))
  } else {
    const max = w.money === 'free' ? 1 : w.money === 'cheap' ? 2 : 4
    // Ideas not tried yet come first, then the ones worth coming back to.
    const fit = src.places.filter((p) => (p.budget ?? 2) <= max && (!p.visits?.length || p.visits.some((v) => v.again)))
      .sort((a, b) => Number(!!a.visits?.length) - Number(!!b.visits?.length))
    const p = at(fit, n)
    if (p) steps.push({ emoji: p.emoji || '💕', title: p.title, min: 90, ref: { kind: 'place', id: p.id } })
    else steps.push(stock(w.money === 'free' ? OUT_FREE : OUT_PAID, n, 80))
    steps.push(stock(OUT_FREE, n + 1, 40))
    if (w.time === 'long') steps.push(w.money === 'free' ? stock(HOME_IDEAS, n, 50) : stock(OUT_PAID, n + 1, 50))
  }
  return steps.filter((x, i, all) => all.findIndex((y) => (y.key ?? y.title) === (x.key ?? x.title)) === i)
}

/** Start: 18:00 or, if that has passed, the next half hour with time to get ready. */
export function startAt(now = new Date()) {
  const m = now.getHours() * 60 + now.getMinutes()
  if (m <= 17 * 60 + 30) return '18:00'
  const x = Math.min(23 * 60, Math.ceil((m + 30) / 30) * 30)
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}
export const plus = (time: string, min: number) => { const m = (+time.slice(0, 2) * 60 + +time.slice(3) + min) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
