/* Keeps coloured text readable whatever colour a theme brings (WCAG contrast). */
const parse = (h: string) => {
  const x = h.replace('#', '')
  const f = x.length === 3 ? [...x].map((c) => c + c).join('') : x
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16))
}
const lum = (c: number[]) => {
  const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a: string, b: string) => {
  const x = lum(parse(a)), y = lum(parse(b))
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
/** The same hue, pushed darker (on light) or lighter (on dark) just until it can be read on `bg`. */
export function readable(color: string, bg: string, min = 4.6): string {
  if (!/^#([\da-f]{3}|[\da-f]{6})$/i.test(color) || !/^#([\da-f]{3}|[\da-f]{6})$/i.test(bg)) return color
  const to = lum(parse(bg)) > 0.3 ? 0 : 255
  const c = parse(color)
  for (let k = 0; k <= 20; k++) {
    const hex = '#' + c.map((v) => Math.round(v + (to - v) * (k / 20)).toString(16).padStart(2, '0')).join('')
    if (contrast(hex, bg) >= min) return hex
  }
  return to ? '#ffffff' : '#000000'
}
