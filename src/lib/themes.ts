import type { Look } from './catalog'

/*
 * What makes each theme a place and not just a tint: a family of header colours (sections differ but belong
 * together), a quiet wallpaper drawn in CSS, and on the «Glass» look its own cards and title font.
 * Kept apart from the catalogue, which decides names, prices and who gets what.
 */
const at = (op: number) => op.toFixed(2)
/** Wallpaper = a drawing over the theme's own background colour, softer in the light. */
const pair = (draw: (a: number) => string, light: string, dark: string, l = 1, d = 1): [string, string] => [`${draw(l)}, ${light}`, `${draw(d)}, ${dark}`]

export const CHARACTER: Record<string, Partial<Look>> = {
  paper: {
    headers: ['#8a4b2a', '#d99a63'], family: [['#8a4b2a', '#d99a63'], ['#5f6b3a', '#b5ad5c'], ['#7a3b3b', '#c98a72'], ['#3f5a5e', '#8fae9f']],
    wall: pair((a) => `radial-gradient(90% 40% at 100% 0%, rgba(196, 140, 84, ${at(0.2 * a)}), transparent 70%), repeating-linear-gradient(180deg, transparent 0 31px, rgba(150, 100, 60, ${at(0.07 * a)}) 31px 32px)`, '#f4efe6', '#1a1714', 1, 1.3),
    font: 'serif', radius: 14,
  },
  mint: {
    headers: ['#047857', '#5eead4'], family: [['#047857', '#5eead4'], ['#3f7d3a', '#a3d977'], ['#0e7490', '#67e8d0'], ['#5b7f1f', '#cbe47a']],
    wall: pair((a) => `radial-gradient(46px 90px at 92% 9%, rgba(16, 150, 110, ${at(0.13 * a)}) 98%, transparent), radial-gradient(38px 74px at 80% 5%, rgba(90, 190, 140, ${at(0.12 * a)}) 98%, transparent), radial-gradient(120% 45% at 0% 0%, rgba(94, 234, 212, ${at(0.2 * a)}), transparent 70%)`, '#e9f5ef', '#07130f'),
    font: 'rounded',
  },
  dusk: {
    headers: ['#3730a3', '#c026d3'], family: [['#3730a3', '#c026d3'], ['#4c1d95', '#fb7185'], ['#1e3a8a', '#8b5cf6'], ['#6b21a8', '#fb923c']],
    wall: ['linear-gradient(180deg, #dcd6f7 0%, #f6dfe6 26%, #eeeef9 52%)', 'linear-gradient(180deg, #231a4d 0%, #3a1a42 24%, #0b0b1a 54%)'],
  },
  latte: {
    headers: ['#6f4e37', '#c8a27a'], family: [['#6f4e37', '#c8a27a'], ['#7c3f24', '#e0a070'], ['#4e4a3b', '#b3a688'], ['#844a4a', '#d8a79a']],
    wall: pair((a) => `radial-gradient(150px 150px at 96% 5%, transparent 58%, rgba(139, 94, 60, ${at(0.13 * a)}) 60% 66%, transparent 68%), radial-gradient(110% 40% at 10% 0%, rgba(214, 170, 120, ${at(0.28 * a)}), transparent 70%)`, '#f3ebe2', '#15100c', 1, 1.2),
    font: 'classic', radius: 26,
  },
  sea: {
    headers: ['#0369a1', '#2dd4bf'], family: [['#0369a1', '#2dd4bf'], ['#1d4ed8', '#38bdf8'], ['#0f766e', '#a7e8bd'], ['#0c4a6e', '#7dd3fc']],
    wall: pair((a) => `radial-gradient(70% 110px at 22% 150px, rgba(14, 140, 190, ${at(0.12 * a)}) 98%, transparent), radial-gradient(80% 140px at 88% 130px, rgba(45, 212, 191, ${at(0.13 * a)}) 98%, transparent), linear-gradient(180deg, rgba(125, 211, 252, ${at(0.26 * a)}), transparent 42%)`, '#e8f4f8', '#04121a'),
  },
  berry: {
    headers: ['#9d174d', '#a855f7'], family: [['#9d174d', '#a855f7'], ['#be123c', '#f472b6'], ['#6d28d9', '#e879f9'], ['#831843', '#fb7185']],
    wall: pair((a) => `radial-gradient(30px 30px at 88% 7%, rgba(157, 23, 77, ${at(0.2 * a)}) 97%, transparent), radial-gradient(22px 22px at 78% 11%, rgba(126, 34, 206, ${at(0.18 * a)}) 97%, transparent), radial-gradient(17px 17px at 93% 13%, rgba(190, 24, 93, ${at(0.16 * a)}) 97%, transparent), radial-gradient(100% 42% at 0% 0%, rgba(244, 114, 182, ${at(0.22 * a)}), transparent 70%)`, '#f8ecf1', '#16070d', 1, 1.4),
    font: 'rounded', radius: 28,
  },
  forest: {
    headers: ['#14532d', '#65a30d'], family: [['#14532d', '#65a30d'], ['#3f6212', '#ca8a04'], ['#115e59', '#4d9f73'], ['#5b4a1f', '#a3a042']],
    wall: pair((a) => `conic-gradient(from 160deg at 12% -10px, rgba(20, 83, 45, ${at(0.17 * a)}) 0 40deg, transparent 40deg) 0 0 / 100% 210px no-repeat, conic-gradient(from 158deg at 84% -30px, rgba(47, 107, 58, ${at(0.14 * a)}) 0 44deg, transparent 44deg) 0 0 / 100% 270px no-repeat`, '#eaf0e8', '#08110a', 1, 1.8),
  },
  sunrise: {
    headers: ['#f97316', '#ec4899'], family: [['#f97316', '#ec4899'], ['#dc2626', '#fbbf24'], ['#c026d3', '#fb923c'], ['#e11d48', '#fcd34d']],
    wall: ['radial-gradient(130px 130px at 82% 120px, #ffd38a 0, #ffbf8f 97%, transparent), linear-gradient(180deg, #ffd9c2 0%, #fde3e6 24%, #fdf0ea 48%)', 'radial-gradient(130px 130px at 82% 120px, #b4502a 0, #8f3a33 97%, transparent), linear-gradient(180deg, #4a1c1a 0%, #2c1209 26%, #170c08 50%)'],
  },
  noir: {
    headers: ['#0a0a0a', '#52525b'], family: [['#0a0a0a', '#8a7440'], ['#27272a', '#a1a1aa'], ['#1c1917', '#a16207'], ['#18181b', '#71717a']],
    wall: pair((a) => `repeating-linear-gradient(115deg, rgba(120, 100, 50, ${at(0.055 * a)}) 0 12px, transparent 12px 30px)`, '#f1efe9', '#000000', 1, 1.8),
    font: 'condensed', cards: 'outline', radius: 6,
  },
  aurora: { family: [['#0f766e', '#7c3aed'], ['#155e75', '#34d399'], ['#5b21b6', '#22d3ee'], ['#065f46', '#c084fc']], cards: 'glass' },
  cosmos: { family: [['#1e1b4b', '#7c3aed'], ['#312e81', '#db2777'], ['#0f172a', '#38bdf8'], ['#4a044e', '#f59e0b']], cards: 'glass', font: 'bold' },
  gold: { family: [['#8a6d1d', '#e6c35c'], ['#6b4e16', '#d9a441'], ['#5c5326', '#cfc07a'], ['#7a4a1c', '#e8b06a']], font: 'classic', cards: 'outline', radius: 16 },
  snow: {
    family: [['#1e3a8a', '#60a5fa'], ['#155e75', '#a5e3f5'], ['#3730a3', '#a5b4fc'], ['#334155', '#93c5fd']],
    wall: pair((a) => `radial-gradient(75% 90px at 18% 172px, rgba(255, 255, 255, ${at(0.75 * a)}) 98%, transparent), radial-gradient(85% 120px at 86% 180px, rgba(255, 255, 255, ${at(0.55 * a)}) 98%, transparent), linear-gradient(180deg, rgba(96, 165, 250, 0.3), transparent 210px)`, '#eef4fa', '#060b14', 1, 0.09),
  },
  sakura: {
    family: [['#be185d', '#f9a8d4'], ['#9d174d', '#fda4af'], ['#7e3f8f', '#f0abfc'], ['#9f1239', '#fbcfe8']],
    wall: pair((a) => `radial-gradient(90px 34px at 100% 74px, rgba(120, 60, 60, ${at(0.12 * a)}) 97%, transparent), radial-gradient(34px 34px at 84% 60px, rgba(244, 143, 177, ${at(0.36 * a)}) 97%, transparent), radial-gradient(26px 26px at 92% 98px, rgba(249, 168, 212, ${at(0.42 * a)}) 97%, transparent), radial-gradient(20px 20px at 74% 82px, rgba(251, 182, 206, ${at(0.4 * a)}) 97%, transparent), radial-gradient(110% 40% at 0% 0%, rgba(251, 207, 232, ${at(0.5 * a)}), transparent 70%)`, '#fbf0f3', '#160a0f', 1, 0.45),
    font: 'script',
  },
  leaves: {
    family: [['#9a3412', '#eab308'], ['#7c2d12', '#f97316'], ['#713f12', '#facc15'], ['#881337', '#fb923c']],
    wall: pair((a) => `radial-gradient(120% 44% at 100% 0%, rgba(234, 179, 8, ${at(0.28 * a)}), transparent 70%), radial-gradient(100% 40% at 0% 0%, rgba(194, 65, 12, ${at(0.2 * a)}), transparent 70%)`, '#f8efe2', '#140c05'),
    font: 'serif',
  },
  fireflies: {
    family: [['#1a2e05', '#ca8a04'], ['#14532d', '#a3e635'], ['#3f3f16', '#facc15'], ['#134e4a', '#84cc16']],
    wall: pair((a) => `radial-gradient(70% 34% at 50% 0%, rgba(250, 204, 21, ${at(0.17 * a)}), transparent 72%), linear-gradient(180deg, rgba(26, 46, 5, ${at(0.13 * a)}), transparent 40%)`, '#eef3e6', '#050a06', 1, 1.3),
  },
  valentine: {
    family: [['#be123c', '#f472b6'], ['#9f1239', '#fb7185'], ['#a21caf', '#f9a8d4'], ['#b91c1c', '#fda4af']],
    wall: pair((a) => `radial-gradient(circle at 25% 25%, rgba(225, 29, 72, ${at(0.09 * a)}) 0 4px, transparent 5px) 0 0 / 34px 34px, radial-gradient(circle at 75% 75%, rgba(225, 29, 72, ${at(0.06 * a)}) 0 3px, transparent 4px) 0 0 / 34px 34px`, '#fdeef2', '#17070b', 1, 1.5),
    font: 'hand', radius: 28,
  },
  newyear: { family: [['#a11d33', '#e0566a'], ['#1f6b3d', '#5cb37c'], ['#8a5a12', '#e3b341'], ['#7a1830', '#1f7a45']] },
  midnight: { family: [['#1a2a6c', '#b8860b'], ['#3a1f6c', '#e0719a'], ['#0f3d5c', '#5bb8f7'], ['#5a1f3d', '#ffb052']] },
  lapland: { family: [['#0f4c5c', '#34d399'], ['#7a1f2f', '#e0716a'], ['#1e3a8a', '#7dd3fc'], ['#3b2f7a', '#a78bfa']] },
  starfall: { family: [['#0f172a', '#6366f1'], ['#1e1b4b', '#f59e0b'], ['#172554', '#22d3ee'], ['#3b0764', '#a78bfa']] },
}
