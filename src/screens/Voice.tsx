import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { getState, useApp, visible } from '../store'
import { useT } from '../i18n'
import { ITEMS } from '../lib/catalog'
import { activeHat, activeMascot } from '../lib/unlocks'
import { joy } from '../lib/feel'
import { say, type Line } from '../lib/voice'
import { themedLines, themesNow } from '../lib/themed'
import { fresh, praise, type Praise } from '../lib/praise'
import { roomLines, type RoomLine } from '../lib/room'
import { ACT_MS, type Act } from '../lib/gait'
import { today } from '../lib/date'
import type { State } from '../types'
import { Critter } from './Critter'

const three = (kind: string, line: 'glad' | 'tap', lang: State['lang']) => [0, 1, 2].map((n) => say(kind, line, lang, n)).filter((x): x is string => !!x)

/** How much is left: the shopping list, and my tasks up to today. */
const left = (s: State) => ({
  bought: visible(s.groceries, s.me).filter((x) => !x.done).length,
  clear: visible(s.tasks, s.me).filter((x) => !x.done && x.due && x.due <= today() && (x.assignee === s.me || x.assignee === 'both')).length,
})

/** The couple's mascot as the app's voice: its name and lines, or null when the mascot is switched off. */
export function useVoice() {
  const s = useApp()
  const t = useT()
  if (!s.game.enabled || !s.game.mascot) return null
  const item = ITEMS[activeMascot(s)]
  return {
    kind: item.key, emoji: item.emoji, name: s.game.mascotName || t('us.mascotDefault'),
    say: (line: Line, n = 0) => say(item.key, line, s.lang, n),
    /** Petted: its own answers, now and then words about the moment. Asked once per touch: every call is a new line. */
    answer: () => fresh((Math.random() < 0.3 && themedLines(item.key, s.lang, themesNow(s))) || [...three(item.key, 'tap', s.lang), ...praise(item.key, 'pet', s.lang)]),
    /** About what is going on in its room; null where it has no words for it. */
    room: (what: RoomLine) => fresh(roomLines(item.key, what, s.lang)),
    /** Glad for you: about what has just been done, now and then about the moment. */
    cheer: (what: Praise) => {
      if (what !== 'done') return fresh(praise(item.key, what, s.lang))
      return fresh((Math.random() < 0.2 && themedLines(item.key, s.lang, themesNow(s))) || [...three(item.key, 'glad', s.lang), ...praise(item.key, 'done', s.lang)])
    },
    /** Left alone: how it is, or something about the season, a holiday, a trip. Another line in the morning, by day and in the evening. */
    mood: (mood: 'happy' | Line) => {
      const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000)
      const part = now.getHours() < 11 ? 0 : now.getHours() < 18 ? 1 : 2
      const own = mood === 'happy' ? say(item.key, 'glad', s.lang, day) : say(item.key, mood, s.lang)
      if (mood !== 'happy' && mood !== 'waiting') return own
      const all = [...themedLines(item.key, s.lang, themesNow(s, now)), own]
      return all[(day * 3 + part) % all.length]
    },
  }
}

/** Little things a living creature does while nobody looks. */
const IDLE: Act[] = ['hop', 'look', 'tilt', 'stretch']
export type { Act }
export function useAlive(on: boolean) {
  const [act, setAct] = useState<Act>('')
  const off = useRef<ReturnType<typeof setTimeout>>()
  const play = (a: Act, len = ACT_MS[a] ?? 900) => {
    clearTimeout(off.current)
    setAct('')
    // A frame in between, so the same movement can play twice in a row.
    requestAnimationFrame(() => setAct(a))
    off.current = setTimeout(() => setAct(''), len)
  }
  useEffect(() => {
    if (!on) return
    let id: ReturnType<typeof setTimeout>
    const next = () => { id = setTimeout(() => { if (!document.hidden) play(IDLE[Math.floor(Math.random() * IDLE.length)]); next() }, 4500 + Math.random() * 6000) }
    next()
    return () => { clearTimeout(id); clearTimeout(off.current) }
  }, [on]) // eslint-disable-line react-hooks/exhaustive-deps
  return { act, play }
}

/** The mascot in its clothes, small: beside a tip, in a corner. */
export function MascotFace({ size, act = '' }: { size: number; act?: Act }) {
  const v = useVoice()
  const hat = ITEMS[activeHat(useApp())]?.key
  if (!v) return null
  return (
    <span className="mascot-view still voice-face" style={{ '--mascot': `${size}px` } as CSSProperties} aria-hidden>
      <span className={'mascot-body act-' + act}><Critter kind={v.kind} hat={hat} glad={act === 'jump'} still={size < 40} /></span>
    </span>
  )
}

/** Cozy character: the mascot peeks in and is glad when something gets done; at most once in 12 seconds. */
export function JoyPeek() {
  const v = useVoice()
  const voice = useRef(v)
  voice.current = v
  const [said, setSaid] = useState<{ n: number; line: string | null }>({ n: 0, line: null })
  const [on, setOn] = useState(false)
  const last = useRef(0)
  const has = !!v
  useEffect(() => {
    if (!has) return
    let id: ReturnType<typeof setTimeout>
    const f = () => {
      // On the ground where characters are tried it answers every time.
      if (Date.now() - last.current < (document.querySelector('.pg') ? 2600 : 12_000)) return
      last.current = Date.now()
      const before = left(getState())
      clearTimeout(id)
      // A moment later the thing is really done: was it the last one on its list?
      id = setTimeout(() => {
        const now = left(getState())
        const what: Praise = before.bought && !now.bought ? 'bought' : before.clear && !now.clear ? 'clear' : 'done'
        const line = voice.current?.cheer(what) ?? null
        setSaid((x) => ({ n: x.n + 1, line })); setOn(true)
        id = setTimeout(() => setOn(false), 2600)
      }, 60)
    }
    const hush = () => { clearTimeout(id); setOn(false) }
    joy.addEventListener('joy', f)
    joy.addEventListener('hush', hush)
    return () => { joy.removeEventListener('joy', f); joy.removeEventListener('hush', hush); clearTimeout(id) }
  }, [has])
  if (!v || !on) return null
  return createPortal(
    <div className="joy-peek" key={said.n} role="status">
      {said.line && <span className="say">{said.line}</span>}
      <MascotFace size={58} act="jump" />
    </div>, document.body)
}
