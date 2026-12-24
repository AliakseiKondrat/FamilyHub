import type { Expense } from '../types'
import { fromISO } from './date'

/** The month's spending told week by week, and what stands out in it. Pure numbers; the words are chosen by the screen. */
export interface WeekSum { from: number; to: number; sum: number; future: boolean; now: boolean }
export interface MonthStory {
  weeks: WeekSum[]
  /** This week (or the most expensive one of a past month) against the usual week of the month. */
  week?: { verdict: 'more' | 'less' | 'same'; index: number; cat?: string }
  /** The same stretch of the month before. */
  month?: { verdict: 'calmer' | 'busier' | 'same'; pct: number }
  top?: { cat: string; sum: number }
}

const dayOf = (e: Expense) => Number(e.date.slice(8, 10))
const sum = (l: Expense[]) => l.reduce((a, e) => a + e.amount, 0)
const byCat = (l: Expense[]) => { const m = new Map<string, number>(); for (const e of l) m.set(e.category, (m.get(e.category) ?? 0) + e.amount); return m }

export function monthStory(list: Expense[], before: Expense[], month: string, today: string): MonthStory {
  const first = fromISO(month + '-01')
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const cur = month === today.slice(0, 7), ahead = month > today.slice(0, 7)
  const now = cur ? Number(today.slice(8, 10)) : ahead ? 0 : days
  const spent = list.filter((e) => !e.income && !e.settlement)
  const weeks: WeekSum[] = []
  for (let from = 1; from <= days; from += 7) {
    // The last days of a long month belong to the fourth week and a bit: a stub of one to three days says nothing.
    const to = days - from < 10 ? days : from + 6
    weeks.push({ from, to, sum: sum(spent.filter((e) => dayOf(e) >= from && dayOf(e) <= to)), future: from > now, now: cur && now >= from && now <= to })
    if (to === days) break
  }
  const past = weeks.filter((w) => !w.future)
  const story: MonthStory = { weeks }
  const total = sum(spent)
  if (!total) return story
  const cats = [...byCat(spent)].sort((a, b) => b[1] - a[1])
  story.top = { cat: cats[0][0], sum: cats[0][1] }

  if (past.length > 1) {
    const index = cur ? past.length - 1 : past.reduce((m, w, i) => (w.sum > past[m].sum ? i : m), 0)
    const w = past[index]
    // Per day, so that a week that has only begun is compared fairly.
    const len = Math.min(w.to, now) - w.from + 1
    const others = past.filter((_, i) => i !== index)
    const usual = others.reduce((a, x) => a + x.sum, 0) / others.reduce((a, x) => a + (x.to - x.from + 1), 0)
    const mine = w.sum / len
    const verdict = mine > usual * 1.2 && w.sum > 0 ? 'more' : mine < usual * 0.8 ? 'less' : 'same'
    let cat: string | undefined
    if (verdict === 'more') {
      const here = byCat(spent.filter((e) => dayOf(e) >= w.from && dayOf(e) <= w.to))
      const otherDays = others.reduce((a, x) => a + (x.to - x.from + 1), 0)
      const rest = byCat(spent.filter((e) => dayOf(e) < w.from || dayOf(e) > w.to))
      cat = [...here].map(([c, v]) => [c, v / len - (rest.get(c) ?? 0) / otherDays] as const).sort((a, b) => b[1] - a[1])[0]?.[0]
    }
    story.week = { verdict, index, cat }
  }
  const prev = sum(before.filter((e) => !e.income && !e.settlement && dayOf(e) <= (cur ? now : 31)))
  if (prev > 0 && !ahead) {
    const pct = Math.round((total / prev - 1) * 100)
    story.month = { verdict: pct <= -8 ? 'calmer' : pct >= 8 ? 'busier' : 'same', pct: Math.abs(pct) }
  }
  return story
}
