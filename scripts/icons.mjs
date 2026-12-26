/*
 * The app's icons, rendered to public/icons/<name>-<size>.png: one for each look, drawn here, and those to choose from (icons-more.mjs, icons-pets.mjs).
 * One picture everywhere — a house with a heart in it — made of what the look is made of: glass, paper, print, light, clay, felt.
 *   node scripts/icons.mjs [name …]   (needs Playwright, which is not a dependency of the app; PW=<any file next to its node_modules>)
 *
 * iOS and Android cut the corners themselves, so the square is filled edge to edge and the house stays inside the middle 80 %.
 */
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import { HEART, MORE } from './icons-more.mjs'
import { petIcons } from './icons-pets.mjs'
const { chromium } = createRequire(process.env.PW ?? import.meta.url)('playwright')

// One soft outline: the roof with round eaves and the walls. The sharp one is for print.
const HOUSE = 'M238 119q18-16 36 0l130 117q14 13 8 24-5 9-20 9h-14v101q0 28-28 28H162q-28 0-28-28V269h-14q-15 0-20-9-6-11 8-24Z'
const g = (id, a, b, more = 'x2="0" y2="1"') => `<linearGradient id="${id}" x1="0" y1="0" ${more}><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
const shadow = (id, dy, blur, color, op) => `<filter id="${id}" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${blur}" flood-color="${color}" flood-opacity="${op}"/></filter>`

export const ICONS = {
  // A pane of glass over a violet evening.
  glass: `<defs>${g('b', '#4a3fdc', '#b45cf6', 'x2=".5" y2="1"')}${g('h', '#ffffff', '#e4dcff')}${g('r', '#ff86ac', '#f7386f')}${shadow('s', 14, 18, '#1d0f6b', .42)}
    <radialGradient id="l" cx=".2" cy=".05" r=".8"><stop stop-color="#7fb2ff" stop-opacity=".9"/><stop offset="1" stop-color="#7fb2ff" stop-opacity="0"/></radialGradient>
    <radialGradient id="p" cx=".95" cy="1" r=".7"><stop stop-color="#ff8fc4" stop-opacity=".95"/><stop offset="1" stop-color="#ff8fc4" stop-opacity="0"/></radialGradient><clipPath id="c"><path d="${HOUSE}"/></clipPath></defs>
    <path fill="url(#b)" d="M0 0h512v512H0z"/><path fill="url(#l)" d="M0 0h512v512H0z"/><path fill="url(#p)" d="M0 0h512v512H0z"/>
    <path d="${HOUSE}" fill="url(#h)" fill-opacity=".9" filter="url(#s)"/><g clip-path="url(#c)"><path d="M60 90h392v120q-190 90-392 24Z" fill="#fff" opacity=".7"/></g>
    <path d="${HOUSE}" fill="none" stroke="#fff" stroke-width="5"/><path d="${HEART}" fill="url(#r)"/><path d="M213 266q8-14 24-9" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".75"/>`,
  // Cut out of thick paper and laid on a notebook page.
  paper: `<defs>${shadow('s', 9, 7, '#4a2a10', .38)}${shadow('t', 5, 4, '#4a2a10', .4)}<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .22  0 0 0 0 .1  0 0 0 .5 -.17"/></filter></defs>
    <path fill="#f0e4cb" d="M0 0h512v512H0z"/><g stroke="#c98a5e" stroke-opacity=".42" stroke-width="3">${[72, 136, 200, 264, 328, 392, 456].map((y) => `<path d="M0 ${y}h512"/>`).join('')}</g><path d="M62 0v512" stroke="#c4502a" stroke-opacity=".5" stroke-width="4"/>
    <path d="M144 226h224v172H144z" fill="#fffaf0" filter="url(#s)"/><path d="M322 128h38v96h-38z" fill="#7d3215" filter="url(#t)"/><path d="M256 104 418 252l-26 24L256 154 120 276l-26-24Z" fill="#b34a22" filter="url(#s)"/><path d="M256 154 374 260v6H138v-6Z" fill="#fffaf0"/>
    <path d="${HEART}" fill="#c4502a" filter="url(#t)"/><path d="M0 0h512v512H0z" filter="url(#n)" opacity=".5"/>`,
  // A poster in two inks: hard edges, the heart is cut through the black.
  magazine: `<path fill="#fff" d="M0 0h512v512H0z"/><path d="M256 92 424 256h-46v148H134V256H88Z" fill="#0a0a0a"/><path d="M256 366C190 318 176 278 200 254c20-20 44-11 56 13 12-24 36-33 56-13 24 24 10 64-56 112Z" fill="#e6321a"/><path fill="#e6321a" d="M134 418h244v14H134z"/>`,
  // Drawn by light under the northern sky.
  midnight: `<defs>${g('b', '#0b1030', '#05070f')}<radialGradient id="v" cx=".18" cy=".02" r=".75"><stop stop-color="#7c5cff" stop-opacity=".85"/><stop offset="1" stop-color="#7c5cff" stop-opacity="0"/></radialGradient><radialGradient id="e" cx="1" cy=".12" r=".62"><stop stop-color="#1ee3b4" stop-opacity=".62"/><stop offset="1" stop-color="#1ee3b4" stop-opacity="0"/></radialGradient>
    <filter id="w" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter></defs>
    <path fill="url(#b)" d="M0 0h512v512H0z"/><path fill="url(#v)" d="M0 0h512v512H0z"/><path fill="url(#e)" d="M0 0h512v512H0z"/>
    <g fill="#eef2ff">${[[72, 206, 4], [118, 86, 5], [396, 92, 6], [452, 214, 4], [60, 352, 5], [442, 386, 5], [338, 54, 3], [206, 62, 3], [98, 448, 4], [408, 460, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
    <path d="${HOUSE}" fill="#101734" fill-opacity=".8"/><path d="${HOUSE}" fill="none" stroke="#8fb4ff" stroke-width="26" filter="url(#w)"/><path d="${HOUSE}" fill="none" stroke="#dbe6ff" stroke-width="12"/>
    <path d="${HEART}" fill="#ff6ea8" filter="url(#w)"/><path d="${HEART}" fill="#ff9cc4"/>`,
  // Rolled between two palms.
  clay: `<defs>${g('b', '#d9c8f8', '#b697ee')}<radialGradient id="o" cx=".4" cy=".35" r=".7"><stop stop-color="#d9bcff"/><stop offset="1" stop-color="#a77be8"/></radialGradient>
    <filter id="k" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="13" result="a"/><feOffset in="a" dy="-18" result="u"/><feComposite in="SourceAlpha" in2="u" operator="out" result="low"/><feFlood flood-color="#4b2f86" flood-opacity=".42"/><feComposite in2="low" operator="in" result="dark"/>
      <feOffset in="a" dy="14" result="d"/><feComposite in="SourceAlpha" in2="d" operator="out" result="top"/><feFlood flood-color="#fff" flood-opacity=".85"/><feComposite in2="top" operator="in" result="lit"/>
      <feDropShadow in="SourceGraphic" dx="0" dy="20" stdDeviation="16" flood-color="#3a2070" flood-opacity=".45" result="base"/><feMerge><feMergeNode in="base"/><feMergeNode in="dark"/><feMergeNode in="lit"/></feMerge></filter>
    <filter id="m" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="5" result="a"/><feOffset in="a" dy="-8" result="u"/><feComposite in="SourceAlpha" in2="u" operator="out" result="low"/><feFlood flood-color="#4b2f86" flood-opacity=".42"/><feComposite in2="low" operator="in" result="dark"/>
      <feOffset in="a" dy="6" result="d"/><feComposite in="SourceAlpha" in2="d" operator="out" result="top"/><feFlood flood-color="#fff" flood-opacity=".6"/><feComposite in2="top" operator="in" result="lit"/>
      <feDropShadow in="SourceGraphic" dx="0" dy="5" stdDeviation="5" flood-color="#3a2070" flood-opacity=".45" result="base"/><feMerge><feMergeNode in="base"/><feMergeNode in="dark"/><feMergeNode in="lit"/></feMerge></filter></defs>
    <path fill="url(#b)" d="M0 0h512v512H0z"/><circle cx="428" cy="74" r="96" fill="url(#o)"/><circle cx="52" cy="470" r="112" fill="url(#o)"/>
    <path d="${HOUSE}" fill="#fbf8ff" stroke="#fbf8ff" stroke-width="16" stroke-linejoin="round" filter="url(#k)"/><path d="${HEART}" fill="#ff7d92" stroke="#ff7d92" stroke-width="10" stroke-linejoin="round" filter="url(#m)"/>`,
  // Quiet hills, a low sun, one house.
  nordic: `<path fill="#e6eae1" d="M0 0h512v512H0z"/><circle cx="398" cy="112" r="40" fill="#e9b98e"/><path d="M0 318q120-96 262-26t250-34v254H0Z" fill="#c5d3cb"/><path d="M0 392q150-62 290-8t222-20v148H0Z" fill="#9db5aa"/>
    <path d="${HOUSE}" fill="#2f6655"/><path d="${HEART}" fill="#f4e3cf"/>`,
}

const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage()
const only = process.argv.slice(2)
// 168 is the small copy for the picker: light enough to be kept on the phone for work without a connection.
for (const [look, svg] of Object.entries({ ...ICONS, ...MORE, ...await petIcons(p) })) if (!only.length || only.includes(look)) for (const size of [168, 180, 192, 512]) {
  await p.setViewportSize({ width: size, height: size })
  await p.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}" style="display:block">${svg}</svg>`)
  if (size === 168) writeFileSync(`public/icons/${look}-t.jpg`, await p.screenshot({ type: 'jpeg', quality: 86 }))
  else writeFileSync(`public/icons/${look}-${size}.png`, await p.screenshot())
}
await b.close()
console.log('icons written')
