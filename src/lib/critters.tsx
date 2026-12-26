import type { ReactNode } from 'react'

/**
 * The couple's mascots, drawn by us: one picture for every device instead of the system's emoji.
 * Everyone looks at you, in a 200 × 200 box with the feet at y ≈ 189. The places for clothes are part of the
 * drawing: the crown of the head, the spot by the ear, the eyes themselves, the neck and the sides of the head.
 */
export interface Paint { a: string; b: string; w: string }
type Tones = [light: string, base: string, dark: string]
export interface Critter {
  /** Fur, a second colour, and the belly. */
  a: Tones; b?: Tones; w?: Tones
  eyes: { dx: number; y: number; r: number; ring?: string; brow?: string }
  mouth?: { y: number; w?: number }
  blush?: { dx: number; y: number; c?: string }
  /** Crown of the head: where a hat's brim sits, and how big the hat is. */
  top: { y: number; s: number; aside?: { x: number; y: number; s: number; rot: number } }
  /** By the ear: a bow, a flower, a clip. */
  side: { x: number; y: number; s: number }
  neck: { y: number; w: number; straps?: { y: number; w: number } }
  /** Where the rocket shows from behind the back. */
  pack?: { x: number; y: number; rot: number }
  /** Red fur: a scarf and straps of another colour, or they get lost. */
  red?: boolean
  /** Half-width of the head at the ears and their height: headphones, the arms of glasses. */
  ears: { dx: number; y: number; top: number }
  back?: (g: Paint) => ReactNode
  /** `chest`: something hangs over the chest, leave room for it. */
  body: (g: Paint, chest?: boolean) => ReactNode
  behind?: (g: Paint) => ReactNode
  head: (g: Paint) => ReactNode
  /** Over the hat: a horn. */
  front?: (g: Paint) => ReactNode
  /** Only without a hat on: a tuft, a fountain. */
  bare?: (g: Paint) => ReactNode
}

const INK = '#33232b'
const Mirror = ({ children }: { children: ReactNode }) => <>{children}<g transform="matrix(-1 0 0 1 200 0)">{children}</g></>
const SKULL = 'M100 50C133 50 151 71 151 96C151 123 127 135 100 135C73 135 49 123 49 96C49 71 67 50 100 50Z'
const PEAR = 'M100 116C127 116 142 146 141 168C140 185 122 190 100 190C78 190 60 185 59 168C58 146 73 116 100 116Z'

/** A sitting body: tummy, arms and feet with little pads. */
function Sit({ g, belly = g.w, arm = g.a, foot = g.a, pad = '#f7a8a8', claws }: { g: Paint; belly?: string; arm?: string; foot?: string; pad?: string; claws?: string }) {
  return <>
    <path d={PEAR} fill={g.a} />
    <ellipse cx="100" cy="162" rx="25" ry="25" fill={belly} />
    <Mirror>
      <g className="cr-foot"><ellipse cx="72" cy="181" rx="18" ry="11" fill={foot} />
      <ellipse cx="72" cy="183.5" rx="7.5" ry="5" fill={pad} opacity="0.85" />
      <circle cx="61.5" cy="178" r="2.6" fill={pad} opacity="0.85" /><circle cx="69" cy="174.6" r="2.6" fill={pad} opacity="0.85" /><circle cx="77" cy="174.8" r="2.6" fill={pad} opacity="0.85" /></g>
      <g className="cr-arm"><path d="M71 134C62 142 59 154 65 163C70 168 79 165 80 158C80 149 82 143 84 137Z" fill={arm} />
        <path d="M67 160.5v3.5M72.5 161.5v3.8" stroke={claws ?? 'rgba(0,0,0,0.25)'} strokeWidth={claws ? 3 : 1.6} strokeLinecap="round" /></g>
    </Mirror>
  </>
}
const Nose = ({ y, rx = 6.5, ry = 4.8, c = INK }: { y: number; rx?: number; ry?: number; c?: string }) =>
  <><ellipse cx="100" cy={y} rx={rx} ry={ry} fill={c} /><ellipse cx={100 - rx * 0.3} cy={y - ry * 0.35} rx={rx * 0.32} ry={ry * 0.26} fill="#fff" opacity="0.6" /></>
const Shine = ({ x = 80, y = 64, rx = 17, ry = 7 }: { x?: number; y?: number; rx?: number; ry?: number }) =>
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#fff" opacity="0.22" transform={`rotate(-18 ${x} ${y})`} />
const Whiskers = ({ c = 'rgba(60,35,25,0.45)' }: { c?: string }) =>
  <Mirror><path d="M60 106L40 102M60 112L41 114" stroke={c} strokeWidth="1.8" strokeLinecap="round" fill="none" /></Mirror>

const EARS = { dx: 50, y: 95, top: 48 }
const NECK = { y: 132, w: 62 }

/** Quills all round: a fan of soft triangles. */
const quills = (cx: number, cy: number, r1: number, r2: number, n: number, from: number, to: number) =>
  Array.from({ length: n }, (_, i) => {
    const at = (k: number, r: number) => { const f = ((from + ((to - from) * k) / n) * Math.PI) / 180; return `${(cx + Math.cos(f) * r).toFixed(1)} ${(cy + Math.sin(f) * r).toFixed(1)}` }
    return `M${at(i - 0.25, r1)}L${at(i + 0.5, r2)}L${at(i + 1.25, r1)}Z`
  }).join('')
/** Rows of small scallops: feathers and scales on a tummy. */
const Scallops = ({ rows, c, w = 9 }: { rows: [y: number, n: number][]; c: string; w?: number }) =>
  <path d={rows.map(([y, n]) => Array.from({ length: n }, (_, i) => `M${100 + (i - n / 2) * w * 2} ${y}q${w} ${w * 1.1} ${w * 2} 0`).join('')).join('')} fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" />

export const CRITTERS: Record<string, Critter> = {
  fox: {
    a: ['#ffb673', '#f5872f', '#d65f16'], w: ['#ffffff', '#fff6ec', '#f3dcc4'],
    eyes: { dx: 21, y: 93, r: 8 }, mouth: { y: 118 }, blush: { dx: 36, y: 110 },
    top: { y: 55, s: 0.9 }, side: { x: 130, y: 57, s: 0.95 }, neck: NECK, ears: EARS,
    back: (g) => <g className="cr-tail"><path d="M118 180C168 192 197 158 188 118C183 96 160 98 160 117C160 142 146 152 122 156Z" fill={g.a} />
      <path d="M188 118C183 96 160 98 160 117C160 124 159 129 157 134C165 127 172 134 177 128C181 133 186 131 189.5 134C190 129 189.5 123 188 118Z" fill={g.w} /></g>,
    body: (g) => <Sit g={g} arm="#8a3d1a" foot="#8a3d1a" />,
    behind: (g) => <Mirror><g className="cr-ear"><path d="M55 82C43 50 47 26 54 15C72 23 90 40 97 58Z" fill={g.a} /><path d="M59 68C53 49 55 37 58.5 29C69 36 79 46 84 57Z" fill="#6b3320" /></g></Mirror>,
    head: (g) => <><path d={SKULL} fill={g.a} />
      <path d="M49 98C62 90 80 96 89 109C93 115 96 117 100 117C104 117 107 115 111 109C120 96 138 90 151 98C150 123 127 135 100 135C73 135 50 123 49 98Z" fill={g.w} />
      <Shine /><Nose y={110} /></>,
  },
  cat: {
    a: ['#ffdf9a', '#f7bf56', '#dd9630'], w: ['#ffffff', '#fffaf0', '#f2e3c8'],
    eyes: { dx: 21, y: 92, r: 8.8, ring: '#7fb24a' }, mouth: { y: 113 }, blush: { dx: 36, y: 109 },
    top: { y: 54, s: 0.92 }, side: { x: 131, y: 58, s: 0.95 }, neck: NECK, ears: EARS,
    back: (g) => <g className="cr-tail"><path d="M130 176C164 184 180 164 172 142C167 128 180 118 186 128" fill="none" stroke={g.a} strokeWidth="15" strokeLinecap="round" />
      <path d="M166 168l9 9M172 146l-13 4M178 121l9 10" stroke="#c97f22" strokeWidth="5" strokeLinecap="round" /></g>,
    body: (g) => <><Sit g={g} /><Mirror><path d="M62 150l10 3M60 161l9 1" stroke="#c97f22" strokeWidth="4" strokeLinecap="round" /></Mirror></>,
    behind: (g) => <Mirror><g className="cr-ear"><path d="M52 84C47 56 49 35 54 25C71 32 86 44 94 57Z" fill={g.a} /><path d="M58 68C55 53 56 43 59 37C68 42 77 50 82 57Z" fill="#f59aa0" /></g></Mirror>,
    head: (g) => <><path d={SKULL} fill={g.a} />
      <path d="M100 52v17M87 54l3 13M113 54l-3 13" stroke="#c97f22" strokeWidth="5" strokeLinecap="round" />
      <Mirror><path d="M51 88l11 3M50 98l10 1" stroke="#c97f22" strokeWidth="4" strokeLinecap="round" /><ellipse cx="91" cy="114" rx="13" ry="10" fill={g.w} /></Mirror>
      <Shine x={72} y={68} rx={11} ry={5} /><Whiskers /><path d="M94.5 104.5h11q1 0 0.2 1.2l-4.4 4.6q-1.3 1.2-2.6 0l-4.4-4.6q-0.8-1.2 0.2-1.2Z" fill="#ee7f8b" /></>,
  },
  dog: {
    a: ['#fff3dd', '#f3dcb6', '#d9b482'], b: ['#b97a48', '#935529', '#6d3a18'], w: ['#ffffff', '#fffaf2', '#efe0c8'],
    eyes: { dx: 20, y: 92, r: 8.4 }, mouth: { y: 117 }, blush: { dx: 34, y: 111 },
    top: { y: 53, s: 0.98 }, side: { x: 128, y: 57, s: 0.95 }, neck: NECK, ears: { dx: 52, y: 97, top: 47 },
    back: (g) => <g className="cr-tail wag"><path d="M132 176C156 176 172 160 170 138" fill="none" stroke={g.a} strokeWidth="15" strokeLinecap="round" /><path d="M170.5 144L170 138" stroke={g.b} strokeWidth="15" strokeLinecap="round" /></g>,
    body: (g) => <Sit g={g} />,
    head: (g) => <><path d={SKULL} fill={g.a} /><path d="M106 53C131 50 148 70 149 92C146 110 126 112 114 104C102 95 98 66 106 53Z" fill={g.b} />
      <ellipse cx="100" cy="114" rx="23" ry="17" fill={g.w} /><Shine x={76} />
      <Mirror><g className="cr-ear"><path d="M66 57C45 55 33 78 36 104C38 121 53 124 57 110C60 96 62 80 74 66Z" fill={g.b} /><path d="M58 64C47 70 42 86 43 102" fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="5" strokeLinecap="round" /></g></Mirror>
      <Nose y={106.5} rx={8.5} ry={6} /></>,
  },
  rabbit: {
    a: ['#ffffff', '#f4eef0', '#d5c5cd'], w: ['#ffffff', '#ffffff', '#f1e6ea'],
    eyes: { dx: 20, y: 101, r: 8.4, ring: '#b35c74' }, mouth: { y: 120 }, blush: { dx: 34, y: 117, c: '#ff9db4' },
    top: { y: 69, s: 0.72 }, side: { x: 130, y: 71, s: 0.9 }, neck: { y: 137, w: 58 }, ears: { dx: 46, y: 104, top: 63 },
    back: (g) => <circle className="cr-tail" cx="146" cy="170" r="14" fill={g.w} stroke="#e2d3da" strokeWidth="1.5" />,
    body: (g) => <Sit g={g} />,
    behind: (g) => <><g className="cr-ear"><path d="M66 76C54 52 53 20 65 8C80 6 90 36 90 70Z" fill={g.a} /><path d="M70 68C62 48 62 28 68 18C77 24 82 46 82 66Z" fill="#fbb8c6" /></g>
      <g className="cr-ear r"><path d="M134 76C146 52 147 20 135 8C120 6 110 36 110 70Z" fill={g.a} /><path d="M130 68C138 48 138 28 132 18C123 24 118 46 118 66Z" fill="#fbb8c6" /></g></>,
    head: (g) => <><path d="M100 64C130 64 147 82 147 104C147 128 125 139 100 139C75 139 53 128 53 104C53 82 70 64 100 64Z" fill={g.a} />
      <Mirror><ellipse cx="91" cy="121" rx="12" ry="9" fill={g.w} /></Mirror><Shine x={78} y={78} />
      <path d="M94.5 111.5h11q1 0 0.2 1.2l-4.4 4.6q-1.3 1.2-2.6 0l-4.4-4.6q-0.8-1.2 0.2-1.2Z" fill="#f0839a" />
      <path d="M96 124h8v6.5q0 1.5-1.5 1.5h-5q-1.5 0-1.5-1.5Z" fill="#fff" stroke="#cdbcc4" strokeWidth="1.2" /><path d="M100 124v8" stroke="#cdbcc4" strokeWidth="1.2" /></>,
  },
  bear: {
    a: ['#c88f5e', '#a06a3c', '#774722'], w: ['#fbe6c8', '#f0d0a4', '#d9b07c'],
    eyes: { dx: 21, y: 90, r: 7.6 }, mouth: { y: 116 }, blush: { dx: 36, y: 107 },
    top: { y: 53, s: 0.98 }, side: { x: 128, y: 56, s: 0.95 }, neck: NECK, ears: EARS,
    back: (g) => <circle className="cr-tail" cx="143" cy="172" r="10" fill={g.a} />,
    body: (g) => <Sit g={g} pad="#5f3719" />,
    behind: (g) => <Mirror><g className="cr-ear"><circle cx="61" cy="58" r="17" fill={g.a} /><circle cx="62" cy="59" r="9.5" fill={g.w} /></g></Mirror>,
    head: (g) => <><path d={SKULL} fill={g.a} /><ellipse cx="100" cy="112" rx="22" ry="17.5" fill={g.w} /><Shine /><Nose y={104.5} rx={8.5} ry={6} /></>,
  },
  panda: {
    a: ['#ffffff', '#f5f4f2', '#cfcbc9'], b: ['#55505c', '#322e38', '#1d1a22'], w: ['#ffffff', '#fbfaf8', '#e2dedb'],
    eyes: { dx: 21, y: 92, r: 7.2 }, mouth: { y: 115 }, blush: { dx: 37, y: 113, c: '#ffa9b4' },
    top: { y: 53, s: 0.98 }, side: { x: 128, y: 56, s: 0.95 }, neck: NECK, ears: EARS,
    body: (g) => <><path d={PEAR} fill={g.a} /><path d="M100 116C122 116 134 131 139 148C120 138 80 138 61 148C66 131 78 116 100 116Z" fill={g.b} />
      <Mirror><ellipse cx="72" cy="181" rx="18" ry="11" fill={g.b} /><ellipse cx="72" cy="183.5" rx="7.5" ry="5" fill="#8b8494" /><circle cx="61.5" cy="178" r="2.6" fill="#8b8494" /><circle cx="69" cy="174.6" r="2.6" fill="#8b8494" /><circle cx="77" cy="174.8" r="2.6" fill="#8b8494" />
        <g className="cr-arm"><path d="M71 134C62 142 59 154 65 163C70 168 79 165 80 158C80 149 82 143 84 137Z" fill={g.b} /></g></Mirror>
      <g transform="rotate(24 100 160)"><rect x="96.5" y="136" width="7" height="42" rx="3" fill="#7cb342" /><path d="M96.5 150h7M96.5 164h7" stroke="#558b2f" strokeWidth="1.8" /><path d="M103 142C112 136 118 138 121 141C115 147 108 147 103 145Z" fill="#9ccc65" /></g></>,
    behind: (g) => <Mirror><g className="cr-ear"><circle cx="61" cy="57" r="17" fill={g.b} /></g></Mirror>,
    head: (g) => <><path d={SKULL} fill={g.a} /><Mirror><ellipse cx="78" cy="93" rx="14.5" ry="17.5" fill={g.b} transform="rotate(28 78 93)" /></Mirror><Nose y={107} rx={7.5} ry={5.2} /></>,
  },
  koala: {
    a: ['#c6cedb', '#9aa6b8', '#6f7c90'], w: ['#ffffff', '#f1f4f8', '#cfd7e2'],
    eyes: { dx: 23, y: 92, r: 7.4 }, mouth: { y: 124 }, blush: { dx: 36, y: 111, c: '#ff9fb0' },
    top: { y: 53, s: 0.98 }, side: { x: 128, y: 55, s: 0.95 }, neck: NECK, ears: { dx: 51, y: 98, top: 47 },
    body: (g) => <Sit g={g} pad="#5d6677" claws="#4d5666" />,
    behind: (g) => <Mirror><g className="cr-ear"><path d="M66 84C52 94 34 88 28 74C22 60 28 42 42 36C56 30 72 38 76 54Z" fill={g.a} /><path d="M63 77C53 83 41 79 37 69C33 59 38 48 47 45C57 42 66 48 69 58Z" fill="#f4b9c4" />
      <path d="M40 77l5-7M48 81l4-8M35 66l8-3" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></g></Mirror>,
    head: (g) => <><path d={SKULL} fill={g.a} /><path d="M100 135C83 135 70 130 62 122C74 114 126 114 138 122C130 130 117 135 100 135Z" fill={g.w} /><Shine />
      <rect x="89.5" y="90" width="21" height="30" rx="10.5" fill="#3a3f4c" /><ellipse cx="96" cy="98" rx="3" ry="5.5" fill="#fff" opacity="0.35" /></>,
  },
  lion: {
    a: ['#ffd98a', '#f3b548', '#d58c22'], b: ['#c66a2a', '#9b4716', '#6f2d0a'], w: ['#fffaf0', '#fdeecd', '#ecd09a'],
    eyes: { dx: 19, y: 94, r: 7.8 }, mouth: { y: 117 }, blush: { dx: 31, y: 111 },
    top: { y: 45, s: 1.02 }, side: { x: 140, y: 54, s: 1.05 }, neck: { y: 143, w: 66 }, ears: { dx: 60, y: 95, top: 36 },
    back: (g) => <g className="cr-tail"><path d="M132 178C166 184 182 164 176 138" fill="none" stroke={g.a} strokeWidth="9" strokeLinecap="round" /><path d="M176 146C162 138 164 120 178 112C190 122 190 138 176 146Z" fill={g.b} /></g>,
    body: (g) => <Sit g={g} />,
    behind: (g) => <g className="cr-mane">{Array.from({ length: 14 }, (_, i) => { const f = (i / 14) * Math.PI * 2; return <ellipse key={i} cx={100 + Math.sin(f) * 47} cy={92 - Math.cos(f) * 41} rx="19" ry="16" fill={g.b} transform={`rotate(${(i / 14) * 360} ${100 + Math.sin(f) * 47} ${92 - Math.cos(f) * 41})`} /> })}</g>,
    head: (g) => <><Mirror><g className="cr-ear"><circle cx="67" cy="62" r="12.5" fill={g.a} /><circle cx="68" cy="63" r="6.5" fill="#b5601f" /></g></Mirror>
      <path d="M100 57C126 57 141 74 141 96C141 119 122 131 100 131C78 131 59 119 59 96C59 74 74 57 100 57Z" fill={g.a} />
      <Mirror><ellipse cx="91" cy="117" rx="12.5" ry="10" fill={g.w} /></Mirror><Shine x={84} y={70} rx={14} ry={6} />
      <path d="M92.5 105.5h15q1.3 0 0.3 1.4l-6 6.2q-1.8 1.6-3.6 0l-6-6.2q-1-1.4 0.3-1.4Z" fill="#7a3416" />
      <Mirror><circle cx="86" cy="115" r="1.2" fill="#b98a4c" /><circle cx="82" cy="119" r="1.2" fill="#b98a4c" /></Mirror></>,
    bare: (g) => <path d="M88 58C86 48 94 40 101 38C100 44 106 42 111 46C107 48 113 52 112 58C104 62 95 62 88 58Z" fill={g.b} />,
  },
  hedgehog: {
    a: ['#fdeacb', '#f2d0a0', '#d9a970'], b: ['#a5784f', '#7b5232', '#55351d'], w: ['#fffaf0', '#fdeed4', '#ecd3ab'],
    eyes: { dx: 18, y: 97, r: 7.8 }, mouth: { y: 118 }, blush: { dx: 30, y: 113 },
    top: { y: 46, s: 0.95 }, side: { x: 134, y: 60, s: 0.95 }, neck: { y: 138, w: 60 }, ears: { dx: 54, y: 97, top: 36 },
    back: (g) => <><path d={quills(100, 138, 42, 55, 19, -40, 220)} fill="#5f3d22" /><ellipse cx="100" cy="142" rx="47" ry="42" fill={g.b} /></>,
    body: (g) => <Sit g={g} />,
    behind: (g) => <><path d={quills(100, 90, 50, 65, 19, 142, 398)} fill="#5f3d22" /><path d={quills(100, 90, 42, 56, 17, 148, 392)} fill="#8a6040" /><circle cx="100" cy="91" r="46" fill={g.b} />
      <path d={quills(100, 96, 33, 47, 13, 180, 360)} fill="#9d7350" /></>,
    head: (g) => <><Mirror><g className="cr-ear"><circle cx="66" cy="80" r="10" fill={g.a} /><circle cx="66.5" cy="80.5" r="5" fill="#e79a86" /></g></Mirror>
      <path d="M100 78C106 68 122 68 131 77C140 86 141 101 137 113C131 128 116 135 100 135C84 135 69 128 63 113C59 101 60 86 69 77C78 68 94 68 100 78Z" fill={g.a} /><Nose y={109} rx={7.5} ry={5.8} /></>,
  },
  sloth: {
    a: ['#c9ab8a', '#a18263', '#745a41'], b: ['#7d5b42', '#5c4030', '#402a1e'], w: ['#fff5e4', '#f2dfc2', '#d8bd97'],
    eyes: { dx: 21, y: 95, r: 6.8 }, mouth: { y: 115, w: 11 }, blush: { dx: 35, y: 114 },
    top: { y: 53, s: 0.98 }, side: { x: 130, y: 58, s: 0.95 }, neck: NECK, ears: EARS,
    body: (g) => <Sit g={g} claws="#f3e4c9" pad="#5c4030" />,
    head: (g) => <><path d={SKULL} fill={g.a} /><path d="M100 70C124 66 140 80 140 99C140 119 122 129 100 129C78 129 60 119 60 99C60 80 76 66 100 70Z" fill={g.w} />
      <Mirror><path d="M91 90C84 84 74 86 68 94C62 102 58 110 61 113C66 116 78 108 86 103C92 99 94 94 91 90Z" fill={g.b} /></Mirror><Shine y={62} rx={14} ry={5} /><Nose y={105} rx={8} ry={5.4} /></>,
    bare: (g) => <path d="M84 57C86 48 93 43 97 41C97 47 101 44 107 42C105 47 112 48 117 53C110 60 92 62 84 57Z" fill={g.a} />,
  },
  penguin: {
    a: ['#5a6b86', '#33415a', '#1d2739'], b: ['#ffc15a', '#f79a1f', '#d9730c'], w: ['#ffffff', '#f8fafc', '#d3dce8'],
    eyes: { dx: 18, y: 84, r: 7.8 }, blush: { dx: 30, y: 100, c: '#ff9fae' },
    top: { y: 41, s: 0.96 }, side: { x: 130, y: 52, s: 0.95 }, neck: { y: 121, w: 86 }, ears: { dx: 49, y: 86, top: 36 },
    body: (g) => <><Mirror><path d="M80 176C70 176 62 184 64 189H94C96 182 90 176 80 176Z" fill={g.b} /><path d="M72 184v5M80 183v6M88 184v5" stroke="#c9690a" strokeWidth="1.8" strokeLinecap="round" /></Mirror>
      <path d="M100 74C136 74 150 116 148 148C147 173 126 184 100 184C74 184 53 173 52 148C50 116 64 74 100 74Z" fill={g.a} />
      <path d="M100 100C124 100 134 122 133 146C132 166 118 176 100 176C82 176 68 166 67 146C66 122 76 100 100 100Z" fill={g.w} />
      <Mirror><g className="cr-arm"><path d="M58 112C42 122 34 144 40 160C44 164 50 160 53 154C58 144 62 134 64 126Z" fill={g.a} /></g></Mirror></>,
    head: (g) => <><path d="M100 38C132 38 149 60 149 85C149 110 128 124 100 124C72 124 51 110 51 85C51 60 68 38 100 38Z" fill={g.a} />
      <path d="M100 71C106 60 124 58 133 69C142 81 139 100 127 109C119 115 109 117 100 117C91 117 81 115 73 109C61 100 58 81 67 69C76 58 94 60 100 71Z" fill={g.w} />
      <Shine x={82} y={51} /><path d="M100 90C107 90 112 94 112 97C112 101 106 105 100 107C94 105 88 101 88 97C88 94 93 90 100 90Z" fill={g.b} /><path d="M89 97.5q11 5 22 0" fill="none" stroke="#c9690a" strokeWidth="1.8" strokeLinecap="round" /></>,
    bare: (g) => <path d="M94 41C93 32 98 27 103 25C102 30 107 29 110 32C106 34 107 38 106 42Z" fill={g.a} />,
  },
  owl: {
    a: ['#b98a62', '#8f633f', '#654126'], b: ['#ffcf6a', '#f5a623', '#cf7d0d'], w: ['#fff7e6', '#f7e3bf', '#dfc08d'],
    eyes: { dx: 22, y: 86, r: 10, ring: '#f5a623' }, blush: { dx: 40, y: 106 },
    top: { y: 47, s: 0.95 }, side: { x: 131, y: 53, s: 0.95 }, neck: { y: 122, w: 84 }, ears: { dx: 51, y: 86, top: 42 },
    body: (g) => <><Mirror><path d="M74 188c0-8 3-11 6-11s4 3 4 7c0-4 2-7 5-7s5 4 5 11Z" fill={g.b} /></Mirror>
      <path d="M100 80C134 80 148 116 147 146C146 172 126 185 100 185C74 185 54 172 53 146C52 116 66 80 100 80Z" fill={g.a} />
      <path d="M100 108C122 108 131 126 130 146C129 166 116 176 100 176C84 176 71 166 70 146C69 126 78 108 100 108Z" fill={g.w} />
      <Scallops rows={[[133, 3], [145, 4], [157, 3], [168, 2]]} c="#c99b62" w={6.5} />
      <Mirror><g className="cr-arm"><path d="M60 112C42 124 38 152 50 172C62 166 68 146 66 124Z" fill="#6f4a2c" /><path d="M48 140q6 5 13 2M49 152q6 4 11 1" fill="none" stroke="#a97c52" strokeWidth="2.4" strokeLinecap="round" /></g></Mirror></>,
    behind: (g) => <Mirror><path className="cr-ear" d="M54 72C48 52 48 36 52 28C64 34 78 42 88 50Z" fill={g.a} /></Mirror>,
    head: (g) => <><path d="M100 45C132 45 151 63 151 87C151 112 128 125 100 125C72 125 49 112 49 87C49 63 68 45 100 45Z" fill={g.a} />
      <Mirror><circle cx="78" cy="87" r="23" fill={g.w} /><path d="M57 87a21 21 0 0 1 6-15M99 87" fill="none" stroke="#d9b77f" strokeWidth="2" strokeLinecap="round" /></Mirror>
      <path d="M100 68L88 52C96 56 104 56 112 52Z" fill="#6f4a2c" /><path d="M100 90C105 90 108 94 107 98C106 104 102 108 100 109C98 108 94 104 93 98C92 94 95 90 100 90Z" fill={g.b} /></>,
  },
  parrot: {
    a: ['#ff7b6b', '#e5392f', '#b01d1f'], b: ['#5fb4ff', '#2277e0', '#134fa8'], w: ['#ffffff', '#fff8f0', '#eadccd'],
    eyes: { dx: 22, y: 86, r: 7.6 }, blush: { dx: 34, y: 103, c: '#ffb3a8' },
    top: { y: 47, s: 0.94 }, side: { x: 130, y: 54, s: 0.95 }, neck: { y: 121, w: 82 }, red: true, ears: { dx: 48, y: 87, top: 42 },
    back: (g) => <g className="cr-tail"><path d="M112 164L150 196C141 200 130 198 122 192L98 176Z" fill={g.b} /><path d="M108 168L134 199C126 201 117 199 112 194L96 176Z" fill="#ffca3a" /></g>,
    body: (g) => <><Mirror><path d="M76 188c0-7 3-10 6-10s4 3 4 6c0-3 2-6 5-6s5 3 5 10Z" fill="#5a5560" /></Mirror>
      <path d="M100 80C132 80 145 116 144 146C143 172 124 184 100 184C76 184 57 172 56 146C55 116 68 80 100 80Z" fill={g.a} />
      <Scallops rows={[[136, 3], [148, 4], [160, 3]]} c="#ff9d8d" w={6.5} />
      <Mirror><g className="cr-arm"><path d="M61 110C43 120 37 150 48 176C62 168 70 146 68 122Z" fill={g.b} /><path d="M61 110C47 118 42 132 42 145C52 146 64 140 68 126Z" fill="#ffca3a" /><path d="M61 110C52 114 47 121 45 128C54 129 63 125 66 116Z" fill={g.a} /></g></Mirror></>,
    head: (g) => <><path d="M100 45C131 45 148 63 148 87C148 112 127 125 100 125C73 125 52 112 52 87C52 63 69 45 100 45Z" fill={g.a} />
      <Mirror><ellipse cx="76" cy="90" rx="17" ry="19" fill={g.w} /><path d="M65 99q8 4 17 1M67 104q6 3 13 1" stroke="#e8a59d" strokeWidth="1.6" fill="none" strokeLinecap="round" /></Mirror><Shine x={84} y={57} rx={14} ry={5} />
      <path d="M100 80C113 80 118 90 115 99C112 109 105 116 100 122C95 116 88 109 85 99C82 90 87 80 100 80Z" fill="#fdf0d8" /><path d="M89 104C95 109 105 109 111 104C108 111 104 117 100 122C96 117 92 111 89 104Z" fill="#3a3540" /><circle cx="95" cy="88" r="1.5" fill="#b59b78" /><circle cx="105" cy="88" r="1.5" fill="#b59b78" /></>,
    bare: () => <><path d="M96 49C88 40 84 30 86 24C94 28 99 36 101 46Z" fill="#ffca3a" /><path d="M100 48C97 36 99 26 104 20C109 28 108 40 105 48Z" fill="#e5392f" /></>,
  },
  flamingo: {
    a: ['#ffc1d6', '#ff8db4', '#e75f92'], b: ['#ff8db4', '#ee5f93', '#c43e72'], w: ['#ffffff', '#fff0f5', '#fbd3e1'],
    eyes: { dx: 15, y: 60, r: 6.2 }, blush: { dx: 25, y: 73, c: '#ff5f8f' },
    top: { y: 30, s: 0.72 }, side: { x: 122, y: 37, s: 0.75 }, neck: { y: 105, w: 34, straps: { y: 118, w: 62 } }, ears: { dx: 35, y: 60, top: 25 },
    back: (g) => <><path d="M106 150C108 162 108 174 107 187" stroke="#e75f92" strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M107 187h14" stroke="#e75f92" strokeWidth="6" strokeLinecap="round" />
      <path d="M92 150C92 160 84 166 92 172C96 174 102 173 106 171" stroke="#d9517f" strokeWidth="5" fill="none" strokeLinecap="round" />
      <g className="cr-tail"><path d="M134 138C152 130 164 116 168 106C172 120 166 136 158 144C166 142 172 142 176 144C168 156 150 160 134 154Z" fill={g.b} /></g></>,
    body: (g) => <><path d="M100 100C132 100 146 118 144 136C142 152 124 160 100 160C76 160 58 152 56 136C54 118 68 100 100 100Z" fill={g.a} />
      <path d="M88 116C84 104 88 90 90 76H110C112 90 116 104 112 116Z" fill={g.a} />
      <Mirror><g className="cr-arm"><path d="M66 116C50 122 46 142 58 156C74 154 82 140 82 126Z" fill={g.b} /><path d="M56 138q8 4 16 0M60 147q7 3 13-1" stroke="#ffc1d6" strokeWidth="2.4" fill="none" strokeLinecap="round" /></g></Mirror></>,
    head: (g) => <><path d="M100 28C124 28 136 43 136 60C136 78 121 88 100 88C79 88 64 78 64 60C64 43 76 28 100 28Z" fill={g.a} /><Shine x={86} y={39} rx={12} ry={5} />
      <path d="M100 63C111 63 117 69 115 77C113 86 106 95 100 98C94 95 87 86 85 77C83 69 89 63 100 63Z" fill={g.w} /><path d="M88 84C94 88 106 88 112 84C109 91 104 96 100 98C96 96 91 91 88 84Z" fill="#38303a" /><circle cx="96" cy="71" r="1.3" fill="#d98aa8" /><circle cx="104" cy="71" r="1.3" fill="#d98aa8" /></>,
    bare: () => <path d="M94 31C90 22 94 15 100 12C99 18 104 16 109 18C105 21 107 26 105 31Z" fill="#ee5f93" />,
  },
  turtle: {
    a: ['#b9e27f', '#86c04a', '#5b932b'], b: ['#c08a4e', '#935f2b', '#653c14'], w: ['#fff8d8', '#f5e6ab', '#dcc676'],
    eyes: { dx: 21, y: 90, r: 8.6 }, mouth: { y: 109, w: 11 }, blush: { dx: 34, y: 107, c: '#ff9f8f' },
    top: { y: 53, s: 0.95 }, side: { x: 130, y: 58, s: 0.95 }, neck: { y: 131, w: 56 }, ears: { dx: 47, y: 92, top: 48 },
    back: (g) => <><path className="cr-tail" d="M140 178C152 184 164 184 170 178C162 176 156 170 150 164Z" fill={g.a} /><path d="M100 104C142 104 162 132 160 158C158 178 134 186 100 186C66 186 42 178 40 158C38 132 58 104 100 104Z" fill={g.b} />
      <path d="M48 128l14 10M43 150l16 2M50 170l14-6M152 128l-14 10M157 150l-16 2M150 170l-14-6" stroke="#e0b173" strokeWidth="3" strokeLinecap="round" /></>,
    body: (g) => <><Mirror><ellipse cx="70" cy="181" rx="18" ry="10.5" fill={g.a} /><path d="M58 184v4M66 186v4M74 186v4" stroke="#f3f0d2" strokeWidth="2.6" strokeLinecap="round" /></Mirror>
      <path d="M100 118C124 118 137 138 136 158C135 176 120 184 100 184C80 184 65 176 64 158C63 138 76 118 100 118Z" fill={g.w} />
      <path d="M100 122V183M68 146H132M66 165H134" stroke="#d3b862" strokeWidth="2.4" strokeLinecap="round" />
      <Mirror><g className="cr-arm"><path d="M70 134C56 138 48 152 54 163C60 169 70 163 74 155C78 148 80 142 80 138Z" fill={g.a} /></g></Mirror></>,
    head: (g) => <><path d="M100 50C131 50 147 70 147 93C147 118 126 132 100 132C74 132 53 118 53 93C53 70 69 50 100 50Z" fill={g.a} /><Shine />
      <circle cx="118" cy="62" r="4" fill="#6fa838" opacity="0.6" /><circle cx="128" cy="71" r="3" fill="#6fa838" opacity="0.6" /><circle cx="111" cy="57" r="2.4" fill="#6fa838" opacity="0.6" />
      <circle cx="96.5" cy="102" r="1.5" fill="#4c7a22" /><circle cx="103.5" cy="102" r="1.5" fill="#4c7a22" /></>,
  },
  hamster: {
    a: ['#ffdca6', '#f2b264', '#cc8433'], w: ['#ffffff', '#fff8ec', '#f3dfc0'],
    eyes: { dx: 19, y: 92, r: 8 }, mouth: { y: 113 }, blush: { dx: 40, y: 112, c: '#ff9d9d' },
    top: { y: 53, s: 0.94 }, side: { x: 129, y: 57, s: 0.95 }, neck: NECK, ears: { dx: 53, y: 97, top: 47 },
    back: (g) => <circle className="cr-tail" cx="141" cy="176" r="7" fill={g.w} />,
    body: (g, chest) => <><path d="M100 114C131 114 147 145 145 168C143 186 124 190 100 190C76 190 57 186 55 168C53 145 69 114 100 114Z" fill={g.a} /><ellipse cx="100" cy="162" rx="30" ry="26" fill={g.w} />
      <Mirror><g className="cr-foot"><ellipse cx="74" cy="184" rx="14" ry="7.5" fill="#ffb9ae" /><path d="M64 184.500h5M70 186.500h5" stroke="#dd8476" strokeWidth="1.8" strokeLinecap="round" /></g></Mirror>
      {!chest && <g transform="rotate(12 100 152)"><path d="M100 136C109 144 111 158 100 168C89 158 91 144 100 136Z" fill="#4a3b3f" /><path d="M100 140V164M95.500 146C94.500 152 95 158 97 162M104.500 146C105.500 152 105 158 103 162" stroke="#f4ead9" strokeWidth="1.8" strokeLinecap="round" fill="none" /></g>}
      <Mirror><g className="cr-arm"><path d="M70 136C64 144 68 156 80 158C90 159 94 152 90 147C84 146 80 142 79 136Z" fill={g.a} /><path d="M86 149v5M90.500 149.500v4" stroke="#cc8433" strokeWidth="1.700" strokeLinecap="round" /></g></Mirror></>,
    behind: (g) => <Mirror><g className="cr-ear"><circle cx="63" cy="57" r="14.500" fill={g.a} /><circle cx="64" cy="58.500" r="8.500" fill="#f7a9a4" /></g></Mirror>,
    head: (g) => <><path d="M100 50C132 50 152 71 155 97C157 124 131 135 100 135C69 135 43 124 45 97C48 71 68 50 100 50Z" fill={g.a} />
      <Mirror><path d="M100 98C88 92 60 92 47 104C48 126 72 135 100 135Z" fill={g.w} /></Mirror><path d="M93 52C95 66 96 78 100 90C104 78 105 66 107 52C103 50 97 50 93 52Z" fill="#cc8433" opacity="0.55" />
      <Shine /><Whiskers /><path d="M95 104h10q1 0 0.2 1.200l-4 4.200q-1.200 1.100-2.400 0l-4-4.200q-0.800-1.200 0.200-1.200Z" fill="#ef7f86" /></>,
  },
  raccoon: {
    a: ['#ccd2de', '#98a0b2', '#6b7386'], b: ['#5b6072', '#3e4252', '#2a2d3a'], w: ['#ffffff', '#f7f8fb', '#dde1ea'],
    eyes: { dx: 21, y: 93, r: 7.8, ring: '#d9a24a' }, mouth: { y: 118 }, blush: { dx: 39, y: 113 },
    top: { y: 54, s: 0.92 }, side: { x: 130, y: 58, s: 0.95 }, neck: NECK, ears: EARS,
    back: (g) => <g className="cr-tail"><path d="M122 178C166 188 190 156 180 122C174 104 156 108 157 124C158 144 146 154 124 156Z" fill={g.a} />
      <path d="M180 122C174 104 156 108 157 124C157 128 156.500 131 155.800 134C164 128 173 128 182 133C181.800 129 181 125.500 180 122ZM153 141C162 139 172 142 180 149C178 156 174.500 162 170 166.500C163 158 156 153 147 151C149.500 148 151.500 145 153 141ZM138 155C146 158 153 164 158 174C152 177 145 179 138 179.500C137 170 134 162 129 156Z" fill={g.b} /></g>,
    body: (g) => <Sit g={g} arm={g.b} foot={g.b} pad="#9aa2b5" />,
    behind: (g) => <Mirror><g className="cr-ear"><path d="M52 80C44 56 46 36 53 27C70 31 86 43 94 57Z" fill={g.a} /><path d="M58 66C53 52 54 42 57.500 37C67 41 76 49 81 57Z" fill={g.w} /></g></Mirror>,
    head: (g) => <><path d={SKULL} fill={g.a} /><Mirror><path d="M100 78C88 74 62 76 50 92C48 108 60 118 76 116C90 114 98 104 100 94Z" fill={g.w} /><path d="M94 90C88 80 66 80 53 97C54 111 68 115 79 111C89 107 95 100 94 90Z" fill={g.b} /></Mirror>
      <path d="M94 52C95 66 96 78 100 92C104 78 105 66 106 52C102 50 98 50 94 52Z" fill={g.b} opacity="0.75" /><ellipse cx="100" cy="115" rx="19" ry="14" fill={g.w} /><Shine x={74} y={66} rx={13} ry={5.500} /><Nose y={108} rx={7.500} ry={5.400} /></>,
  },
  axolotl: {
    a: ['#ffe0ea', '#ffb3ca', '#ee83a6'], b: ['#ff9dbb', '#ec5f8c', '#c23f6d'], w: ['#fff6f9', '#ffe6ee', '#f9c3d4'],
    eyes: { dx: 31, y: 95, r: 7.4 }, mouth: { y: 107, w: 15 }, blush: { dx: 42, y: 110, c: '#ff6f9c' },
    top: { y: 55, s: 1 }, side: { x: 129, y: 60, s: 0.95 }, neck: { y: 133, w: 62 }, ears: { dx: 57, y: 98, top: 50 },
    back: (g) => <g className="cr-tail"><path d="M124 180C160 192 186 172 184 138C176 146 168 148 162 146C156 156 144 160 126 158Z" fill={g.b} opacity="0.75" /><path d="M124 178C154 186 176 168 180 146C168 158 150 162 126 160Z" fill={g.a} /></g>,
    body: (g) => <Sit g={g} belly={g.w} pad="#ec5f8c" />,
    behind: (g) => <Mirror>{[[52, 74, -58], [44, 92, -84], [47, 110, -112]].map(([x, y, r], i) => <g key={i} className="cr-ear"><g transform={`translate(${x} ${y}) rotate(${r})`}><path d="M-5 4C-7-10-5-26 0-38C5-26 7-10 5 4Z" fill={g.a} />
      <path d="M-4-4l-7-5M-4.500-12l-7-6M-4-20l-6-6M-3-28l-4-5M4-4l7-5M4.500-12l7-6M4-20l6-6M3-28l4-5" stroke="#ec5f8c" strokeWidth="3.400" strokeLinecap="round" /></g></g>)}</Mirror>,
    head: (g) => <><path d="M100 53C136 53 156 74 156 97C156 123 130 134 100 134C70 134 44 123 44 97C44 74 64 53 100 53Z" fill={g.a} /><path d="M50 112C64 122 136 122 150 112C142 128 122 134 100 134C78 134 58 128 50 112Z" fill={g.w} opacity="0.8" />
      <Shine y={66} rx={19} /><circle cx="118" cy="64" r="3" fill="#ec5f8c" opacity="0.35" /><circle cx="127" cy="70" r="2.200" fill="#ec5f8c" opacity="0.35" /><circle cx="110" cy="60" r="1.800" fill="#ec5f8c" opacity="0.35" /></>,
  },
  moonfox: {
    a: ['#ffffff', '#dfe5ff', '#a5b1ec'], b: ['#b9a6ff', '#8571ee', '#5a48c4'], w: ['#ffffff', '#ffffff', '#dfe4fb'],
    eyes: { dx: 21, y: 93, r: 8.4, ring: '#6f8bff' }, mouth: { y: 118 }, blush: { dx: 36, y: 110, c: '#c79bff' },
    top: { y: 55, s: 0.9 }, side: { x: 130, y: 57, s: 0.95 }, neck: NECK, ears: EARS,
    back: (g) => <>{[[-34, 0.98], [-6, 1.04], [20, 0.94]].map(([r, k], i) => <g key={i} className="cr-tail"><g transform={`translate(128 172) rotate(${r}) scale(${k})`}><path d="M-8 8C22 12 58-8 58-52C58-72 40-76 34-60C28-38 12-22-10-16Z" fill={g.a} /><path d="M58-52C58-72 40-76 34-60C32-53 29-47 25-41C33-46 37-38 42-43C46-37 52-38 56-36C57.500-41 58-46 58-52Z" fill={g.b} /></g></g>)}</>,
    body: (g) => <Sit g={g} arm={g.b} foot={g.b} pad="#dcd3ff" />,
    behind: (g) => <Mirror><g className="cr-ear"><path d="M55 82C43 50 47 26 54 15C72 23 90 40 97 58Z" fill={g.a} /><path d="M54 15C47 26 44 44 48 62C54 48 62 38 74 28C67 22 60 18 54 15Z" fill={g.b} opacity="0.9" /><path d="M61 69C56 52 58 41 61 34C71 40 79 49 84 58Z" fill="#c9bcff" /></g></Mirror>,
    head: (g) => <><path d={SKULL} fill={g.a} />
      <path d="M49 98C62 90 80 96 89 109C93 115 96 117 100 117C104 117 107 115 111 109C120 96 138 90 151 98C150 123 127 135 100 135C73 135 50 123 49 98Z" fill={g.w} />
      <path d="M103 60A10.500 10.500 0 1 0 110 77A9 9 0 0 1 103 60Z" fill="#8571ee" /><circle cx="100" cy="86" r="1.900" fill="#8571ee" /><Mirror><path d="M52 104l9 1.500M54 112l8-1" stroke="#8571ee" strokeWidth="2.800" strokeLinecap="round" opacity="0.7" /></Mirror>
      <Shine x={76} /><Nose y={110} c="#4a3f8f" /></>,
  },
  octopus: {
    a: ['#d9a8ff', '#ab6be8', '#7d3fc0'], w: ['#f8e8ff', '#e8caff', '#c79af0'],
    eyes: { dx: 22, y: 98, r: 9.2 }, mouth: { y: 116, w: 8 }, blush: { dx: 38, y: 113, c: '#ff8fc4' },
    top: { y: 36, s: 1 }, side: { x: 134, y: 52, s: 1 }, neck: { y: 137, w: 84, straps: { y: 142, w: 70 } }, pack: { x: 30, y: 96, rot: -14 }, ears: { dx: 53, y: 90, top: 30 },
    back: (g) => <><path className="cr-tail" d="M140 144C166 146 178 160 172 176C168 184 158 180 160 172" fill="none" stroke="#8a4bcd" strokeWidth="15" strokeLinecap="round" /><path className="cr-tail l" d="M60 144C34 146 22 160 28 176C32 184 42 180 40 172" fill="none" stroke="#8a4bcd" strokeWidth="15" strokeLinecap="round" /><path d="M66 130H134V160H66Z" fill={g.a} /></>,
    body: (g) => <><Mirror><path d="M74 142C60 150 48 168 56 180C62 188 74 184 71 175" fill="none" stroke={g.a} strokeWidth="17" strokeLinecap="round" /><path d="M91 146C88 158 78 172 86 183" fill="none" stroke={g.a} strokeWidth="17" strokeLinecap="round" />
      <circle cx="58" cy="166" r="3" fill="#f3d9ff" /><circle cx="57" cy="176" r="2.6" fill="#f3d9ff" /><circle cx="86" cy="164" r="3" fill="#f3d9ff" /><circle cx="83" cy="174" r="2.6" fill="#f3d9ff" /></Mirror><path d="M62 124H138V146C124 158 76 158 62 146Z" fill={g.a} /></>,
    head: (g) => <><path d="M100 32C136 32 155 60 154 92C153 122 130 139 100 139C70 139 47 122 46 92C45 60 64 32 100 32Z" fill={g.a} /><Shine x={76} y={54} rx={17} ry={9} />
      <circle cx="122" cy="50" r="5" fill="#8f50d4" opacity="0.5" /><circle cx="135" cy="64" r="3.6" fill="#8f50d4" opacity="0.5" /><circle cx="110" cy="42" r="3" fill="#8f50d4" opacity="0.5" /></>,
  },
  whale: {
    a: ['#8fd0ff', '#4a9fe6', '#2470b8'], w: ['#ffffff', '#eef7ff', '#c4dff5'],
    eyes: { dx: 33, y: 112, r: 8.4 }, mouth: { y: 127, w: 13 }, blush: { dx: 47, y: 127 },
    top: { y: 63, s: 1.05 }, side: { x: 143, y: 78, s: 1.05 }, neck: { y: 146, w: 140, straps: { y: 152, w: 92 } }, pack: { x: 40, y: 62, rot: -24 }, ears: { dx: 72, y: 112, top: 57 },
    back: (g) => <g className="cr-tail"><path d="M138 160C164 154 172 132 170 104" fill="none" stroke={g.a} strokeWidth="24" strokeLinecap="round" /><path d="M170 108C156 104 144 90 146 76C160 74 169 82 172 90C174 80 184 72 196 76C198 92 186 106 170 108Z" fill={g.a} /></g>,
    body: (g) => <><path d="M100 60C146 60 174 90 174 126C174 164 142 188 100 188C58 188 26 164 26 126C26 90 54 60 100 60Z" fill={g.a} />
      <path d="M28 138C48 150 152 150 172 138C166 168 138 188 100 188C62 188 34 168 28 138Z" fill={g.w} />
      <path d="M52 151C54 164 60 172 66 178M76 155C77 168 80 176 84 184M100 156V187M124 155C123 168 120 176 116 184M148 151C146 164 140 172 134 178" stroke="#a9cce9" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <Shine x={74} y={78} rx={22} ry={9} /></>,
    head: () => null,
    front: (g) => <Mirror><g className="cr-arm"><path d="M36 140C20 146 10 162 14 174C28 176 44 168 52 154Z" fill={g.a} stroke="#2f7fc6" strokeWidth="1.5" /></g></Mirror>,
    bare: () => <g className="cr-spout"><path d="M100 60C100 46 98 38 88 32M100 60C100 46 102 38 112 32" fill="none" stroke="#9fdcff" strokeWidth="6" strokeLinecap="round" /><circle cx="80" cy="37" r="5" fill="#9fdcff" /><circle cx="120" cy="37" r="5" fill="#9fdcff" /><circle cx="100" cy="24" r="4.5" fill="#c3eaff" /><ellipse cx="100" cy="62" rx="9" ry="3" fill="#2f7fc6" /></g>,
  },
  unicorn: {
    a: ['#ffffff', '#f7f2fc', '#d6c8e6'], b: ['#ff9fd0', '#c78bf5', '#7fb2ff'], w: ['#ffeaf3', '#ffd7e6', '#f3b6cd'],
    eyes: { dx: 22, y: 93, r: 8.8, ring: '#8a62d6' }, mouth: { y: 122 }, blush: { dx: 37, y: 110, c: '#ff9ec4' },
    top: { y: 50, s: 0.86, aside: { x: 126, y: 60, s: 0.66, rot: 17 } }, side: { x: 133, y: 62, s: 0.95 }, neck: NECK, ears: EARS,
    back: () => <g className="cr-tail"><path d="M132 172C164 178 176 156 168 132" fill="none" stroke="#ff9fd0" strokeWidth="9" strokeLinecap="round" /><path d="M134 178C172 188 188 160 178 136" fill="none" stroke="#c78bf5" strokeWidth="9" strokeLinecap="round" /><path d="M134 184C178 198 200 166 188 144" fill="none" stroke="#7fb2ff" strokeWidth="8" strokeLinecap="round" /></g>,
    body: (g) => <><Sit g={g} belly="#fff" foot="#c9b3e6" pad="#a88acb" /><path d="M66 158C64 164 68 168 73 166" stroke="#c9b3e6" strokeWidth="0" fill="none" /></>,
    behind: (g) => <><path d="M60 62C36 70 28 98 38 124C34 132 40 142 50 140C62 136 60 120 56 108Z" fill="#c78bf5" /><path d="M66 58C46 68 38 92 46 116C54 126 62 116 60 104Z" fill="#ff9fd0" />
      <Mirror><g className="cr-ear"><path d="M60 72C54 54 56 40 62 32C74 38 82 48 86 58Z" fill={g.a} /><path d="M65 63C62 53 63 46 66 41C72 46 76 51 78 57Z" fill="#ffb8d2" /></g></Mirror></>,
    head: (g) => <><path d={SKULL} fill={g.a} /><ellipse cx="100" cy="118" rx="28" ry="16" fill={g.w} /><Mirror><ellipse cx="91" cy="113.5" rx="2" ry="2.8" fill="#c77f9b" /></Mirror>
      <path d="M96 52C78 50 60 62 57 82C68 82 72 74 84 72C80 78 82 82 82 82C92 78 98 66 96 52Z" fill="#7fb2ff" /><path d="M98 51C84 51 72 60 68 74C78 72 84 66 92 66C97 62 99 56 98 51Z" fill="#ff9fd0" /></>,
    front: () => <><path d="M92 62C94 44 97 26 101 14C105 26 108 44 109 62C104 66 97 66 92 62Z" fill="#ffd35c" /><path d="M95 50l12 5M97 39l9 4M99 29l5 3" stroke="#e8a020" strokeWidth="2.4" strokeLinecap="round" /><path d="M97 58C98 44 99 32 101 20" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" fill="none" /></>,
  },
  dragon: {
    a: ['#8fe39b', '#46b868', '#1f8046'], b: ['#ffd27a', '#f5a53a', '#cc7613'], w: ['#fff6cf', '#fbe59a', '#e0bd58'],
    eyes: { dx: 22, y: 88, r: 8.6, ring: '#e2a51e' }, mouth: { y: 119, w: 11 }, blush: { dx: 38, y: 106, c: '#ff9a7a' },
    top: { y: 53, s: 0.86 }, side: { x: 135, y: 64, s: 0.95 }, neck: NECK, ears: EARS,
    back: (g) => <><Mirror><g className="cr-wing"><path d="M66 140C44 118 22 112 8 118C14 126 14 134 12 142C20 140 26 144 28 150C36 148 42 152 44 158C52 156 62 156 70 160Z" fill={g.b} /><path d="M66 142C46 126 28 120 10 119M66 146C52 136 38 134 28 149" fill="none" stroke="#c97814" strokeWidth="2.4" strokeLinecap="round" /></g></Mirror>
      <g className="cr-tail"><path d="M130 178C156 188 176 182 180 166" fill="none" stroke={g.a} strokeWidth="14" strokeLinecap="round" /><path d="M180 170C168 164 170 150 184 142C194 154 194 166 180 170Z" fill={g.b} /></g></>,
    body: (g) => <><Sit g={g} claws="#fff6cf" pad="#1f8046" /><path d="M79 150Q100 157 121 150M76 161Q100 168 124 161M78 172Q100 179 122 172" fill="none" stroke="#d8b24a" strokeWidth="2.2" strokeLinecap="round" /></>,
    behind: (g) => <Mirror><path d="M70 62C58 54 52 40 54 26C66 32 78 42 84 55Z" fill={g.b} /><path d="M59 40l10-3M63 49l11-4" stroke="#c97814" strokeWidth="2.2" strokeLinecap="round" /><g className="cr-ear"><path d="M54 92C40 92 30 84 26 74C38 70 50 74 58 82Z" fill={g.a} /><path d="M50 88C42 87 36 82 33 78C41 77 48 79 53 84Z" fill="#f5a53a" /></g></Mirror>,
    head: (g) => <><path d={SKULL} fill={g.a} /><ellipse cx="100" cy="115" rx="29" ry="17" fill="#7ad68c" /><Mirror><ellipse cx="90" cy="107" rx="2.6" ry="3.4" fill="#1c6a3a" /></Mirror><Shine />
      <path d="M100 60l6 8-6 8-6-8Z" fill="#2f9a55" opacity="0.7" /><Mirror><path d="M89 124l3 6 3-5Z" fill="#fff" /></Mirror></>,
    bare: (g) => <path d="M88 55L92 40L98 50L102 34L107 50L113 41L113 56C105 60 95 60 88 55Z" fill={g.b} />,
  },
  snowman: {
    a: ['#ffffff', '#eff6fe', '#bcd3ec'], b: ['#6b7488', '#474e60', '#2c3140'], w: ['#ffffff', '#f7fbff', '#d5e3f3'],
    eyes: { dx: 18, y: 86, r: 7 }, mouth: { y: 112, w: 11 }, blush: { dx: 33, y: 104, c: '#ffa3b3' },
    top: { y: 52, s: 0.92 }, side: { x: 129, y: 58, s: 0.95 }, neck: { y: 129, w: 66 }, ears: { dx: 46, y: 91, top: 46 },
    body: (g, chest) => <><Mirror><g className="cr-arm"><path d="M64 146C50 142 38 130 28 116M38 128L24 128M32 121L34 108" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="8.500" strokeLinecap="round" /><path d="M64 146C50 142 38 130 28 116M38 128L24 128M32 121L34 108" fill="none" stroke="#8a5a34" strokeWidth="5" strokeLinecap="round" /></g></Mirror>
      <path d="M100 116C132 116 150 136 150 157C150 179 128 190 100 190C72 190 50 179 50 157C50 136 68 116 100 116Z" fill={g.a} /><path d="M140 136C152 156 140 184 104 189C132 190 150 178 150 157C150 149 146 142 140 136Z" fill="#a9c4e2" opacity="0.4" />
      {!chest && <circle cx="100" cy="146" r="4.600" fill="#3a3f4c" />}<circle cx="100" cy="162" r="4.600" fill="#3a3f4c" /><circle cx="100" cy="177" r="4.200" fill="#3a3f4c" /><circle cx="98.600" cy="160.500" r="1.300" fill="#fff" opacity="0.6" /></>,
    head: (g) => <><path d="M100 48C128 48 147 67 147 91C147 116 127 131 100 131C73 131 53 116 53 91C53 67 72 48 100 48Z" fill={g.a} /><Shine x={76} y={66} rx={14} ry={7} />
      <path d="M97 94C104 92 120 97 131 104C121 107 105 107 98 104C93 102 93 96 97 94Z" fill="#ff8f2e" /><path d="M108 95.500l-1.500 5M116 98l-1 4" stroke="#d96f12" strokeWidth="1.800" strokeLinecap="round" /></>,
    bare: (g) => <g transform="rotate(-8 100 50)"><path d="M78 52L83 22H117L122 52C110 58 90 58 78 52Z" fill={g.b} /><ellipse cx="100" cy="22" rx="17" ry="4.500" fill="#7d879c" /><ellipse cx="100" cy="53" rx="33" ry="7" fill={g.b} /><path d="M79.500 44C92 50 108 50 120.500 44L121.500 50C110 56 90 56 78.500 50Z" fill="#e0304a" /><path d="M88 27L86 40" stroke="#fff" strokeOpacity="0.35" strokeWidth="3.600" strokeLinecap="round" /></g>,
  },
  deer: {
    a: ['#dba878', '#b67d4e', '#875531'], b: ['#a97c52', '#7f5733', '#59391d'], w: ['#fff8ec', '#f8e6cb', '#e0c097'],
    eyes: { dx: 22, y: 88, r: 8.400 }, mouth: { y: 122 }, blush: { dx: 37, y: 107 },
    top: { y: 54, s: 0.8 }, side: { x: 131, y: 62, s: 0.9 }, neck: NECK, ears: EARS,
    back: (g) => <path className="cr-tail" d="M136 176C148 166 160 168 160 178C156 186 144 186 136 182Z" fill={g.w} />,
    body: (g) => <><Sit g={g} foot="#59391d" pad="#8a6a48" /><path d="M78 126C84 140 90 134 94 146C97 138 101 140 104 148C108 138 114 140 122 126C110 132 90 132 78 126Z" fill={g.w} /></>,
    behind: (g) => <Mirror><path d="M76 58C68 44 60 34 50 26M64 41C60 32 60 20 64 11M55 31C46 30 38 24 34 14" fill="none" stroke={g.b} strokeWidth="8" strokeLinecap="round" /><path d="M73 52C66 41 59 33 51 27" fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="2.400" strokeLinecap="round" /><g className="cr-ear"><path d="M58 82C44 84 30 78 24 66C36 60 52 62 62 72Z" fill={g.a} /><path d="M53 78C44 78 35 74 31 68C40 66 50 68 56 74Z" fill="#f3b9a6" /></g></Mirror>,
    head: (g) => <><path d={SKULL} fill={g.a} /><ellipse cx="100" cy="115" rx="27" ry="19" fill={g.w} /><Shine y={64} /><circle cx="100" cy="106" r="9.500" fill="#ec3a4c" /><circle cx="103" cy="109" r="6" fill="#c41f36" opacity="0.4" /><ellipse cx="96.500" cy="102" rx="3" ry="2.200" fill="#fff" opacity="0.8" /></>,
    bare: (g) => <path d="M86 57C86 47 94 41 101 40C100 46 106 44 112 48C108 50 114 53 114 58C106 63 94 63 86 57Z" fill={g.a} />,
  },
  camel: {
    a: ['#f0c78f', '#d59f5b', '#b07a3a'], b: ['#a56d38', '#7e4d20', '#573010'], w: ['#fff3dd', '#f9e1ba', '#e2bd86'],
    eyes: { dx: 20, y: 62, r: 7.4 }, mouth: { y: 101, w: 10 }, blush: { dx: 32, y: 78 },
    top: { y: 33, s: 0.76 }, side: { x: 124, y: 38, s: 0.85 }, neck: { y: 122, w: 48 }, ears: { dx: 39, y: 64, top: 25 },
    back: (g) => <><path className="cr-tail" d="M150 172C166 170 174 178 170 188" fill="none" stroke={g.a} strokeWidth="6" strokeLinecap="round" />
      <Mirror><path d="M98 188C56 192 26 182 27 158C28 136 36 112 48 100C55 94 64 95 70 104H98Z" fill={g.a} /><path d="M37 120C39 108 47 95 56 97C64 99 68 108 71 116C65 114 62 121 56 116C52 124 43 126 37 120Z" fill={g.b} /></Mirror></>,
    body: (g) => <><Sit g={g} pad="#7e4d20" /><path d="M76 84H124C122 112 122 126 130 142C120 152 80 152 70 142C78 126 78 112 76 84Z" fill={g.a} /><path d="M84 141C88 150 92 146 94 152C97 147 99 150 101 154C104 148 107 151 108 146C112 148 114 145 116 140C106 146 94 146 84 141Z" fill={g.b} opacity="0.85" /></>,
    behind: (g) => <Mirror><g className="cr-ear"><path d="M70 48C58 46 48 38 47 29C58 27 72 32 78 42Z" fill={g.a} /><path d="M67 43C60 41 55 37 53 33C60 33 67 36 71 41Z" fill="#e8a189" /></g></Mirror>,
    head: (g) => <><path d="M100 28C124 28 139 42 139 61C139 73 133 80 130 88C133 108 121 119 100 119C79 119 67 108 70 88C67 80 61 73 61 61C61 42 76 28 100 28Z" fill={g.a} />
      <path d="M100 78C118 78 131 87 130 99C129 112 116 119 100 119C84 119 71 112 70 99C69 87 82 78 100 78Z" fill={g.w} /><Mirror><ellipse cx="89" cy="90" rx="2.6" ry="4" fill="#6b421c" transform="rotate(32 89 90)" /><path d="M71 57l-7-2M73 52l-5-5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" /></Mirror><path d="M100 92V100" stroke="#6b421c" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" /><Shine x={82} y={41} rx={13} ry={5} /></>,
    bare: (g) => <path d="M80 36C76 25 86 18 92 21C93 12 106 12 107 20C116 16 125 25 119 35C109 42 90 42 80 36Z" fill={g.b} />,
  },
  kangaroo: {
    a: ['#dba476', '#b97945', '#8b5023'], w: ['#fff3e0', '#f7dfbd', '#ddb98a'],
    eyes: { dx: 20, y: 91, r: 8.2 }, mouth: { y: 118 }, blush: { dx: 34, y: 108 },
    top: { y: 57, s: 0.82 }, side: { x: 130, y: 64, s: 0.92 }, neck: { y: 131, w: 54 }, ears: { dx: 45, y: 93, top: 52 },
    back: (g) => <path className="cr-tail" d="M124 172C158 194 186 184 192 160" fill="none" stroke={g.a} strokeWidth="17" strokeLinecap="round" />,
    body: (g, chest) => <><path d={PEAR} fill={g.a} /><path d="M100 126C116 126 127 142 127 160C127 178 116 187 100 187C84 187 73 178 73 160C73 142 84 126 100 126Z" fill={g.w} />
      {!chest && <g><path d="M90 146C86 138 86 132 89 129C93 131 95 137 96 142ZM110 146C114 138 114 132 111 129C107 131 105 137 104 142Z" fill="#b97945" /><path d="M100 139C110 139 115 145 115 152C115 160 108 164 100 164C92 164 85 160 85 152C85 145 90 139 100 139Z" fill="#c98a57" /><circle cx="94" cy="151" r="2.3" fill={INK} /><circle cx="106" cy="151" r="2.3" fill={INK} /><ellipse cx="100" cy="155" rx="2.6" ry="1.9" fill={INK} /></g>}
      <path d="M74 157C88 164 112 164 126 157C128 176 118 187 100 187C82 187 72 176 74 157Z" fill={g.a} /><path d="M75 158.5C88 165 112 165 125 158.5" fill="none" stroke="#8b5023" strokeWidth="2.4" strokeLinecap="round" />
      <Mirror><path d="M52 188C46 188 45 180 52 178L82 173C90 172 92 188 84 189Z" fill={g.a} /><path d="M56 183h6" stroke="#8b5023" strokeWidth="2" strokeLinecap="round" /><g className="cr-arm"><path d="M72 134C63 140 60 149 65 156C70 160 77 157 78 151C78 145 81 141 83 137Z" fill="#8b5023" /></g></Mirror></>,
    behind: (g) => <Mirror><g className="cr-ear"><path d="M66 74C48 56 44 26 52 10C70 16 86 40 88 62Z" fill={g.a} /><path d="M68 62C56 48 54 30 57 21C68 28 78 44 80 58Z" fill="#f2b6a4" /></g></Mirror>,
    head: (g) => <><path d="M100 53C128 53 145 70 145 92C145 108 135 116 127 124C119 132 110 135 100 135C90 135 81 132 73 124C65 116 55 108 55 92C55 70 72 53 100 53Z" fill={g.a} />
      <path d="M100 99C114 99 124 107 121 118C118 129 110 135 100 135C90 135 82 129 79 118C76 107 86 99 100 99Z" fill={g.w} /><Shine y={65} /><Nose y={108} rx={8} ry={5.8} /></>,
  },
}
export const critterOf = (key: string): Critter => CRITTERS[key] ?? CRITTERS.fox
