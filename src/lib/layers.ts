/*
 * A drawing with moving parts, taken apart into layers.
 *
 * Something that moves inside an <svg> makes the phone draw the whole picture anew on every frame. Here the moving groups
 * (class «mv …», see art.ts) become boxes of their own, each holding a small picture that is drawn once and then only slid,
 * turned or faded by the graphics chip. What stands still between them stays in one piece.
 *
 * The length of one unit of the drawing is --q; everything is placed in it, so the picture can have any size.
 */
const NS = 'http://www.w3.org/2000/svg'
interface Box { x: number; y: number; w: number; h: number }
const n = (v: number) => +v.toFixed(2)
const made = new Map<string, string>()

/** Html of the layers, or null where there is no way to measure (then the plain drawing is used). */
export function layered(drawing: string, width: number, height: number): string | null {
  const known = made.get(drawing)
  if (known) return known
  if (typeof document === 'undefined' || !document.body) return null
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  svg.setAttribute('class', 'measure')
  svg.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px;visibility:hidden;pointer-events:none;overflow:visible`
  svg.innerHTML = drawing
  document.body.appendChild(svg)
  try {
    const zero = svg.getBoundingClientRect()
    if (!zero.width) return null
    const boxOf = (els: Element[]): Box | null => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      for (const e of els) { const r = e.getBoundingClientRect(); if (r.width || r.height) { x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom) } }
      return x1 >= x0 ? { x: x0 - zero.left, y: y0 - zero.top, w: x1 - x0, h: y1 - y0 } : null
    }
    const place = (b: Box, o: Box) => `left:calc(${n(b.x - o.x)}*var(--q));top:calc(${n(b.y - o.y)}*var(--q));width:calc(${n(b.w)}*var(--q));height:calc(${n(b.h)}*var(--q))`
    /** `wrap`: the still groups around these elements; `k`: how much they enlarge. */
    const walk = (els: Element[], wrap: [string, string], k: number, o: Box): string => {
      let html = '', still: Element[] = []
      const flush = () => {
        const b = still.length ? boxOf(still) : null
        if (b) {
          // A margin for the thickness of lines at the edge.
          const m = { x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 8 }
          html += `<svg style="${place(m, o)}" viewBox="${n(m.x)} ${n(m.y)} ${n(m.w)} ${n(m.h)}">${wrap[0]}${still.map((e) => e.outerHTML).join('')}${wrap[1]}</svg>`
        }
        still = []
      }
      for (const e of els) {
        const cls = e.getAttribute('class') ?? '', moving = /(^|\s)(mv|on-lit)(\s|$)/.test(cls), kids = [...e.children]
        if (moving) {
          flush()
          const b = boxOf([e])
          if (b) html += `<i class="${cls}" style="${place(b, o)};--u:calc(${n(k)}*var(--q));${e.getAttribute('style') ?? ''}">${walk(kids, wrap, k, b)}</i>`
        } else if (e.tagName === 'g' && e.querySelector('.mv, .on-lit')) {
          flush()
          const m = /^matrix|^translate|^scale|^rotate/.test(e.getAttribute('transform') ?? '') ? (e as SVGGElement).getCTM() : null, up = svg.getCTM()
          const open = (e.cloneNode(false) as Element).outerHTML.replace(/<\/g>$|\/>$/, (x) => (x === '/>' ? '>' : ''))
          html += walk(kids, [wrap[0] + open, '</g>' + wrap[1]], m && up ? Math.hypot(m.a, m.b) / Math.hypot(up.a, up.b) : k, o)
        } else still.push(e)
      }
      flush()
      return html
    }
    const html = walk([...svg.children], ['', ''], 1, { x: 0, y: 0, w: width, h: height })
    made.set(drawing, html)
    return html
  } finally { svg.remove() }
}
