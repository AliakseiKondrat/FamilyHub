/*
 * The colours of the sections. Each has a hue of its own, the same in every theme, so it can be told by colour alone;
 * the theme only sets the tone: loud themes make them bright, quiet ones dusty. «Today» is the face of the app and wears
 * the theme's own colour; the section that would look like it takes the gold kept for this.
 */
type Pair = [string, string]
export interface Tone { headers?: Pair; family?: Pair[] }
/** Hue, lightness, chroma (OKLCH) of the bright end. */
type Slot = [number, number, number]
const GOLD: Slot = [90, 0.78, 0.155]
export const SLOTS: Record<string, Slot> = {
  calendar: [26, 0.61, 0.21], tasks: [256, 0.63, 0.18], groceries: [134, 0.74, 0.18], budget: [162, 0.6, 0.125], watch: [304, 0.6, 0.21],
  recipes: [58, 0.71, 0.165], pet: [58, 0.53, 0.085], travel: [233, 0.69, 0.14], dates: [275, 0.48, 0.2], inbox: [250, 0.62, 0.04],
  lists: [183, 0.77, 0.12], couple: [2, 0.7, 0.18], cycle: [358, 0.5, 0.18], wishlist: [322, 0.68, 0.22], us: [29, 0.77, 0.135],
  music: [338, 0.77, 0.12], more: [280, 0.42, 0.02], settings: [280, 0.73, 0.02],
}

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const gam = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
/** Hex to OKLab. */
export function lab(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
/** OKLCH to hex; a colour the screen cannot show loses chroma, not its hue. */
function hex(L: number, C: number, h: number): string {
  const a = Math.cos((h * Math.PI) / 180), b = Math.sin((h * Math.PI) / 180)
  for (let c = C; ; c = c > 0.004 ? c - 0.004 : 0) {
    const l = (L + c * (0.3963377774 * a + 0.2158037573 * b)) ** 3, m = (L - c * (0.1055613458 * a + 0.0638541728 * b)) ** 3, s = (L - c * (0.0894841775 * a + 1.291485548 * b)) ** 3
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    if (c === 0 || rgb.every((v) => v > -0.0005 && v < 1.0005)) return '#' + rgb.map((v) => Math.round(gam(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join('')
  }
}
/** How different two gradients look; under about 0.06 small icons start to be mixed up. */
export function apart(x: Pair, y: Pair): number {
  const d = (p: string, q: string) => { const u = lab(p), v = lab(q); return Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) }
  return d(x[0], y[0]) * 0.4 + d(x[1], y[1]) * 0.6
}

const made = new Map<string, Record<string, Pair>>()
export function sectionColors(look: Tone, home: Pair): Record<string, Pair> {
  const today = look.headers ?? home, fam = look.family ?? [today], key = JSON.stringify([today, fam])
  const known = made.get(key)
  if (known) return known
  const mean = fam.flat().map(lab).map(([, a, b]) => Math.hypot(a, b)).reduce((x, y) => x + y, 0) / (fam.length * 2)
  const k = Math.min(1.05, Math.max(0.8, mean / 0.15))
  const pair = ([h, L, C]: Slot): Pair => [hex(L - 0.17, C * k * 0.92, h - 14), hex(L, C * k, h)]
  const out: Record<string, Pair> = {}
  for (const [id, slot] of Object.entries(SLOTS)) out[id] = pair(slot)
  const near = Object.keys(out).reduce((x, y) => (apart(out[y], today) < apart(out[x], today) ? y : x))
  if (apart(out[near], today) < apart(pair(GOLD), today)) out[near] = pair(GOLD)
  out.today = today
  made.set(key, out)
  return out
}
