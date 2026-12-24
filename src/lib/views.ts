import { useState } from 'react'
import type { CalEvent, State, Task } from '../types'
import { visible } from '../store'
import { occursOn } from './date'

/** The tab or fold a screen was left on. Kept on this device only: a phone and an iPad may well differ. */
const KEY = 'familyhub:view:'
export function useView<T extends string>(screen: string, options: readonly T[]): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => {
    try { const x = localStorage.getItem(KEY + screen) as T | null; return x && options.includes(x) ? x : options[0] } catch { return options[0] }
  })
  return [options.includes(v) ? v : options[0], (x) => { setV(x); try { localStorage.setItem(KEY + screen, x) } catch { /* private mode */ } }]
}

export interface LineItem { id: string; at?: string; kind: 'late' | 'event' | 'task'; past: boolean; event?: CalEvent; task?: Task }

/** The day in one line: what is overdue, then everything with a time in order, then what can be done any time. */
export function dayLine(s: State, day: string, now: string): LineItem[] {
  const events = visible(s.events, s.me).filter((e) => occursOn(e.date, e.repeat, day, e.endDate))
  const tasks = visible(s.tasks, s.me).filter((k) => !k.done && k.due && k.due <= day)
  const items: LineItem[] = [
    ...tasks.filter((k) => k.due! < day).map((k) => ({ id: k.id, kind: 'late' as const, past: false, task: k })),
    ...events.map((e) => ({ id: e.id, at: e.time, kind: 'event' as const, past: !!e.time && (e.endTime && e.endTime > e.time ? e.endTime : e.time) < now, event: e })),
    ...tasks.filter((k) => k.due === day).map((k) => ({ id: k.id, at: k.time, kind: 'task' as const, past: false, task: k })),
  ]
  const rank = (x: LineItem) => (x.kind === 'late' ? 0 : x.at ? 1 : 2)
  return items.sort((a, b) => rank(a) - rank(b) || (a.at ?? '').localeCompare(b.at ?? ''))
}

/** The one thing to do now: the nearest thing still ahead by the clock, else something overdue, else anything left for today. */
export function mainThing(line: LineItem[]): LineItem | undefined {
  return line.find((x) => x.at && !x.past) ?? line.find((x) => x.kind === 'late') ?? line.find((x) => !x.past)
}

const mins = (hm: string) => +hm.slice(0, 2) * 60 + +hm.slice(3, 5)
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/**
 * When both of us are free on a day: the longest stretch between `from` and 23:00 with nothing in it for either.
 * An event without an end counts as an hour; one that runs past midnight takes the rest of the day.
 * undefined = nothing in the calendar with a time (the whole day is free), null = no stretch of at least an hour.
 */
export function bothFree(events: CalEvent[], from = '08:00'): { from: string; to: string } | null | undefined {
  const start = mins(from), end = 23 * 60
  const busy = events.filter((e) => e.time).map((e) => {
    const a = mins(e.time!)
    const b = e.endTime ? mins(e.endTime) : a + 60
    return [a, b <= a ? end : b] as const
  }).sort((x, y) => x[0] - y[0])
  if (!busy.length) return undefined
  let at = start, best: [number, number] = [0, 0]
  for (const [a, b] of [...busy, [end, end] as const]) {
    const until = Math.min(a, end)
    if (until - at > best[1] - best[0]) best = [at, until]
    at = Math.max(at, b)
  }
  return best[1] - best[0] >= 60 ? { from: hm(best[0]), to: hm(best[1]) } : null
}
