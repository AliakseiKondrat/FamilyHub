import type { CSSProperties, ReactNode } from 'react'
import type { Critter } from './critters'

/**
 * What the mascot wears, drawn to measure. `at` says which part of the body it belongs to:
 *  top — on the crown of the head: the point 0,0 is the middle of the brim, drawn for a head 100 wide;
 *  side — by the ear, centred on 0,0; fit — built from the creature's own measures (eyes, sides of the head);
 *  neck — under the chin, over the chest; back — behind the back.
 */
export type WearAt = 'top' | 'side' | 'fit' | 'neck' | 'back'
/** `solid`: has a picture in front, so a horn must stand beside it, not through it. */
export interface Wear { at: WearAt; solid?: true; draw: (c: Critter) => ReactNode }

const petals = (n: number, r: number, rx: number, ry: number, fill: string) =>
  Array.from({ length: n }, (_, i) => <ellipse key={i} cx="0" cy={-r} rx={rx} ry={ry} fill={fill} transform={`rotate(${(i * 360) / n})`} />)
const STAR = 'M0-17L4.9-6.3L16.5-5L7.9 2.9L10.3 14.3L0 8.5L-10.3 14.3L-7.9 2.9L-16.5-5L-4.9-6.3Z'

/** Frames that sit exactly on this creature's eyes, with arms reaching to the sides of its head. */
function Specs({ c, dark }: { c: Critter; dark?: boolean }) {
  const { dx, y, r } = c.eyes
  const R = Math.min(dx - 2, r * 1.75)
  const frame = dark ? '#1f1f28' : '#7a4a2b'
  return <g transform={`translate(100 ${y})`} fill="none" stroke={frame} strokeLinecap="round">
    <path d={`M${-dx - R} -2L${-c.ears.dx + 1} -6M${dx + R} -2L${c.ears.dx - 1} -6`} strokeWidth="3.2" />
    <path d={`M${-dx + R} -2Q0 ${-R * 0.55} ${dx - R} -2`} strokeWidth="3.6" />
    {[-1, 1].map((k) => <g key={k} transform={`translate(${k * dx} 0)`}>
      {dark
        ? <><path d={`M${-R} ${-R * 0.75}H${R}Q${R * 1.12} ${R * 0.95} 0 ${R}Q${-R * 1.12} ${R * 0.95} ${-R} ${-R * 0.75}Z`} fill="#23232e" strokeWidth="2.4" strokeLinejoin="round" />
          <path d={`M${-R * 0.55} ${-R * 0.35}L${-R * 0.1} ${R * 0.45}M${-R * 0.15} ${-R * 0.4}L${R * 0.25} ${R * 0.3}`} stroke="#fff" strokeOpacity="0.5" strokeWidth="2.6" /></>
        : <><circle r={R} fill="#dff1ff" fillOpacity="0.12" strokeWidth="3.4" /><path d={`M${-R * 0.6} ${-R * 0.35}A${R * 0.7} ${R * 0.7} 0 0 1 ${-R * 0.1} ${-R * 0.7}`} stroke="#fff" strokeOpacity="0.9" strokeWidth="2.2" /></>}
    </g>)}
  </g>
}

/** A part that moves by itself (.mv-… in moods.css). */
const Mv = ({ k, d = 3, w = 0, children }: { k: string; d?: number; w?: number; children: ReactNode }) => <g className={`mv mv-${k}`} style={{ '--d': `${d}s`, '--w': `-${w}s` } as CSSProperties}>{children}</g>
const Twinkle = ({ x, y, r, w }: { x: number; y: number; r: number; w: number }) => <Mv k="twinkle" d={2.4} w={w}><path d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`} fill="#fff" /></Mv>
const Butterfly = ({ x, y, k, rot, a, b, w }: { x: number; y: number; k: number; rot: number; a: string; b: string; w: number }) => <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}><Mv k="bob" d={3} w={w}>
  <Mv k="wings" d={0.9} w={w}><path d="M0-1C-6-14-20-15-20-5C-20 3-9 5 0 2ZM0 2C-9 3-15 9-11 14C-6 18-1 11 0 5ZM0-1C6-14 20-15 20-5C20 3 9 5 0 2ZM0 2C9 3 15 9 11 14C6 18 1 11 0 5Z" fill={a} /><circle cx="-13" cy="-6" r="3" fill={b} /><circle cx="13" cy="-6" r="3" fill={b} /></Mv>
  <path d="M0-6V9M0-6L-4-12M0-6L4-12" stroke="#33232b" strokeWidth="2.6" fill="none" strokeLinecap="round" /></Mv></g>

export const WEAR: Record<string, Wear> = {
  beanie: { at: 'top', solid: true, draw: () => <><path d="M-34 0C-37-26-20-40 0-40C20-40 37-26 34 0Z" fill="#2fa39a" /><path d="M-22-31C-26-20-27-10-26-2M-8-39C-11-26-11-12-10-2M8-39C11-26 11-12 10-2M22-31C26-20 27-10 26-2" stroke="#1f7f78" strokeWidth="2.4" fill="none" /><rect x="-38" y="-8" width="76" height="15" rx="7.500" fill="#fff2dc" /><path d="M-28-6V5M-17-6V5M-6-6V5M6-6V5M17-6V5M28-6V5" stroke="#e4cfa8" strokeWidth="2.200" strokeLinecap="round" /><circle cy="-43" r="10" fill="#fff2dc" /><path d="M-5-47l3 3M4-49l-1 4M6-41l-4-1M-4-38l3-2" stroke="#e4cfa8" strokeWidth="2" strokeLinecap="round" /></> },
  chef: { at: 'top', solid: true, draw: () => <g transform="rotate(-4)"><path d="M-27 4V-20C-46-22-44-46-25-45C-18-60 18-60 25-45C44-46 46-22 27-20V4C12 9-12 9-27 4Z" fill="#fff" /><path d="M-27-20C-20-17-16-18-12-23M27-20C20-17 16-18 12-23M-6-36C-3-41 3-41 6-36" stroke="#cfd7e6" strokeWidth="2.400" fill="none" strokeLinecap="round" /><path d="M-27-8C-12-4 12-4 27-8V4C12 9-12 9-27 4Z" fill="#e8edf6" /><path d="M0-1C-3-4-7-3-6 0C-5 3-2 4 0 6C2 4 5 3 6 0C7-3 3-4 0-1Z" fill="#ff5f7e" transform="translate(0 -2) scale(.8)" /></g> },
  wreath: { at: 'top', draw: () => <><path d="M-39 5C-32-14 32-14 39 5" fill="none" stroke="#4b9a57" strokeWidth="6" strokeLinecap="round" />{[-34, -20, -7, 7, 20, 34].map((x) => <path key={x} d={`M${x} ${-9 + x * x * 0.009}q-6-9 0-13q6 4 0 13Z`} fill="#6cc274" />)}
    {[[-37, 3, '#ffb3d1', 0.78], [-25, -5, '#fff', 0.86], [-9, -10, '#ffa06b', 1], [9, -10, '#c3a2ff', 1], [25, -5, '#fff', 0.86], [37, 3, '#ffb3d1', 0.78]].map(([x, y, c, k]) => <g key={String(x)} transform={`translate(${x} ${y}) scale(${k})`}>{petals(6, 6.500, 3.900, 5, c as string)}<circle r="4" fill="#ffcf45" /></g>)}</> },
  propeller: { at: 'top', solid: true, draw: () => <><path d="M-34 3C-36-20-20-33 0-33C20-33 36-20 34 3C20-2-20-2-34 3Z" fill="#ffcf45" /><path d="M-34 3C-36-20-20-33 0-33C-11-25-14-12-13 0C-20 0-28 1-34 3Z" fill="#e8485a" /><path d="M34 3C36-20 20-33 0-33C11-25 14-12 13 0C20 0 28 1 34 3Z" fill="#3f8fe0" /><path d="M-34 3C-20-3 20-3 34 3C39 9 36 13 30 12C14 7-14 7-30 12C-36 13-39 9-34 3Z" fill="#2f9a6a" /><path d="M0-33V-46" stroke="#5b6476" strokeWidth="3.600" strokeLinecap="round" /><Mv k="prop" d={0.55}><path d="M0-47C-10-55-26-54-28-48C-26-42-10-41 0-47C10-55 26-54 28-48C26-42 10-41 0-47Z" fill="#ff6b5e" /></Mv><circle cy="-47" r="3.800" fill="#ffcf45" /></> },
  butterfly: { at: 'top', draw: () => <><Butterfly x={-25} y={-8} k={0.82} rot={-22} a="#4a9cf0" b="#d9efff" w={0} /><Butterfly x={5} y={-24} k={1.05} rot={8} a="#ff8a3d" b="#ffe7a6" w={0.4} /><Butterfly x={33} y={-4} k={0.7} rot={26} a="#b57bff" b="#f0e2ff" w={0.7} /></> },
  halo: { at: 'top', draw: () => <Mv k="bob" d={3.4}><ellipse cy="-24" rx="34" ry="10.500" fill="none" stroke="#fff3b8" strokeOpacity="0.5" strokeWidth="13" /><ellipse cy="-24" rx="34" ry="10.500" fill="none" stroke="#ffc933" strokeWidth="6.500" /><path d="M-30-29C-20-35 0-36 14-33" fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="2.600" strokeLinecap="round" /><Twinkle x={-30} y={-34} r={8} w={0} /><Twinkle x={31} y={-20} r={7} w={1.2} /></Mv> },
  wizard: { at: 'top', solid: true, draw: () => <g transform="rotate(6)"><ellipse cy="3" rx="46" ry="9.500" fill="#33288a" /><path d="M-29 1C-22-20-14-42 6-60C14-62 22-55 24-50C16-54 12-51 13-44C18-28 23-13 29 1C14 8-14 8-29 1Z" fill="#4d3fc4" /><path d="M6-60C14-62 22-55 24-50C16-54 12-51 13-44C18-28 23-13 29 1C22 4 14 6 8 6C10-14 8-40 6-60Z" fill="#3c309f" /><path d="M-27-6C-13 0 13 0 27-6L29 1C14 8-14 8-29 1Z" fill="#ffcf45" /><path d={STAR} transform="translate(-6 -20) scale(.52)" fill="#ffd75c" /><path d={STAR} transform="translate(9 -34) scale(.3)" fill="#fff0b0" /><path d="M10-14a6 6 0 1 0 6 8a5 5 0 0 1-6-8Z" fill="#ffe08a" /><Twinkle x={-16} y={-36} r={6} w={0.5} /><Twinkle x={26} y={-52} r={7} w={1.500} /></g> },
  bow: { at: 'side', draw: () => <g transform="rotate(14)"><path d="M0 0C-8-15-22-15-23-8C-24 0-24 7-20 11C-14 13-6 8 0 0Z" fill="#ff5f95" /><path d="M0 0C8-15 22-15 23-8C24 0 24 7 20 11C14 13 6 8 0 0Z" fill="#ff5f95" /><path d="M-4 0C-10-5-16-6-19-4M4 0C10-5 16-6 19-4M-5 3C-10 4-14 7-17 8M5 3C10 4 14 7 17 8" stroke="#d63a72" strokeWidth="1.8" fill="none" strokeLinecap="round" /><rect x="-5.5" y="-6" width="11" height="12" rx="4.5" fill="#e2447e" /><circle cx="-1.5" cy="-2.5" r="1.7" fill="#fff" opacity="0.6" /></g> },
  flower: { at: 'side', draw: () => <>{petals(5, 9, 6.6, 8.2, '#ffb3d1')}{petals(5, 7, 2, 4.5, '#ff86b3')}<circle r="4.6" fill="#ffd54f" /><circle cx="-1.2" cy="-1.2" r="1.4" fill="#fff" opacity="0.7" /></> },
  sunflower: { at: 'side', draw: () => <>{petals(14, 12, 3.4, 6.8, '#ffb300')}<g transform="rotate(13)">{petals(14, 10.5, 3, 6, '#ffd54a')}</g><circle r="8.2" fill="#6d3f1d" /><circle r="5" fill="#8a5427" /><g fill="#4a2810"><circle cx="-2.5" cy="-1" r="1" /><circle cx="2" cy="-2.5" r="1" /><circle cx="1.5" cy="2.5" r="1" /><circle cx="-2" cy="3" r="1" /></g></> },
  clover: { at: 'side', draw: () => <><path d="M2 5C5 11 9 14 14 15" stroke="#2e7d32" strokeWidth="2.8" fill="none" strokeLinecap="round" />{[45, 135, 225, 315].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0 1C-3-3-10-6-9.5-11.5C-9-16-2.5-16.5 0-12C2.5-16.5 9-16 9.5-11.5C10-6 3-3 0 1Z" fill="#43a047" /><path d="M0-1V-8" stroke="#a5d6a7" strokeWidth="1.5" strokeLinecap="round" /></g>)}</> },
  star: { at: 'side', draw: () => <g transform="rotate(10)"><path d={STAR} fill="#ffc928" stroke="#f0a30a" strokeWidth="2.4" strokeLinejoin="round" /><path d="M-6-3L-2.5-4L-0.5-9" stroke="#fff" strokeOpacity="0.8" strokeWidth="2.2" fill="none" strokeLinecap="round" /></g> },

  cap: { at: 'top', solid: true, draw: () => <><path d="M-35 5C-37-22-19-36 0-36C19-36 37-22 35 5C20 0-20 0-35 5Z" fill="#2f7de1" /><path d="M-13-1C-14-18-8-31 0-36C8-31 14-18 13-1" fill="none" stroke="#1c5fb8" strokeWidth="1.8" /><circle cy="-36" r="3.6" fill="#1c5fb8" /><path d="M-35 5C-20-3 20-3 35 5C40 10 38 15 31 14C14 8-14 8-31 14C-38 15-40 10-35 5Z" fill="#1b56a8" /><path d="M0-9C-3-13-9-14-9-19C-9-23-3-24 0-20C3-24 9-23 9-19C9-14 3-13 0-9Z" fill="#fff" /><path d="M-26-10C-24-20-17-27-9-30" stroke="#fff" strokeOpacity="0.35" strokeWidth="3.5" fill="none" strokeLinecap="round" /></> },
  tophat: { at: 'top', solid: true, draw: () => <g transform="rotate(-7)"><ellipse cy="2" rx="38" ry="8.5" fill="#23222b" /><path d="M-24 1L-27-42C-20-47 20-47 27-42L24 1C14 6-14 6-24 1Z" fill="#34323e" /><ellipse cy="-43" rx="27" ry="5.5" fill="#474552" /><path d="M-24.8-10C-14-5 14-5 24.8-10L24 1C14 6-14 6-24 1Z" fill="#d5355e" /><path d="M-19-36L-17-14" stroke="#fff" strokeOpacity="0.2" strokeWidth="4" strokeLinecap="round" /></g> },
  grad: { at: 'top', solid: true, draw: () => <><path d="M-29 4C-30-6-29-14-27-18H27C29-14 30-6 29 4C16-1-16-1-29 4Z" fill="#2b2f45" /><path d="M0-36L48-20L0-5L-48-20Z" fill="#3b4060" /><path d="M0-36L48-20L0-5Z" fill="#454b70" /><circle cy="-20" r="2.6" fill="#ffcb45" /><path d="M0-20C16-18 32-18 38-15V2" stroke="#ffcb45" strokeWidth="2.4" fill="none" strokeLinecap="round" /><path d="M34 2h8l2 12c-4 2-8 2-12 0Z" fill="#f5b021" /></> },
  party: { at: 'top', solid: true, draw: () => <g transform="rotate(8)"><path d="M-23 3L0-48L23 3C12 9-12 9-23 3Z" fill="#7c5cff" /><path d="M-17.5-9L9.5-27L5.5-36L-11-24ZM-23 3L20-4L14.5-16L-19-6Z" fill="#ffd54a" opacity="0.95" /><circle cx="-7" cy="-14" r="2.6" fill="#ff6fa3" /><circle cx="8" cy="-1" r="2.6" fill="#ff6fa3" /><path d="M-23 3C-12 9 12 9 23 3" stroke="#ff6fa3" strokeWidth="5" fill="none" strokeLinecap="round" />{petals(8, 5, 2.6, 5, '#ff6fa3').map((p, i) => <g key={i} transform="translate(0 -48)">{p}</g>)}<circle cy="-48" r="4" fill="#ffd0e2" /></g> },
  crown: { at: 'top', draw: () => <><path d="M-30 3L-36-27L-18-13L0-36L18-13L36-27L30 3C16 9-16 9-30 3Z" fill="#ffc933" stroke="#e79d0c" strokeWidth="2.2" strokeLinejoin="round" /><path d="M-31-5C-16 1 16 1 31-5L30 3C16 9-16 9-30 3Z" fill="#f2a916" /><circle cx="-36" cy="-28" r="3.8" fill="#ff5f7e" /><circle cy="-37" r="4.4" fill="#4fb3ff" /><circle cx="36" cy="-28" r="3.8" fill="#ff5f7e" /><path d="M0-17l5.5 6.5L0-3l-5.5-7.5Z" fill="#e6335c" /><circle cx="-17" cy="-5" r="2.6" fill="#7be0a4" /><circle cx="17" cy="-5" r="2.6" fill="#7be0a4" /><path d="M-29-16L-26-5" stroke="#fff" strokeOpacity="0.6" strokeWidth="2.6" strokeLinecap="round" /><Twinkle x={-25} y={-24} r={7} w={0} /><Twinkle x={4} y={-36} r={8} w={0.8} /><Twinkle x={28} y={-16} r={7} w={1.6} /></> },
  helmet: { at: 'top', solid: true, draw: () => <><path d="M-35 3C-37-24-19-37 0-37C19-37 37-24 35 3C20-2-20-2-35 3Z" fill="#e5383b" /><path d="M-5-37H5L6-1C2-2-2-2-6-1Z" fill="#b81f27" opacity="0.55" /><ellipse cy="5" rx="42" ry="8.5" fill="#c4242b" /><path d="M-35 3C-20-3 20-3 35 3" stroke="#fff" strokeWidth="4" fill="none" /><circle cy="-16" r="10.5" fill="#fff" /><path d="M0-22v12M-6-16H6" stroke="#e5383b" strokeWidth="4.6" /><path d="M-27-12C-25-21-19-27-13-30" stroke="#fff" strokeOpacity="0.45" strokeWidth="3.5" fill="none" strokeLinecap="round" /></> },
  rainbow: { at: 'top', draw: () => <>{['#ff5c5c', '#ffa63d', '#ffe14a', '#5fd068', '#4aa8ff', '#a56bff'].map((col, i) => <path key={col} d={`M${-40 + i * 4} 0A${40 - i * 4} ${40 - i * 4} 0 0 1 ${40 - i * 4} 0`} fill="none" stroke={col} strokeWidth="4.4" />)}
    {[-1, 1].map((k) => <Mv key={k} k="drift" d={4} w={k + 1}><g transform={`translate(${k * 30} 1)`} fill="#fff" stroke="#dbe6f3" strokeWidth="1"><circle cx="-8" cy="0" r="7" /><circle cx="8" cy="0" r="7" /><circle cx="0" cy="-4" r="8.5" /><path d="M-9 6.6H9" stroke="#fff" strokeWidth="3" /></g></Mv>)}</> },

  santa: { at: 'top', solid: true, draw: () => <><path d="M-33-2C-32-30-14-50 12-49C36-47 50-32 50-12C44-24 36-29 29-27C32-18 33-10 33-2C16-9-16-9-33-2Z" fill="#dc2b40" /><path d="M29-27C24-36 14-41 4-41C16-46 34-42 44-26C38-30 33-29 29-27Z" fill="#b01c31" /><path d="M-25-14C-22-28-13-37-2-41" stroke="#fff" strokeOpacity="0.35" strokeWidth="3.6" fill="none" strokeLinecap="round" />
    <g fill="#fff">{[-32, -22, -11, 0, 11, 22, 32].map((x) => <circle key={x} cx={x} cy={2 - (32 - Math.abs(x)) * 0.1} r="7.6" />)}<circle cx="50" cy="-9" r="8.5" /></g><path d="M-37 5C-20 9 20 9 37 5" stroke="#d9e3f0" strokeWidth="2.4" fill="none" strokeLinecap="round" /><circle cx="47.500" cy="-11.500" r="2.600" fill="#eef4fb" /></> },

  shades: { at: 'fit', draw: (c) => <Specs c={c} dark /> },
  glasses: { at: 'fit', draw: (c) => <Specs c={c} /> },
  headphones: { at: 'fit', draw: ({ ears: { dx, y, top } }) => <>
    <path d={`M${100 - dx} ${y}V${y - 6}A${dx} ${y - 6 - top + 3} 0 0 1 ${100 + dx} ${y - 6}V${y}`} fill="none" stroke="#3a3a48" strokeWidth="7.5" /><path d={`M${100 - dx * 0.62} ${top + (y - top) * 0.13}A${dx} ${y - top} 0 0 1 ${100 + dx * 0.1} ${top - 3}`} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2.4" strokeLinecap="round" />
    {[-1, 1].map((k) => <g key={k} transform={`translate(${100 + k * dx} ${y})`}><rect x="-9" y="-16" width="18" height="32" rx="9" fill="#ff5a7a" /><rect x={k < 0 ? 2 : -9} y="-14" width="7" height="28" rx="3.5" fill="#3a3a48" /><path d={`M${k * 4} -8V4`} stroke="#fff" strokeOpacity="0.6" strokeWidth="2.6" strokeLinecap="round" /></g>)}</> },

  scarf: { at: 'neck', draw: ({ red, neck: { y, w } }) => { const h = w / 2, [c1, c2, c3] = red ? ['#2f8f83', '#38a698', '#277a70'] : ['#c62f45', '#e23e57', '#d23249']; return <>
    <path d={`M${100 + h * 0.42} ${y + 6}L${100 + h * 0.42 + 15} ${y + 4}L${100 + h * 0.42 + 19} ${y + 34}L${100 + h * 0.42 + 3} ${y + 37}Z`} fill={c1} /><path d={`M${100 + h * 0.42 + 2} ${y + 25}l16-2.5M${100 + h * 0.42 + 1.5} ${y + 18}l16-2.5`} stroke="#ffd9a0" strokeWidth="3" />
    <path d={`M${100 + h * 0.42 + 4.5} ${y + 36}v5M${100 + h * 0.42 + 9} ${y + 35.5}v5M${100 + h * 0.42 + 13.5} ${y + 35}v5M${100 + h * 0.42 + 18} ${y + 34}v5`} stroke={c1} strokeWidth="2.2" strokeLinecap="round" />
    <path d={`M${100 - h} ${y - 9}Q100 ${y + 11} ${100 + h} ${y - 9}Q${100 + h + 5} ${y + 1} ${100 + h - 2} ${y + 6}Q100 ${y + 25} ${100 - h + 2} ${y + 6}Q${100 - h - 5} ${y + 1} ${100 - h} ${y - 9}Z`} fill={c2} />
    <path d={`M${100 - h * 0.62} ${y - 2}l-3 12M${100 - h * 0.2} ${y + 2}l-1 13M${100 + h * 0.22} ${y + 2}l1 13`} stroke="#ffd9a0" strokeWidth="3" /><rect x={100 + h * 0.42 - 2} y={y - 2} width="17" height="15" rx="6" fill={c3} /></> } },
  lights: { at: 'neck', draw: ({ neck: { y, w } }) => { const h = w / 2, at = (t: number): [number, number] => [100 + h * t, y - 8 + 26 * (1 - t * t)]; return <>
    <path d={`M${100 - h} ${y - 8}Q100 ${y + 44} ${100 + h} ${y - 8}`} fill="none" stroke="#2c6b45" strokeWidth="3.600" strokeLinecap="round" />
    {[-0.86, -0.56, -0.28, 0, 0.28, 0.56, 0.86].map((t, i) => { const [x, v] = at(t), f = ['#ff5a6e', '#ffcf45', '#57b0ff', '#5fd58a'][i % 4]; return <g key={t} className="cr-bulb" style={{ animationDelay: `${(i % 4) * -0.5}s` }}><circle cx={x} cy={v + 6} r="9" fill={f} opacity="0.28" /><rect x={x - 2.400} y={v - 1.500} width="4.800" height="4" rx="1" fill="#2c6b45" /><path d={`M${x} ${v + 13}C${x - 6} ${v + 8} ${x - 4.500} ${v + 2} ${x} ${v + 2}C${x + 4.500} ${v + 2} ${x + 6} ${v + 8} ${x} ${v + 13}Z`} fill={f} /><circle cx={x - 1.300} cy={v + 5} r="1.200" fill="#fff" opacity="0.85" /></g> })}</> } },
  medal: { at: 'neck', draw: ({ neck: { y, w } }) => { const h = Math.min(w / 2, 30); return <>
    <path d={`M${100 - h} ${y - 9}L96 ${y + 21}H104L${100 + h} ${y - 9}`} fill="none" stroke="#3f7fe0" strokeWidth="8" strokeLinejoin="round" /><path d={`M${100 - h} ${y - 9}L98 ${y + 21}M${100 + h} ${y - 9}L102 ${y + 21}`} stroke="#fff" strokeWidth="2.2" />
    <circle cx="100" cy={y + 31} r="13.5" fill="#f2a916" /><circle cx="100" cy={y + 31} r="10.5" fill="#ffd34d" /><path d={`M100 ${y + 37}C96 ${y + 33} 92.5 ${y + 31} 92.5 ${y + 28}C92.5 ${y + 24.5} 98 ${y + 24} 100 ${y + 27.5}C102 ${y + 24} 107.5 ${y + 24.5} 107.5 ${y + 28}C107.5 ${y + 31} 104 ${y + 33} 100 ${y + 37}Z`} fill="#e6335c" /><Twinkle x={92} y={y + 23} r={8} w={0} /><Twinkle x={110} y={y + 38} r={7} w={1.2} /></> } },

  rocket: { at: 'back', draw: ({ pack: p = { x: 40, y: 142, rot: -16 } }) => <g transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`}><g className="cr-fire"><path d="M-8 30C-10 42-4 48 0 56C4 48 10 42 8 30Z" fill="#ff9a2e" /><path d="M-4 30C-5 38-2 42 0 47C2 42 5 38 4 30Z" fill="#ffe27a" /></g><path d="M-13 8C-24 14-26 26-24 34L-10 28ZM13 8C24 14 26 26 24 34L10 28Z" fill="#e5383b" /><path d="M0-48C14-36 17-14 14 10L10 30H-10L-14 10C-17-14-14-36 0-48Z" fill="#f4f6fb" /><path d="M0-48C7-42 11-34 13-25H-13C-11-34-7-42 0-48Z" fill="#e5383b" /><circle cy="-9" r="7.5" fill="#4aa8ff" stroke="#c3cbdc" strokeWidth="3" /><path d="M-12 20H12" stroke="#c3cbdc" strokeWidth="4" /></g> },
}

/** Straps of the rocket pack over the shoulders. */
export const Straps = ({ c }: { c: Critter }) => {
  const { y, w } = c.neck.straps ?? c.neck
  return <path d={`M${100 - w * 0.4} ${y - 6}Q${100 - w * 0.34} ${y + 14} ${100 - w * 0.52} ${y + 30}M${100 + w * 0.4} ${y - 6}Q${100 + w * 0.34} ${y + 14} ${100 + w * 0.52} ${y + 30}`} fill="none" stroke={c.red ? '#ffca3a' : '#e5383b'} strokeWidth="6" strokeLinecap="round" />
}
