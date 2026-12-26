/*
 * The mascots as icons: the very same drawings (src/lib/critters.tsx), a portrait of each pressed out of clay.
 * Nothing is drawn twice: a mascot repainted in the app is repainted here on the next run of scripts/icons.mjs.
 */
import { build } from 'esbuild'
import { clay, lin } from './icons-more.mjs'

/** The two colours behind each one, and the ink of its shadows. `all`: a portrait of the whole body, not of the head alone. */
export const PETS = {
  hamster: ['#ffe3ea', '#ffb0c2', '#6b3f16'], raccoon: ['#ffeab5', '#ffcb66', '#2a2d3a'], axolotl: ['#c4f1f5', '#74cfdc', '#8a2f57'], moonfox: ['#3b3f94', '#7b63d6', '#2c2470'],
  fox: ['#d9f3e6', '#8fd6bd', '#2b5a4a'], cat: ['#d5e6ff', '#9dbdf5', '#33488a'], dog: ['#cfeeff', '#86c8f0', '#5b3a24'], rabbit: ['#ffd9e6', '#ff9dbd', '#8a3f63'],
  bear: ['#ffe9b3', '#ffc861', '#5f3719'], panda: ['#d3f2c4', '#8ed07f', '#2d4a30'], koala: ['#e4dcff', '#b6a2f2', '#42406b'], lion: ['#c9efff', '#7fc4ee', '#7a3d0f'],
  hedgehog: ['#ffe0c4', '#ffb07c', '#4f2f1c'], sloth: ['#d9f5c8', '#93cf86', '#4a3524'], penguin: ['#d9f2ff', '#93cdf5', '#1f2d52'], owl: ['#3a3f86', '#6a5bb8', '#221a44'],
  parrot: ['#fff0b8', '#ffd45c', '#6b1f1f'], flamingo: ['#c6f3ec', '#7dd8cb', '#8a2f57'], turtle: ['#c8f0ff', '#7cc9ea', '#2f5a2c'], octopus: ['#bfeaf5', '#5fb9d6', '#4a2a70'],
  whale: ['#ffe3ea', '#ffb3c6', '#1f3f78'], unicorn: ['#e6d8ff', '#b99cf5', '#6b4a8a'], dragon: ['#ffe2c9', '#ffad7a', '#1f5a3a'], snowman: ['#9fd4ff', '#5b9fe8', '#2f5486'],
  deer: ['#c8f0da', '#6fc39c', '#4f2f1c'], camel: ['#bfe8ff', '#7fc0ea', '#6b4420'], kangaroo: ['#e3f5c4', '#a8d472', '#6b3a1c'],
}
const WHOLE = new Set(['whale', 'octopus', 'turtle', 'snowman', 'flamingo'])

/** SVG insides for each mascot; `page` is an open browser page, it measures the drawings. */
export async function petIcons(page) {
  const out = await build({
    stdin: { contents: "import { renderToStaticMarkup as r } from 'react-dom/server'; import { Critter } from './src/screens/Critter'; export const draw = (k) => r(<Critter kind={k} still />)", resolveDir: process.cwd(), loader: 'tsx' },
    bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(process.cwd() + '/x.js');" },
  })
  const { draw } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'))
  const icons = {}
  for (const [kind, [c1, c2, ink]] of Object.entries(PETS)) {
    await page.setContent(draw(kind))
    const { defs, body, box } = await page.evaluate((whole) => {
      const svg = document.querySelector('svg'), g = svg.querySelector(whole ? '.cr-all' : '.cr-head')
      // Ears, wings and tails are pieces of their own; the rest of the head is one piece with a face on it.
      const b = g.getBBox(), parts = [...g.querySelectorAll('.cr-ear, .cr-tail, .cr-wing')]
      g.querySelectorAll('.cr-talk').forEach((e) => e.remove())
      parts.forEach((e) => e.setAttribute('filter', 'url(#m)'))
      return { defs: svg.querySelector('defs').innerHTML, body: g.innerHTML, box: [b.x, b.y, b.width, b.height] }
    }, WHOLE.has(kind))
    const k = Math.min(336 / box[2], 344 / box[3]), x = 256 - (box[0] + box[2] / 2) * k, y = 254 - (box[1] + box[3] / 2) * k
    icons[kind] = `<defs>${lin('bg', [c1, c2])}${clay('k', 4.2, ink, { lit: .6, low: .34 })}${clay('m', 2.6, ink, { lit: .5, low: .3 })}${clay('o', 6, ink, { lit: .4, low: .2, drop: .6 })}${defs}</defs>
      <path fill="url(#bg)" d="M0 0h512v512H0z"/><circle cx="446" cy="62" r="92" fill="${c1}" filter="url(#o)"/><circle cx="54" cy="466" r="106" fill="${c2}" filter="url(#o)"/>
      <g filter="url(#k)" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})">${body}</g>`
  }
  return icons
}
