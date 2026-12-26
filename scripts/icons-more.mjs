/*
 * Icons to choose besides the six that go with the looks (scripts/icons.mjs renders all of them).
 * The first six are of the same clay as the «clay» look; each of the others is made of its own material.
 * The mascots have portraits too: icons-pets.mjs.
 * The key is the file name and the value kept in the settings: small latin letters only (src/lib/iconlist.ts).
 */
export const HEART = 'M256 356C196 314 184 276 206 254c18-17 40-9 50 12 10-21 32-29 50-12 22 22 10 60-50 102Z'
export const lin = (id, stops, more = 'x2="0" y2="1"') => `<linearGradient id="${id}" x1="0" y1="0" ${more}>${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const rad = (id, a, b, more = 'cx=".4" cy=".32" r=".75"') => `<radialGradient id="${id}" ${more}><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`
const bg = (f = 'url(#b)') => `<path fill="${f}" d="M0 0h512v512H0z"/>`
/** Moves and scales a drawing that is centred on (256, y0) to (x, y). */
const at = (x, y, k, svg, rot = 0, y0 = 300) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k}) translate(-256 -${y0})">${svg}</g>`
/** Clay: a lit upper edge, a shaded lower one and a soft shadow underneath. n is the softness of the edge. */
export const clay = (id, n, ink, { drop = 1, lit = .75, low = .42 } = {}) => `<filter id="${id}" x="-100%" y="-100%" width="300%" height="350%"><feGaussianBlur in="SourceAlpha" stdDeviation="${n}" result="a"/>
  <feOffset in="a" dy="${-n * 1.4}" result="u"/><feComposite in="SourceAlpha" in2="u" operator="out" result="lo"/><feFlood flood-color="${ink}" flood-opacity="${low}"/><feComposite in2="lo" operator="in" result="dark"/>
  <feOffset in="a" dy="${n * 1.1}" result="d"/><feComposite in="SourceAlpha" in2="d" operator="out" result="up"/><feFlood flood-color="#fff" flood-opacity="${lit}"/><feComposite in2="up" operator="in" result="light"/>
  <feDropShadow in="SourceGraphic" dx="0" dy="${n * 1.3 * drop}" stdDeviation="${n * 1.1}" flood-color="${ink}" flood-opacity="${drop ? .42 : 0}" result="base"/><feMerge><feMergeNode in="base"/><feMergeNode in="dark"/><feMergeNode in="light"/></feMerge></filter>`
const ROOF = 'M112 246 256 124 400 246'
/** A clay house of parts: walls, a chimney, a rolled roof, a heart. */
const house = (wall, roof, heart, { big = 'k', mid = 'm', chimney = roof } = {}) => `<rect x="318" y="122" width="44" height="90" rx="14" fill="${chimney}" filter="url(#${mid})"/>
  <path d="M256 140 372 240v136q0 30-30 30H170q-30 0-30-30V240Z" fill="${wall}" filter="url(#${big})"/><path d="${ROOF}" fill="none" stroke="${roof}" stroke-width="50" stroke-linecap="round" stroke-linejoin="round" filter="url(#${mid})"/>
  <path d="${HEART}" fill="${heart}" stroke="${heart}" stroke-width="10" stroke-linejoin="round" filter="url(#${mid})"/>`
const star = (x, y, r, fill, more = '') => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * .52 : r; return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}` }).join('L')}Z" fill="${fill}" stroke="${fill}" stroke-width="${r * .35}" stroke-linejoin="round" ${more}/>`
const fir = (x, y, k, green, id = 'm') => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-9" y="-20" width="18" height="34" rx="6" fill="#8a5a3c"/>${[[-14, 62, 62], [-54, 50, 54], [-92, 36, 48]].map(([dy, w, h]) => `<path d="M0 ${dy - h}L${w} ${dy}H${-w}Z" fill="${green}" stroke="${green}" stroke-width="16" stroke-linejoin="round" filter="url(#${id})"/>`).join('')}</g>`
/** The same «random» every time, so that a picture does not change from one run to another. */
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

/* Cross-stitch and pixels are drawn from the same kind of picture: a letter for each square. */
const squares = (rows, ink, f) => rows.flatMap((r, y) => [...r].map((c, x) => (ink[c] ? f(x, y, ink[c]) : ''))).join('')

const PIXELS = [
  'aaaaaaaaaaaaaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaawwaaaaaaaaaaa',
  'aawwwwarraakKaaa',
  'bbbbbbrrrrbkKbbb',
  'bbbbbrrRRrrkKbbb',
  'bbbbrrRmmRrrKbbb',
  'bbbrrRmmmmRrrbbb',
  'ccrrRmmmmmmRrrcc',
  'ccrRmhhmmhhmRrcc',
  'ccccmhHhhhhmcccc',
  'ddddmhhhhhhmdddd',
  'ddddmmhhhhmmdddd',
  'ggggmmmhhmmmgggg',
  'gGggnnnnnnnnggGg',
  'GGGGGGGGGGGGGGGG',
]

const STITCH = [
  '..........rr..........',
  '.........rrrr...bb....',
  '........rrwwrr..bb....',
  '.......rrwwwwrr.bb....',
  '......rrwwwwwwrrbb....',
  '.....rrwwwwwwwwrrb....',
  '....rrwwwwwwwwwwrr....',
  '...rrwwwwwwwwwwwwrr...',
  '..rrwwwhhwwwwhhwwwrr..',
  '.rrwwwhhhhwwhhhhwwwrr.',
  '.r.wwwhhhhhhhhhhwww.r.',
  '...wwwhhhhhhhhhhwww...',
  '...wwwwhhhhhhhhwwww...',
  '...wwwwwhhhhhhwwwww...',
  '...wwwwwwhhhhwwwwww...',
  '...wwwwwwwhhwwwwwww...',
  '...wwwwwwwwwwwwwwww...',
  'g..bbbbbbbbbbbbbbbb..g',
  'gg.g..g...gg...g..g.gg',
]

const bricks = () => { const r = dice(7); let s = ''; for (let y = 0; y < 13; y++) for (let x = -1; x < 8; x++) s += `<rect x="${x * 76 + (y % 2) * 38 + 3}" y="${y * 40 + 3}" width="70" height="34" rx="5" fill="#fff" opacity="${(.02 + r() * .06).toFixed(3)}"/>`; return s }
const snow = (seed, n, f) => { const r = dice(seed); return Array.from({ length: n }, () => f(r(), r(), r())).join('') }

export const MORE = {
  // ——— clay ———
  dusk: `<defs>${lin('b', ['#2a2b6b', '#5b3fa3', '#8f56c4'])}${clay('k', 12, '#1a1050')}${clay('m', 6, '#1a1050')}${clay('q', 8, '#1a1050', { low: .55, lit: .3 })}${rad('g', '#ffd97a', '#ffd97a00', 'cx=".5" cy=".5" r=".5"').replace('stop-color="#ffd97a00"', 'stop-color="#ffd97a" stop-opacity="0"')}</defs>${bg()}
    <path d="M118 52a58 58 0 1 0 54 80 50 50 0 0 1-54-80Z" fill="#ffe08f" stroke="#ffe08f" stroke-width="8" stroke-linejoin="round" filter="url(#m)"/>${star(400, 66, 15, '#ffe9b5', 'filter="url(#m)"')}${star(454, 168, 10, '#ffe9b5', 'filter="url(#m)"')}${star(58, 232, 10, '#ffe9b5', 'filter="url(#m)"')}
    <path d="M-30 430q120-90 270-40t310-30v190H-30Z" fill="#4a3a9e" filter="url(#q)"/>${house('#cdbcff', '#ff8a70', '#ffd564')}<circle cx="256" cy="306" r="128" fill="url(#g)" opacity=".42"/>
    <path d="M-30 474q160-62 300-26t280-24v130H-30Z" fill="#3a2d87" filter="url(#q)"/>`,
  winter: `<defs>${lin('b', ['#8ccbff', '#c9e8ff'])}${clay('k', 12, '#2b5486')}${clay('m', 6, '#2b5486')}${clay('q', 9, '#4d83bd', { lit: .9, low: .34 })}</defs>${bg()}
    ${[[70, 84, 15], [160, 50, 10], [446, 76, 17], [380, 44, 9], [40, 214, 10], [470, 204, 11], [90, 300, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" filter="url(#m)"/>`).join('')}
    ${fir(430, 420, 1.02, '#3fa983')}${house('#fff1df', '#f0596b', '#f0596b')}
    <path d="M112 226Q180 160 240 108q16-13 32 0 60 52 128 118 8 22-12 22-14 0-20-16-8-14-20 0-8 22-26 8-10-28-26-12-8 14-22 2-14-32-20-32t-20 32q-14 12-22-2-16-16-26 12-18 14-26-8-12-14-20 0-6 16-20 16-20 0-12-22Z" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round" filter="url(#m)"/>
    <path d="M-30 424q130-46 290-14t290-26v170H-30Z" fill="#fff" filter="url(#q)"/>`,
  mugs: `<defs>${lin('b', ['#fff0cf', '#ffd290'])}${clay('k', 11, '#7a3f1a')}${clay('m', 6, '#7a3f1a')}${clay('q', 9, '#9b5a24', { lit: .5 })}</defs>${bg()}<circle cx="442" cy="60" r="86" fill="#ffe2ae" filter="url(#m)"/><path d="M-30 398q160-26 300-12t280-8v180H-30Z" fill="#e79a5b" filter="url(#q)"/>
    <path d="M136 280q-60-6-60 42t62 48" fill="none" stroke="#5aa9e6" stroke-width="28" stroke-linecap="round" filter="url(#m)"/><path d="M376 280q60-6 60 42t-62 48" fill="none" stroke="#ff7f7f" stroke-width="28" stroke-linecap="round" filter="url(#m)"/>
    <path d="M118 244h132v132q0 40-40 40h-52q-40 0-40-40Z" fill="#6ab8f2" stroke="#6ab8f2" stroke-width="12" stroke-linejoin="round" filter="url(#k)"/><path d="M262 244h132v132q0 40-40 40h-52q-40 0-40-40Z" fill="#ff8f8b" stroke="#ff8f8b" stroke-width="12" stroke-linejoin="round" filter="url(#k)"/>
    <ellipse cx="184" cy="246" rx="58" ry="13" fill="#6b3a22"/><ellipse cx="328" cy="246" rx="58" ry="13" fill="#6b3a22"/>${at(184, 334, .5, `<path d="${HEART}" fill="#fff" stroke="#fff" stroke-width="12" stroke-linejoin="round"/>`)}${at(328, 334, .5, `<path d="${HEART}" fill="#fff" stroke="#fff" stroke-width="12" stroke-linejoin="round"/>`)}
    ${at(256, 142, .92, `<path d="${HEART}" fill="#fff" stroke="#fff" stroke-width="26" stroke-linejoin="round" filter="url(#m)"/>`)}`,
  hug: `<defs>${lin('b', ['#ffe3ec', '#ffb0ca'])}${clay('k', 11, '#7a1f5a')}${clay('m', 6, '#7a1f5a')}</defs>${bg()}<circle cx="72" cy="70" r="90" fill="#ffcfdf" filter="url(#m)"/><circle cx="462" cy="458" r="100" fill="#ff9cbd" filter="url(#m)"/>
    ${at(324, 246, 1.72, `<path d="${HEART}" fill="#8d7cf2" stroke="#8d7cf2" stroke-width="22" stroke-linejoin="round" filter="url(#k)"/>`, 13)}${at(200, 282, 1.72, `<path d="${HEART}" fill="#ff6f86" stroke="#ff6f86" stroke-width="22" stroke-linejoin="round" filter="url(#k)"/>`, -13)}
    <g fill="none" stroke="#3a1440" stroke-width="10" stroke-linecap="round"><path d="M142 264q13-18 26 0M212 248q13-18 26 0M180 296q16 18 32-6"/><path d="M326 224q13-18 26 0M390 240q13-18 26 0M352 262q16 20 32 6"/></g><g fill="#ffd0d6" opacity=".7"><ellipse cx="142" cy="296" rx="16" ry="10"/><ellipse cx="248" cy="272" rx="16" ry="10"/></g><g fill="#ffb3e0" opacity=".6"><ellipse cx="414" cy="272" rx="16" ry="10"/><ellipse cx="324" cy="252" rx="14" ry="9"/></g>`,
  planet: `<defs>${lin('b', ['#141a4a', '#3b2a86'], 'x2=".6" y2="1"')}${rad('p', '#7fe6cf', '#2f9f9a')}${clay('k', 14, '#0a0a35', { low: .55, lit: .6 })}${clay('m', 6, '#0a0a35')}${clay('h', 10, '#0a0a35')}${lin('t', ['#ffe08f00', '#ffe08f'], 'x2="1" y2="0"').replace('stop-color="#ffe08f00"', 'stop-color="#ffe08f" stop-opacity="0"')}</defs>${bg()}
    ${snow(11, 26, (a, b, c) => `<circle cx="${(a * 512).toFixed(0)}" cy="${(b * 512).toFixed(0)}" r="${(1.5 + c * 3).toFixed(1)}" fill="#fff" opacity="${(.4 + c * .5).toFixed(2)}"/>`)}
    <g transform="rotate(145 420 96)"><path d="M424 84h118v24H424q-12-12 0-24Z" fill="url(#t)" transform="matrix(-1 0 0 1 848 0)" opacity=".9"/></g>${star(414, 98, 22, '#ffe08f', 'filter="url(#m)"')}
    <circle cx="96" cy="112" r="38" fill="#ffb38a" filter="url(#h)"/><circle cx="256" cy="366" r="136" fill="url(#p)" filter="url(#k)"/><g fill="#279088" opacity=".55"><ellipse cx="190" cy="352" rx="27" ry="20"/><ellipse cx="320" cy="396" rx="34" ry="25"/><ellipse cx="226" cy="438" rx="20" ry="13"/><ellipse cx="310" cy="314" rx="15" ry="10"/></g>
    ${at(246, 176, .58, house('#fff3ea', '#ff7d92', '#ff7d92', { big: 'h' }))}<g transform="rotate(26 256 366)">${fir(256, 236, .56, '#58c98b')}</g><g transform="rotate(-34 256 366)">${fir(256, 238, .42, '#58c98b')}</g>`,
  balloon: `<defs>${lin('b', ['#7cc4ff', '#d8f0ff'])}${clay('k', 14, '#2a4a86')}${clay('m', 6, '#2a4a86')}${clay('q', 8, '#6b9ccc', { lit: .95, low: .3 })}<clipPath id="c"><path d="M256 60c92 0 146 60 146 134 0 72-68 116-106 146h-80c-38-30-106-74-106-146C110 120 164 60 256 60Z"/></clipPath></defs>${bg()}
    <g fill="#fff" filter="url(#q)"><path d="M-20 214a40 40 0 0 1 66-26 34 34 0 0 1 50 30 26 26 0 0 1-6 50H-20Z"/><path d="M540 306a44 44 0 0 0-76-22 34 34 0 0 0-46 32 26 26 0 0 0 4 50h118Z"/><path d="M-20 520v-70a56 56 0 0 1 92-18 44 44 0 0 1 70 36 30 30 0 0 1 14 52Z"/></g>
    <g stroke="#7a4a2c" stroke-width="7" stroke-linecap="round"><path d="M222 336 216 392M290 336l6 56"/></g>
    <g filter="url(#k)"><g clip-path="url(#c)"><path fill="#ff7b84" d="M100 50h312v300H100z"/><path d="M256 60c-60 40-66 220-36 280h72c30-60 24-240-36-280Z" fill="#fff4e4"/><path d="M110 60h36c-30 110 10 240 74 280H100ZM402 60h-36c30 110-10 240-74 280h120Z" fill="#ffc861"/></g></g>
    ${at(256, 200, .92, `<path d="${HEART}" fill="#ff5c78" stroke="#ff5c78" stroke-width="12" stroke-linejoin="round" filter="url(#m)"/>`)}${at(256, 424, .36, house('#fff4e4', '#8d7cf2', '#ff5c78'), 0, 270)}`,

  // ——— other materials ———
  globe: `<defs>${lin('b', ['#143a5e', '#0c2140'])}${rad('v', '#3f86b8', '#143a5e00', 'cx=".5" cy=".42" r=".6"').replace('stop-color="#143a5e00"', 'stop-color="#143a5e" stop-opacity="0"')}${lin('i', ['#3f79b8', '#a6d4f2'])}${lin('w', ['#c8874e', '#7a4524'])}${clay('m', 5, '#0b2036')}${clay('q', 6, '#5c8cbb', { lit: .9, low: .4 })}${clay('z', 9, '#1d0d05')}<clipPath id="c"><circle cx="256" cy="226" r="158"/></clipPath>
      <radialGradient id="s" cx=".5" cy=".5" r=".5"><stop offset=".78" stop-color="#fff" stop-opacity="0"/><stop offset=".97" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity=".85"/></radialGradient></defs>${bg()}${bg('url(#v)')}
    <path d="M150 366h212l26 62q4 20-18 20H142q-22 0-18-20Z" fill="url(#w)" stroke="#8b5029" stroke-width="6" stroke-linejoin="round" filter="url(#z)"/><rect x="196" y="398" width="120" height="30" rx="10" fill="#ffd98a" filter="url(#m)"/>${at(256, 413, .17, `<path d="${HEART}" fill="#a8542a" stroke="#a8542a" stroke-width="16"/>`)}
    <circle cx="256" cy="226" r="158" fill="url(#i)"/><g clip-path="url(#c)">${fir(152, 316, .9, '#3a9a7a')}${fir(368, 306, .7, '#3a9a7a')}${at(256, 236, .62, house('#fff3e2', '#e2554f', '#e2554f', { big: 'm' }), 0, 270)}<path d="M80 306q90-32 180-10t180-8v120H80Z" fill="#fff" filter="url(#q)"/>
      ${snow(5, 30, (a, b, c) => `<circle cx="${(110 + a * 292).toFixed(0)}" cy="${(76 + b * 210).toFixed(0)}" r="${(3 + c * 5).toFixed(1)}" fill="#fff" opacity="${(.75 + c * .25).toFixed(2)}"/>`)}</g>
    <circle cx="256" cy="226" r="158" fill="url(#s)"/><path d="M136 204a124 124 0 0 1 62-88" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round" opacity=".85"/><circle cx="220" cy="104" r="9" fill="#fff" opacity=".85"/>`,
  ginger: `<defs>${lin('b', ['#c8323c', '#8f1826'])}${lin('c', ['#d08a45', '#b06a2c'])}${clay('k', 9, '#4a1405', { lit: .35, low: .5 })}${clay('i', 4, '#7c5a48', { lit: .9, low: .45 })}${clay('j', 5, '#5a0a10', { lit: .9 })}<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .16  0 0 0 0 .03  0 0 0 1.5 -.72"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>${bg()}
    ${[[64, 80], [448, 76], [58, 292], [456, 300], [118, 456], [398, 458], [256, 44]].map(([x, y]) => `<g transform="translate(${x} ${y})" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".42">${[0, 60, 120].map((a) => `<path transform="rotate(${a})" d="M0-20V20M-6-15 0-9 6-15M-6 15 0 9 6 15"/>`).join('')}</g>`).join('')}
    <g filter="url(#k)"><path id="u" d="M238 98q18-14 36 0l148 126q14 14 6 28-6 10-20 10h-18v124q0 28-28 28H150q-28 0-28-28V262h-18q-14 0-20-10-8-14 6-28Z" fill="url(#c)"/></g><path d="M238 98q18-14 36 0l148 126q14 14 6 28-6 10-20 10h-18v124q0 28-28 28H150q-28 0-28-28V262h-18q-14 0-20-10-8-14 6-28Z" filter="url(#n)" opacity=".5"/>
    <g fill="none" stroke="#fffaf2" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" filter="url(#i)"><path d="M108 236 256 112l148 124"/><path d="M146 226q6 26 24 8 2 28 24 10 4 26 24 8 6 24 25 6 13 18 26 0 19 18 25-6 20 18 24-8 22 18 24-10 18 18 24-8" stroke-width="10"/><path d="M146 282v102q0 8 8 8h204q8 0 8-8V282" stroke-width="10"/></g>
    ${at(256, 326, .84, `<path d="${HEART}" fill="#e8313f" stroke="#fffaf2" stroke-width="16" stroke-linejoin="round" filter="url(#j)"/>`)}
    ${[[256, 170, '#46b07a'], [214, 198, '#ffc94d'], [298, 198, '#ffc94d'], [176, 312, '#4aa3df'], [336, 312, '#4aa3df'], [176, 356, '#ffc94d'], [336, 356, '#46b07a']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="13" fill="${c}" filter="url(#j)"/>`).join('')}`,
  window: `<defs>${lin('b', ['#1c2350', '#2c2a63'])}${lin('y', ['#ffcf6b', '#ff9d5c'])}<radialGradient id="g" cx=".5" cy=".5" r=".5"><stop stop-color="#ffb85c" stop-opacity=".75"/><stop offset="1" stop-color="#ffb85c" stop-opacity="0"/></radialGradient><clipPath id="c"><path d="M130 400V226a126 126 0 0 1 252 0v174Z"/></clipPath></defs>${bg()}${bricks()}<circle cx="256" cy="250" r="262" fill="url(#g)"/><g transform="translate(256 246) scale(.88) translate(-256 -272)">
    <path d="M130 400V226a126 126 0 0 1 252 0v174Z" fill="url(#y)"/><g clip-path="url(#c)"><circle cx="256" cy="196" r="66" fill="#fff3c9"/><circle cx="256" cy="196" r="92" fill="#fff3c9" opacity=".28"/><path d="M256 90v320M120 214h272" stroke="#7a3d3a" stroke-width="9" opacity=".5"/></g>
    <g stroke-linejoin="round" stroke-width="6"><path fill="#3b2a5e" stroke="#3b2a5e" transform="translate(-1 0)" d="M150 404c-8-62 6-96 24-112-6-14-6-38 0-56l20 14h22l20-14c6 18 6 42 0 56 18 16 30 50 22 112Z"/><path fill="#1b1533" stroke="#1b1533" transform="translate(-1 0)" d="M254 404c-8-62 6-96 24-112-6-14-6-38 0-56l20 14h22l20-14c6 18 6 42 0 56 18 16 30 50 22 112Z"/></g>
    <path d="M130 400V226a126 126 0 0 1 252 0v174" fill="none" stroke="#f3e4d6" stroke-width="20"/><rect x="100" y="394" width="312" height="30" rx="10" fill="#f3e4d6"/><path d="M100 416h312v2q0 8-10 8H110q-10 0-10-8Z" fill="#c9a994"/>
    <g fill="none" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"><path stroke="#120d26" d="M299 390c34 10 40 48 12 68l-53 38"/><path stroke="#4b3676" d="M213 390c-34 10-40 48-12 68l55 38"/></g></g>`,
  gold: `<defs>${rad('b', '#12604c', '#052a22', 'cx=".5" cy=".4" r=".78"')}<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff4c2"/><stop offset=".22" stop-color="#e2b14c"/><stop offset=".45" stop-color="#fff0b0"/><stop offset=".62" stop-color="#c58a28"/><stop offset=".82" stop-color="#f7d77e"/><stop offset="1" stop-color="#a86f1c"/></linearGradient>
      <filter id="e" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.4" result="a"/><feSpecularLighting in="a" surfaceScale="6" specularConstant=".95" specularExponent="22" lighting-color="#fffbe6" result="s"><feDistantLight azimuth="235" elevation="42"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="l"/><feDropShadow in="SourceGraphic" dx="0" dy="9" stdDeviation="8" flood-color="#01120e" flood-opacity=".7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="l"/></feMerge></filter></defs>${bg()}
    <g stroke="#e9c56a" stroke-width="2" opacity=".2">${Array.from({ length: 36 }, (_, i) => `<path d="M256 268V-180" transform="rotate(${i * 10} 256 268)"/>`).join('')}</g><g filter="url(#e)" fill="none" stroke="url(#g)" stroke-linejoin="round" stroke-linecap="round"><path d="M112 250 256 122l144 128" stroke-width="24"/><path d="M148 250v126q0 22 22 22h172q22 0 22-22V250" stroke-width="20"/><path d="M344 140v44" stroke-width="22"/></g><path d="${HEART}" fill="url(#g)" stroke="url(#g)" stroke-width="8" stroke-linejoin="round" filter="url(#e)"/>`,
  chalk: `<defs>${rad('b', '#3f5a50', '#263a34', 'cx=".45" cy=".4" r=".8"')}<filter id="h" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="9" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4 3.05" result="n"/><feComposite in="d" in2="n" operator="in"/></filter><filter id="u" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.1 -.5"/></filter><clipPath id="c"><path d="${HEART}"/></clipPath></defs>${bg()}<path d="M0 0h512v512H0z" filter="url(#u)" opacity=".28"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#h)"><g stroke="#fbf7ea" stroke-width="13"><path d="M98 256 256 116l160 142"/><path d="M142 226v176h230V224"/><path d="M326 172v-52h38v84"/></g><path d="M344 98c-26-14 6-34 24-22s34-8 14-26" stroke="#fbf7ea" stroke-width="9" opacity=".8"/>
      <g stroke="#ff9db0"><path d="${HEART}" stroke-width="12"/><g clip-path="url(#c)" stroke-width="10">${Array.from({ length: 12 }, (_, i) => `<path d="M${150 + i * 19} 370l70-150"/>`).join('')}</g></g><g stroke="#ffe08a" stroke-width="10"><circle cx="98" cy="104" r="26"/><path d="M98 54V40M98 168v-14M148 104h14M34 104h14M134 68l10-10M52 150l10-10M134 140l10 10M52 58l10 10"/></g>
      <path d="M56 412q26-14 52 0t52 0 52 0 52 0 52 0 52 0 52 0 52 0" stroke="#9fe0a8" stroke-width="11"/></g>`,
  stitch: `<defs><filter id="s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2.5" stdDeviation="1.4" flood-color="#5a3c1e" flood-opacity=".5"/></filter><pattern id="t" width="18" height="18" patternUnits="userSpaceOnUse"><path fill="#f3ead8" d="M0 0h18v18H0z"/><path fill="#e6d8be" d="M0 0h9v9H0zM9 9h9v9H9z"/><circle cx="0" cy="0" r="2.4" fill="#b9a583"/><circle cx="18" cy="0" r="2.4" fill="#b9a583"/><circle cx="0" cy="18" r="2.4" fill="#b9a583"/><circle cx="18" cy="18" r="2.4" fill="#b9a583"/></pattern></defs>${bg('url(#t)')}
    <g stroke-width="7.4" stroke-linecap="round" filter="url(#s)" transform="translate(58 81)">${squares(STITCH, { r: ['#d8473f', '#b5322d'], w: ['#fffdf6', '#e9dcc4'], h: ['#e95a77', '#c93c5c'], b: ['#5b7fc0', '#42639f'], g: ['#5aa469', '#3f8450'] }, (x, y, [a, b]) => `<path stroke="${b}" d="M${x * 18 + 3} ${y * 18 + 15}l12-12"/><path stroke="${a}" d="M${x * 18 + 3} ${y * 18 + 3}l12 12"/>`)}</g>
    <rect x="26" y="26" width="460" height="460" rx="62" fill="none" stroke="#d8473f" stroke-width="7" stroke-dasharray="20 14" stroke-linecap="round" filter="url(#s)"/>`,
  pixel: `<g shape-rendering="crispEdges">${squares(PIXELS, { a: '#ffd1a6', b: '#ffb59b', c: '#f78fa7', d: '#c86fb1', w: '#fff3df', r: '#5b3a9e', R: '#432a7c', m: '#fff3df', n: '#d9b8c4', h: '#f0405f', H: '#ffc2cc', g: '#4fae7b', G: '#36875f', k: '#7a52bd', K: '#5b3a9e' }, (x, y, c) => `<path fill="${c}" d="M${x * 32} ${y * 32}h32v32h-32z"/>`)}</g>`,
  origami: `<defs>${lin('b', ['#2fb7b0', '#12807f'], 'x2="1" y2="1"')}<filter id="s" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="14" stdDeviation="13" flood-color="#043b3d" flood-opacity=".5"/></filter></defs>${bg()}<path d="M0 0h512L0 512Z" fill="#fff" opacity=".07"/><path d="M512 180v332H180Z" fill="#003a3c" opacity=".12"/>
    <g filter="url(#s)"><path d="M132 246h124v164H132Z" fill="#fff8ee"/><path d="M256 246h124v164H256Z" fill="#eadfce"/><path d="M132 410l124-94v94Z" fill="#fffdf8"/><path d="M380 410l-124-94v94Z" fill="#ddcfba"/><path d="M256 100 84 262h172Z" fill="#ffb347"/><path d="M256 100l172 162H256Z" fill="#ef8a2b"/><path d="M256 100l-60 162h60Z" fill="#ffc874"/><path d="M256 100l60 162h-60Z" fill="#f79a3c"/><path d="M84 262h172l-86 32Z" fill="#c96a17"/><path d="M428 262H256l86 32Z" fill="#a85310"/></g>
    <g transform="translate(256 330) scale(1.02)" filter="url(#s)"><path d="M0 62-62-6-40-40H-14L0-22Z" fill="#ff6b81"/><path d="M0 62 62-6 40-40H14L0-22Z" fill="#e2405c"/><path d="M-62-6-40-40-26-6Z" fill="#ff94a4"/><path d="M62-6 40-40 26-6Z" fill="#f2607a"/><path d="M0 62-26-6 0-22Z" fill="#ff8496"/><path d="M0 62 26-6 0-22Z" fill="#cf3350"/></g>`,
  stained: (() => {
    const n = 16, R = 420, P = ['#3f6fd8', '#5b8bea', '#7a5ad0', '#9a63d6', '#d0609f', '#e8786a', '#f2a24c', '#f6c65a', '#f6c65a', '#f2a24c', '#e8786a', '#d0609f', '#9a63d6', '#7a5ad0', '#5b8bea', '#3f6fd8']
    const pt = (i, r) => { const a = -Math.PI / 2 + ((i + .5) * 2 * Math.PI) / n; return `${(256 + r * Math.cos(a)).toFixed(1)} ${(266 + r * Math.sin(a)).toFixed(1)}` }
    const ink = '#1a1426'
    return `<defs><radialGradient id="l" cx=".5" cy=".45" r=".62"><stop stop-color="#fff" stop-opacity=".34"/><stop offset=".6" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#10082e" stop-opacity=".45"/></radialGradient><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".02 .035" numOctaves="3" seed="6"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.6 -.75"/></filter></defs>
    ${P.map((c, i) => `<path d="M256 266L${pt(i, R)}L${pt(i + 1, R)}Z" fill="${c}"/><path d="M${pt(i, 196)}L${pt(i, R)}L${pt(i + 1, R)}L${pt(i + 1, 196)}Z" fill="#fff" opacity="${i % 2 ? .16 : 0}"/>`).join('')}
    <g fill="none" stroke="${ink}" stroke-width="9" stroke-linejoin="round">${P.map((_, i) => `<path d="M256 266L${pt(i, R)}"/>`).join('')}<path d="M${P.map((_, i) => pt(i, 196)).join('L')}Z"/></g>
    <path d="M256 158 368 256v144H144V256Z" fill="#ffe6a8"/><path d="M256 158v96M144 316h52M368 316h-52M256 356v44" stroke="${ink}" stroke-width="9"/><path d="M256 104 424 252l-30 30L256 160 118 282l-30-30Z" fill="#d23b4a" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/><path d="M256 104v56M172 178l32 28M340 178l-32 28" stroke="${ink}" stroke-width="9"/><path d="M144 262v138h224V262" fill="none" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/>
    <path d="${HEART}" fill="#f0385c" stroke="${ink}" stroke-width="11" stroke-linejoin="round"/><path d="M256 266v90" stroke="${ink}" stroke-width="8"/>${bg('url(#l)')}<path d="M0 0h512v512H0z" filter="url(#n)" opacity=".2"/>`
  })(),
  wax: `<defs>${lin('b', ['#efdcbf', '#dcc098'])}<filter id="s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="7" stdDeviation="8" flood-color="#5a3a18" flood-opacity=".42"/></filter><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .26  0 0 0 0 .1  0 0 0 .7 -.26"/></filter>
      ${rad('r', '#d9293b', '#93101f', 'cx=".38" cy=".3" r=".85"')}<filter id="e" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="6" result="a"/><feSpecularLighting in="a" surfaceScale="6" specularConstant=".55" specularExponent="30" lighting-color="#ffd9d2" result="s"><feDistantLight azimuth="235" elevation="44"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="l"/><feDropShadow in="SourceGraphic" dx="0" dy="10" stdDeviation="9" flood-color="#3c1206" flood-opacity=".55" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="l"/></feMerge></filter>
      <filter id="o" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="a"/><feSpecularLighting in="a" surfaceScale="5" specularConstant=".9" specularExponent="18" lighting-color="#ffd9d2" result="s"><feDistantLight azimuth="235" elevation="40"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="l"/><feDropShadow in="SourceGraphic" dx="0" dy="3" stdDeviation="2" flood-color="#4a0410" flood-opacity=".8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="l"/></feMerge></filter></defs>${bg()}
    <path d="M0 512 232 262h48l232 250Z" fill="#f3e3c9" filter="url(#s)"/><path d="M-20-20h552L280 270q-24 24-48 0Z" fill="#f7ead4" filter="url(#s)"/>${bg('#fff').replace('fill="#fff"', 'filter="url(#n)" opacity=".5"')}
    <path d="M256 116c34-8 58 12 84 24 30 14 56 30 60 66 4 28 14 46 8 76-6 34-20 54-46 74-28 22-54 38-92 36-36 4-70-2-96-28-26-24-56-42-58-82-2-30-14-52 0-82 14-32 34-50 64-62 26-12 46-28 76-22Z" fill="url(#r)" filter="url(#e)"/><circle cx="258" cy="256" r="104" fill="#a81526"/><circle cx="258" cy="256" r="104" fill="none" stroke="#c62334" stroke-width="9" filter="url(#o)"/>
    <g transform="translate(258 256) scale(.52) translate(-256 -262)" filter="url(#o)"><path d="M100 252 256 116l156 136M142 246v154h228V246" fill="none" stroke="#dc3346" stroke-width="28" stroke-linejoin="round" stroke-linecap="round"/><path d="${HEART}" fill="#dc3346" stroke="#dc3346" stroke-width="10"/></g>`,
}
