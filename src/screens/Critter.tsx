import { memo, useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { critterOf, type Critter as Spec } from '../lib/critters'
import { Straps, WEAR } from '../lib/wear'
import { isResting } from '../lib/rest'

export type CritterMood = 'happy' | 'waiting' | 'missing' | 'sleeping' | 'vacation'
/** What the face does: open eyes, laughing, missed you (raised brows and a shy smile: it is glad you are back), asleep. */
type Face = 'open' | 'glad' | 'sad' | 'sleep'
const INK = '#33232b'

function Eyes({ c, face }: { c: Spec; face: Face }) {
  const { dx, y, r, ring } = c.eyes
  const both = [100 - dx, 100 + dx]
  if (face === 'sleep') return <>{both.map((x) => <path key={x} d={`M${x - r} ${y}q${r} ${r * 1.1} ${r * 2} 0`} fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />)}</>
  if (face === 'glad') return <>{both.map((x) => <path key={x} d={`M${x - r} ${y + 3}q${r} ${-r * 1.7} ${r * 2} 0`} fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />)}</>
  return <>
    <g className="cr-eyes">{both.map((x) => <g key={x}>
      {ring && <ellipse cx={x} cy={y} rx={r} ry={r * 1.12} fill={ring} />}
      <g className="cr-pupil"><ellipse cx={x} cy={y} rx={ring ? r * 0.74 : r} ry={ring ? r * 0.86 : r * 1.12} fill={INK} />
        <circle cx={x - r * 0.28} cy={y - r * 0.38} r={r * 0.34} fill="#fff" /><circle cx={x + r * 0.3} cy={y + r * 0.42} r={r * 0.16} fill="#fff" opacity="0.8" /></g>
    </g>)}</g>
    {face === 'sad' && both.map((x, i) => <path key={x} d={i ? `M${x - r * 0.7} ${y - r * 1.9}L${x + r} ${y - r * 1.35}` : `M${x + r * 0.7} ${y - r * 1.9}L${x - r} ${y - r * 1.35}`} stroke={INK} strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" />)}
  </>
}

function Mouth({ c, face }: { c: Spec; face: Face }) {
  if (!c.mouth) return null
  const { y, w = 8 } = c.mouth
  const line = { fill: 'none', stroke: INK, strokeWidth: 2.6, strokeLinecap: 'round' as const }
  if (face === 'glad') return <><path d={`M${100 - w} ${y}H${100 + w}Q${100 + w - 1} ${y + 12} 100 ${y + 12}Q${100 - w + 1} ${y + 12} ${100 - w} ${y}Z`} fill="#7d2836" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /><ellipse cx="100" cy={y + 9} rx={w * 0.55} ry="2.8" fill="#ff8a9b" /></>
  if (face === 'sad') return <path d={`M${100 - w * 0.6} ${y + 1}q${w * 0.6} 5 ${w * 1.2} 0`} {...line} />
  if (face === 'sleep') return <ellipse cx="100" cy={y + 3} rx="3" ry="2.6" fill="#7d2836" />
  return <><path className="cr-smile" d={w > 9 ? `M${100 - w} ${y}q${w} ${w * 0.8} ${w * 2} 0` : `M${100 - w} ${y}q${w / 2} 6 ${w} 0q${w / 2} 6 ${w} 0`} {...line} />
    <ellipse className="cr-talk" cx="100" cy={y + 4} rx={w * 0.6} ry="5" fill="#7d2836" /></>
}

const Part = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 200 200">{children}</svg>
/** What a living one does by itself, and for how long: a wink most of all, then the tail, the ears, what moves on its hat. */
const FIDGETS: [string, number][] = [['blink', 240], ['tail', 2600], ['blink', 240], ['hat', 3200], ['ear', 800], ['blink', 240], ['tail', 1800], ['hat', 2400]]

/** The mascot itself: alive (breathes, blinks, looks about, wags) and dressed. `still` is for lists and tiny sizes. */
export const Critter = memo(function Critter({ kind, hat = 'none', mood = 'happy', glad, still, size }: { kind: string; hat?: string; mood?: CritterMood; glad?: boolean; still?: boolean; size?: number }) {
  const el = useRef<HTMLSpanElement>(null)
  // One small movement at a time and a rest after it: while a part of the picture moves, the phone has to draw it anew.
  useEffect(() => {
    if (still) return
    let i = Math.floor(Math.random() * FIDGETS.length), timer: ReturnType<typeof setTimeout>
    const next = () => {
      const e = el.current, [what, ms] = FIDGETS[i++ % FIDGETS.length]
      if (e) delete e.dataset.f
      if (!e || document.hidden || isResting() || e.closest('.off, .covered-wrap')) { timer = setTimeout(next, 3000); return }
      timer = setTimeout(() => { e.dataset.f = what; timer = setTimeout(next, ms) }, 600 + Math.random() * 1400)
    }
    timer = setTimeout(next, 500)
    return () => clearTimeout(timer)
  }, [still])
  const id = 'cr' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const c = critterOf(kind)
  const wear = WEAR[hat]
  const top = (wear?.solid && c.top.aside) || { x: 100, rot: 0, ...c.top }
  const face: Face = glad ? 'glad' : mood === 'sleeping' ? 'sleep' : mood === 'missing' ? 'sad' : mood === 'vacation' ? 'glad' : 'open'
  const g = { a: `url(#${id}a)`, b: `url(#${id}b)`, w: `url(#${id}w)` }
  const Grad = ({ k, t }: { k: string; t?: [string, string, string] }) => t
    ? <radialGradient id={id + k} cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor={t[0]} /><stop offset="0.5" stopColor={t[1]} /><stop offset="1" stopColor={t[2]} /></radialGradient> : null
  const paints = <defs>{Grad({ k: 'a', t: c.a })}{Grad({ k: 'b', t: c.b })}{Grad({ k: 'w', t: c.w })}</defs>
  const shade = <ellipse className="cr-shade" cx="100" cy="190" rx="56" ry="6.5" fill="#000" opacity="0.13" />
  const back = <>{c.back?.(g)}{wear?.at === 'back' && wear.draw(c)}</>
  const body = <>
    {c.body(g, wear?.at === 'neck')}
    {wear?.at === 'neck' && wear.draw(c)}
    {wear?.at === 'back' && <Straps c={c} />}
  </>
  const head = <>
          {c.behind?.(g)}
          {c.head(g)}
          {c.blush && [-1, 1].map((k) => <ellipse key={k} cx={100 + k * c.blush!.dx} cy={c.blush!.y} rx="7.5" ry="4.8" fill={c.blush!.c ?? '#ff8f8f'} opacity="0.5" />)}
          <Mouth c={c} face={face} />
          <Eyes c={c} face={face} />
          {(!wear || wear.at !== 'top') && hat !== 'headphones' && c.bare?.(g)}
          {wear?.at === 'fit' && wear.draw(c)}
          {wear?.at === 'top' && <g transform={`translate(${top.x} ${top.y}) rotate(${top.rot}) scale(${top.s})`}>{wear.draw(c)}</g>}
          {wear?.at === 'side' && <g transform={`translate(${c.side.x} ${c.side.y}) scale(${c.side.s})`}>{wear.draw(c)}</g>}
          {c.front?.(g)}
  </>
  const zzz = face === 'sleep' && <g className="cr-zzz" fill="none" stroke="#7c8bd9" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"><path className="cr-z" d="M160 58h11l-11 13h11" /><path className="cr-z late" d="M176 34h8l-8 10h8" /></g>
  if (still) return (
    <svg className={`critter still is-${face}`} viewBox="0 0 200 200" style={size ? { width: size, height: size } : undefined} aria-hidden>
      {paints}{shade}{back}{body}{head}{zzz}
    </svg>
  )
  return (
    <span ref={el} className={`critter ly is-${face}${glad ? ' is-joy' : ''}`} style={size ? { '--cs': `${size}px` } as CSSProperties : undefined} aria-hidden>
      <svg className="cr-shade" viewBox="0 0 200 200">{paints}{shade}</svg>
      <span className="cr-all">
        <Part>{back}</Part>
        <Part>{body}</Part>
        <span className="cr-head"><Part>{head}</Part></span>
        {zzz && <Part>{zzz}</Part>}
      </span>
    </span>
  )
})
