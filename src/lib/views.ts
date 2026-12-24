import type { CalEvent, State, Task } from '../types'
import { visible } from '../store'
import { occursOn } from './date'

/** Screens that can be shown in more than one way; the first of each is how it has always been. */
export const VIEWS = {
  today: ['blocks', 'focus', 'line'],
  groceries: ['sections', 'shop', 'tiles'],
  watch: ['posters', 'tonight', 'shelves'],
} as const
export type ViewScreen = keyof typeof VIEWS
export type ViewOf<K extends ViewScreen> = (typeof VIEWS)[K][number]

export function viewOf<K extends ViewScreen>(s: State, k: K): ViewOf<K> {
  const v = s.prefs.views?.[k]
  return ((VIEWS[k] as readonly string[]).includes(v ?? '') ? v : VIEWS[k][0]) as ViewOf<K>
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
