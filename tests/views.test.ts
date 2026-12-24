import { describe, expect, it } from 'vitest'
import { base, getState, update } from '../src/store'
import { dayLine, mainThing, VIEWS, viewOf } from '../src/lib/views'
import { nextEpisode } from '../src/screens/Watch'
import type { State } from '../src/types'

const day = '2026-12-24'
const make = (f: (s: State) => void) => { update((s) => { s.me = 'a'; s.events = []; s.tasks = []; f(s) }); return getState() }
const ev = (title: string, time?: string, more = {}) => ({ ...base('a'), title, date: day, time, repeat: 'none', who: 'both', ...more }) as never
const task = (title: string, due: string, more = {}) => ({ ...base('a'), title, due, done: false, repeat: 'none', who: 'both', ...more }) as never

describe('ways to show a screen', () => {
  it('nothing changes until somebody picks another way, and an unknown value is ignored', () => {
    update((s) => { s.prefs.views = undefined })
    for (const k of Object.keys(VIEWS) as (keyof typeof VIEWS)[]) expect(viewOf(getState(), k)).toBe(VIEWS[k][0])
    update((s) => { s.prefs.views = { today: 'something-old' } })
    expect(viewOf(getState(), 'today')).toBe('blocks')
  })
  it('the day goes overdue → by the clock → any time', () => {
    const s = make((st) => { st.events = [ev('Dinner', '19:30'), ev('Yoga', '08:00')]; st.tasks = [task('Bread', day), task('Filter', '2026-12-22'), task('Call', day, { time: '12:00' })] })
    expect(dayLine(s, day, '10:00').map((x) => (x.event ?? x.task)!.title)).toEqual(['Filter', 'Yoga', 'Call', 'Dinner', 'Bread'])
  })
  it('the main thing is the next one by the clock, not one that has passed', () => {
    const s = make((st) => { st.events = [ev('Yoga', '08:00'), ev('Dinner', '19:30')]; st.tasks = [task('Filter', '2026-12-22')] })
    expect(mainThing(dayLine(s, day, '10:00'))?.event?.title).toBe('Dinner')
    expect(mainThing(dayLine(s, day, '22:00'))?.task?.title).toBe('Filter')
  })
  it('an event still going on is not past, done tasks and the partner’s secrets stay out', () => {
    const s = make((st) => {
      st.events = [ev('Work', '09:00', { endTime: '18:00' })]
      st.tasks = [task('Done', day, { done: true }), { ...(task('Surprise', day) as object), createdBy: 'j', surpriseFor: 'a' } as never]
    })
    const line = dayLine(s, day, '12:00')
    expect(line.map((x) => [x.id === line[0].id, x.past])).toEqual([[true, false]])
  })
  it('one more episode', () => {
    expect(nextEpisode({ season: 2, episode: 4 } as never)).toMatchObject({ season: 2, episode: 5 })
    expect(nextEpisode({} as never)).toMatchObject({ season: 1, episode: 2 })
  })
})
