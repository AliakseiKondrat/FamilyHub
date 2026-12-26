import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { useApp } from '../store'
import { haptic } from '../ui'
import { AURA, MAGIC } from '../lib/rarity'
import { Art } from './Art'
import { seen } from '../lib/rest'

const N = 12
/** Drawings that fly apart from one point and melt. */
function Spray({ glyphs, at }: { glyphs: string[]; at?: { x: number; y: number } }) {
  return (
    // Not a span: among the avatars every span is a face.
    <em className="spray" aria-hidden style={at ? { left: at.x, top: at.y } : undefined}>
      {Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2 + (i % 2) * 0.3, r = 2 + ((i * 7) % 5) * 0.32
        return <i key={i} style={{ '--x': `${(Math.cos(a) * r).toFixed(2)}em`, '--y': `${(Math.sin(a) * r - 0.6).toFixed(2)}em`, '--r': `${(i % 2 ? 1 : -1) * (40 + i * 9)}deg`, '--w': `${(i % 4) * 0.05}s`, '--k': 0.6 + (i % 3) * 0.2 } as CSSProperties}><Art g={glyphs[i % glyphs.length]} /></i>
      })}
    </em>
  )
}

/**
 * A legendary thing answers: for a moment it is `lit` (its drawing knows what to do then) and its magic flies out.
 * It answers a touch (`touch`), its own event (`event` has grown: money saved, today's flame lit) and, with `greet`, being opened.
 * For anything that is not legendary all of this is nothing.
 */
export function useMagic(ids: string | string[], { event, greet }: { event?: number | boolean; greet?: boolean } = {}) {
  const still = !!useApp().design.reduceMotion
  const glyphs = (typeof ids === 'string' ? [ids] : ids).flatMap((id) => MAGIC[id] ?? [])
  const has = glyphs.length > 0
  const [n, setN] = useState(0)
  const [lit, setLit] = useState(false)
  const [at, setAt] = useState<{ x: number; y: number }>()
  const calm = useRef<ReturnType<typeof setTimeout>>()
  const fire = useCallback((p?: { x: number; y: number }) => {
    if (!has) return
    setAt(p); setN((x) => x + 1); setLit(true)
    clearTimeout(calm.current)
    calm.current = setTimeout(() => setLit(false), 1600)
  }, [has])
  useEffect(() => () => clearTimeout(calm.current), [])
  useEffect(() => {
    if (!greet || !has) return
    const h = setTimeout(() => fire(), 500)
    return () => clearTimeout(h)
  }, [greet, has]) // eslint-disable-line react-hooks/exhaustive-deps
  const was = useRef(event)
  useEffect(() => { if (Number(event ?? 0) > Number(was.current ?? 0)) fire(); was.current = event }, [event, fire])
  /** Answers where it was touched. */
  const touch = has ? (e: MouseEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect(), k = e.currentTarget.offsetWidth / (b.width || 1)
    fire(e.clientX || e.clientY ? { x: (e.clientX - b.left) * k, y: (e.clientY - b.top) * k } : undefined)
    haptic('tap')
  } : undefined
  return { has, fire, touch, cls: (has ? ' has-magic' : '') + (lit ? ' lit' : ''), spray: n > 0 && !still ? <Spray key={n} glyphs={glyphs} at={at} /> : null }
}

/** What floats around a creature that has something of its own in the air. */
export function Aura({ kind }: { kind: string }) {
  const still = useApp().design.reduceMotion, g = AURA[kind]
  if (!g || still) return null
  return <span className="pet-aura" aria-hidden ref={seen}>{[[4, 0], [90, 1.700], [18, 3.100], [80, 4.300]].map(([x, w], i) => <i key={i} style={{ left: `${x}%`, '--w': `-${w}s`, '--k': 0.8 + (i % 2) * 0.35 } as CSSProperties}><Art g={g} /></i>)}</span>
}
