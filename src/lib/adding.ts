import { useSyncExternalStore } from 'react'
import type { ModuleId } from '../types'

/*
 * «Plus» and the results of the search work over whatever is open: a thought gets written down and the person is
 * back exactly where they were. A screen only says what it is about; AddHost (screens/AddMenu.tsx) shows the sheets.
 */

/** What can be added: a section's own thing, a love note, a song for the partner, a step of the trip on screen. */
export type AddKind = ModuleId | 'note' | 'send' | 'step'
/** What the + knows about the screen it was pressed on. */
export interface AddHere {
  /** Chosen from the start. */
  kind?: AddKind
  /** What the screen fills in by itself: the day picked in the calendar, the tab of the watch list. */
  seed?: Record<string, unknown>
  /** Things only this screen can add, e.g. photos. */
  extra?: { emoji: string; label: string; run: () => void }
}
/** A record to show over the screen: goals and regular payments live in the budget but have forms of their own. */
export type RecordKind = AddKind | 'goal' | 'recurring'

export type Over = { add: AddHere } | { kind: RecordKind; id: string } | null
let over: Over = null
const listeners = new Set<() => void>()
const set = (x: Over) => { over = x; listeners.forEach((l) => l()) }

export const openAdd = (here: AddHere = {}) => set({ add: here })
export const openRecord = (kind: RecordKind, id: string) => set({ kind, id })
export const closeOver = () => set(null)
export const useOver = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => over)
