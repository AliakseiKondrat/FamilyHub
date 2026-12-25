import { C, E, P, R, S, T, cloud, fir, palm, peak, put, spark, spin, star, win } from './art'

/*
 * The mascot's room: whole landscapes, 330 × 214. The mascot sits in the middle at the bottom, so everything tall
 * stands at the sides. The sky itself is the scene's CSS background; a group marked `hi` hangs where the mascot's
 * words appear and makes way for them.
 */
const hi = (...x: string[]) => `<g class="hi">${x.join('')}</g>`
const stars = (n: number, h = 100, c = '#fff') => Array.from({ length: n }, (_, i) => C((i * 73.7 + 11) % 330, (i * 41.3 + 9) % h, 0.8 + (i % 3) * 0.5, c, 0.45 + (i % 4) * 0.15)).join('')
const snow = (n: number) => Array.from({ length: n }, (_, i) => C((i * 61.3 + 17) % 330, (i * 47.9 + 5) % 190, 1.4 + (i % 3) * 0.8, '#fff', 0.85)).join('')
const hills = (y: number, f: string, k = 1) => P(`M0 ${y}Q55 ${y - 34 * k} 118 ${y - 8}T238 ${y - 14 * k}T330 ${y - 10}V214H0Z`, f)
const floor = (y: number, f: string) => P(`M0 ${y}Q165 ${y - 16} 330 ${y}V214H0Z`, f)
const glowDot = (x: number, y: number, r: number, f: string) => C(x, y, r * 2.6, f, 0.16) + C(x, y, r * 1.6, f, 0.3) + C(x, y, r, f)
const lamps = (d: [number, number][], cols: string[]) => d.map(([x, y], i) => glowDot(x, y, 3, cols[i % cols.length])).join('')
const cone = (y: number, x1: number, x2: number, n: number, sag: number): [number, number][] => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [x1 + (x2 - x1) * t, y + sag * 4 * t * (1 - t)] })
const tower = (x: number, w: number, top: number, f: string, lit = '#ffd766', base = 180) => R(x, top, w, base - top, 2, f)
  + Array.from({ length: Math.floor((base - top - 10) / 13) }, (_, j) => Array.from({ length: Math.floor((w - 6) / 9) }, (_, i) => ((i * 7 + j * 5 + x) % 3 ? R(x + 5 + i * 9, top + 7 + j * 13, 4.4, 6, 0.8, lit, 0.9) : '')).join('')).join('')
const lavender = (x: number, y: number, k: number) => T(`translate(${x} ${y}) scale(${k})`, ...[-16, -8, 0, 8, 16].map((a) => T(`rotate(${a})`, S('M0 0V-34', '#5f9a5a', 2), ...[-16, -21, -26, -31, -36, -40].map((v, i) => E(i % 2 ? -2.6 : 2.6, v, 3.6, 3, i % 3 ? '#8a5cf0' : '#a98bff')))))
const coral = (x: number, y: number, k: number, f: string) => T(`translate(${x} ${y}) scale(${k})`, S('M0 0V-40M0-14L-14-28V-40M0-20L13-32V-48M-14-30L-22-36', f, 7))
const kelp = (x: number, y: number, h: number, f: string) => S(`M${x} ${y}q-9 ${-h / 6} 0 ${-h / 3}t0 ${-h / 3}t0 ${-h / 3}`, f, 6)
const burst = (x: number, y: number, r: number, f: string, n = 14) => spin(n, S(`M${x} ${y - r * 0.35}V${y - r}`, f, 2.2) + C(x, y - r - 3, 1.7, f), x, y) + C(x, y, 2, '#fff')
const house = (x: number, y: number, k: number, wall: string, roof: string, snowy = true) => T(`translate(${x} ${y}) scale(${k})`, R(14, -34, 9, 18, 1, '#7a5548'), R(-26, -26, 56, 30, 1, wall),
  S('M-26-19H30M-26-11H30M-26-3H30', 'rgba(0,0,0,.13)', 1.4), P('M-34-24L2-52L38-24Z', roof), snowy ? P('M-36-23L2-54L40-23C34-20 32-26 27-24C22-22 20-28 14-27C8-26 6-32 0-30C-6-28-8-24-14-26C-20-28-24-20-28-23C-31-25-33-21-36-23Z', '#fff') + E(18.5, -35, 6.5, 2.6, '#fff') : '',
  R(-4, -15, 12, 19, 2, '#6b3f22'), win(-20, -17, 11, 11, '#ffdf7a'), win(14, -17, 11, 11, '#ffdf7a'), C(5, -5, 1, '#ffd35c'))
const bg = (...x: string[]) => x.join('')
/** A little tree full of lights, for a room or a square. */
const tree = (x: number, y: number, k: number) => T(`translate(${x} ${y}) scale(${k})`, fir(0, 0, 2.3), S('M-24-32Q0-20 26-36M-34-10Q4 6 36-14M-14-62Q4-52 18-64', '#ffe08a', 2),
  ...[[-14, -28, '#ff5a6e'], [10, -27, '#57a6ff'], [-24, -5, '#ffb52e'], [2, -1, '#ff5a6e'], [25, -7, '#57a6ff'], [-3, -55, '#ffb52e'], [-4, -82, '#ff5a6e'], [12, -58, '#ff7aa8']].map(([a, b, f]) => C(a as number, b as number, 4.4, f as string) + C((a as number) - 1.4, (b as number) - 1.4, 1.3, '#fff', 0.8)), star(0, -102, 9, '#ffd04a'))

export const LANDS: Record<string, string> = {
  morning: bg(C(252, 104, 44, '#fff3c4', 0.5), C(252, 104, 30, '#ffd25e'), hi(cloud(60, 38, 1.1, '#fff'), cloud(170, 26, 0.7, '#fff')), S('M112 62q6-6 11 0q5-6 11 0M140 76q5-5 9 0q4-5 9 0', '#b9815f', 2.2),
    hills(150, '#ffc79c'), hills(172, '#f7a67c', 0.7), floor(196, '#e98f66'), [18, 40, 292, 314].map((x, i) => put(i % 2 ? '🌼' : '🌷', x - 13, 168 + (i % 2) * 8, 26)).join('')),
  mint: bg(hi(cloud(250, 34, 0.9, '#fff')), hills(146, '#9be7bd'), hills(172, '#6fd49c', 0.7), put('🌿', -8, 92, 96), T('translate(330 0) scale(-1 1)', put('🌿', -10, 100, 88)), floor(198, '#4fbf83'), put('🍃', 104, 20, 24), put('🍃', 206, 52, 20)),
  lavender: bg(C(66, 50, 20, '#fff4d6'), hi(cloud(196, 32, 0.8, '#fff')), hills(140, '#b79bf0'), P('M0 160Q80 140 165 152T330 148V214H0Z', '#9d7be6'), S('M20 214Q90 160 160 152M90 214Q130 170 164 152M310 214Q240 160 172 152M240 214Q200 170 168 152', '#8361d6', 3),
    ...[[14, 198, 1.3], [40, 210, 1.45], [72, 200, 1.05], [262, 200, 1.05], [292, 210, 1.45], [318, 198, 1.3]].map(([x, y, k]) => lavender(x, y, k)), put('🦋', 226, 72, 24)),
  caramel: bg(P('M0 0H330V34C322 50 312 50 306 36C300 24 288 26 284 44C280 74 262 74 258 44C254 22 238 24 234 40C230 56 216 56 212 38C206 18 134 18 126 38C120 60 106 58 102 38C96 20 82 22 78 48C74 86 54 84 50 48C46 28 34 26 28 40C22 54 8 52 0 34Z', '#b8641a'),
    P('M0 0H330V16C240 28 90 28 0 16Z', '#d9892f'), S('M58 44V66M268 40V56M14 28V36', '#ffd9a0', 4, 0.7), floor(184, '#a85a17'), floor(194, '#c97a2b'), put('🧇', 8, 138, 68), T('translate(290 188)', E(0, 0, 32, 7, '#7a3d0c', 0, 0.35), P('M-24-44H24V-10Q24 0 14 0H-14Q-24 0-24-10Z', '#ffb52e'), R(-27, -54, 54, 12, 4, '#fff1d0'), R(-17, -34, 34, 20, 4, '#fff6e0'), put('🌼', -9, -33, 18)), S('M240 98l-8 20M84 112l6 14', '#ffe6b8', 3)),
  deepsea: bg(...[40, 110, 190, 260].map((x, i) => P(`M${x} 0H${x + 30}L${x + 4 - i * 10} 214H${x - 50 - i * 10}Z`, '#fff', 0.09)), hills(178, '#1b4fa0'), kelp(24, 200, 96, '#1f9e86'), kelp(44, 204, 70, '#27b89a'), kelp(306, 200, 100, '#1f9e86'), kelp(286, 206, 62, '#27b89a'),
    floor(196, '#e8cf98'), coral(70, 202, 0.95, '#ff7a8a'), coral(262, 204, 0.85, '#ffb052'), put('🐠', 44, 56, 42), T('translate(300 0) scale(-1 1)', put('🐟', 6, 84, 38)), hi(put('🫧', 150, 14, 34)), put('🫧', 236, 26, 28), put('🐚', 296, 184, 24), put('⭐', 8, 186, 20)),
  glow: bg(spin(16, P('M157 118L165-160L173 118Z', '#fff', 0.26), 165, 118), C(165, 118, 66, '#fffbe0', 0.5), ...[[34, 48, 13, '#fff'], [292, 42, 15, '#fff'], [60, 150, 9, '#fff'], [276, 142, 10, '#fff'], [108, 26, 7, '#fff3b0'], [226, 24, 7, '#fff3b0']].map(([x, y, r, f]) => spark(x as number, y as number, r as number, f as string)), put('💗', 18, 82, 30), put('💗', 284, 84, 26), P('M0 206Q165 184 330 206V214H0Z', '#fff', 0.45)),
  campfire: bg(stars(34, 96), hi(put('🌙', 196, 12, 34)), hills(150, '#2a2350'), ...[[14, 172, 1.7], [52, 166, 1.35], [262, 164, 1.3], [312, 174, 1.8]].map(([x, y, k]) => fir(x, y, k, '#2c5a4a', '#214638')), floor(182, '#4a2f3a'), floor(194, '#5d3a3c'), put('⛺', 14, 130, 74),
    C(278, 178, 42, '#ff9a3a', 0.16), C(278, 178, 26, '#ffb84f', 0.22), S('M258 196L298 186M258 186L298 196', '#8a5427', 8), P('M278 142C292 160 298 172 290 184C284 192 272 192 266 184C258 172 270 164 278 142Z', '#ff7a2e'), P('M278 160C286 170 288 178 284 184C281 188 275 188 272 184C268 178 274 172 278 160Z', '#ffe07a')),
  beach: bg(hi(put('☀️', 224, 8, 50)), hi(cloud(60, 34, 0.9, '#fff')), P('M0 112H330V176H0Z', '#2ea3dd'), S('M20 126q8-5 16 0t16 0M250 124q8-5 16 0t16 0M120 134q8-5 16 0t16 0', '#c9f0ff', 2.4), put('⛵', 226, 82, 36), P('M0 164Q50 150 120 160T240 156T330 162V214H0Z', '#c9f0ff'), P('M0 170Q50 156 120 166T240 162T330 168V214H0Z', '#ffdf9a'), palm(36, 196, 2.5),
    S('M284 124L292 196', '#b98a52', 4), P('M248 146C250 114 296 106 322 138C312 134 304 138 300 144C292 136 280 138 274 146C266 142 256 142 248 146Z', '#ff5a6e'), P('M284 118C276 124 273 136 274 146C280 138 292 136 300 144C299 134 292 122 284 118Z', '#fff'), put('🐚', 62, 188, 22), put('⭐', 250, 190, 18)),
  mountains: bg(hi(put('☀️', 206, 10, 38)), cloud(48, 34, 1, '#fff'), cloud(292, 52, 0.8, '#fff'), peak(70, 166, 84, 116, '#8aa5d2', '#6d89ba'), peak(268, 166, 90, 128, '#9db6da', '#7b97c6'), peak(168, 166, 66, 78, '#b3c7e4', '#94add2'), P('M0 160H330V184H0Z', '#6fc0ea'), S('M30 172h40M130 176h50M240 170h46', '#d6f3ff', 2.400),
    P('M0 182Q90 166 165 180T330 176V214H0Z', '#5aa866'), floor(200, '#478f55'), fir(22, 200, 1.5), fir(50, 206, 1.1), fir(286, 204, 1.2), fir(314, 200, 1.6)),
  cafe: bg(R(0, 0, 330, 214, 0, '#a86f48'), S('M0 122H330', '#8a5734', 4), P('M0 124H330V214H0Z', '#7d4a2a'), S('M40 124V214M96 124V214M234 124V214M290 124V214', '#6b3d20', 3), R(14, 22, 88, 80, 6, '#5a3218'), R(19, 27, 78, 70, 3, '#bfe4f7'), tower(26, 16, 58, '#8fb4d6', '#fff2b8', 97), tower(48, 20, 46, '#7ba3ca', '#fff2b8', 97), tower(74, 18, 62, '#8fb4d6', '#fff2b8', 97), S('M58 27V97M19 62H97', '#5a3218', 3.600),
    R(222, 58, 96, 5, 2, '#5a3218'), R(222, 100, 96, 5, 2, '#5a3218'), put('☕', 226, 28, 30), put('🫖', 256, 26, 32), put('🪴', 288, 22, 36), put('🍰', 230, 72, 28), put('🥐', 262, 72, 28), put('🧇', 292, 74, 25), hi(S('M150 0V22M200 0V14', '#3a2214', 2.400), P('M134 38Q134 22 150 22Q166 22 166 38Z', '#e8a23a'), P('M184 30Q184 14 200 14Q216 14 216 30Z', '#e8a23a'), C(150, 40, 6, '#fff2b8'), C(200, 32, 6, '#fff2b8')),
    E(44, 168, 46, 9, '#d6a070'), R(40, 168, 8, 46, 2, '#5a3218'), put('☕', 18, 128, 38), put('🥐', 50, 138, 30), E(292, 176, 40, 8, '#d6a070'), R(288, 176, 8, 38, 2, '#5a3218'), put('🌹', 276, 134, 40)),
  garden: bg(hi(put('☀️', 214, 8, 42)), cloud(52, 34, 0.9, '#fff'), hills(144, '#8fdc9c'), ...Array.from({ length: 14 }, (_, i) => P(`M${i * 25 - 6} 176V124L${i * 25 + 2} 114L${i * 25 + 10} 124V176Z`, '#fffaf0')), S('M0 136H330M0 160H330', '#eadfc9', 6), put('🌳', -18, 74, 104), floor(180, '#5fbf74'), floor(196, '#4aab62'),
    ...[['🌷', 50, 160, 40], ['🌼', 78, 178, 30], ['🌻', 268, 138, 58], ['🌹', 238, 160, 42], ['🌷', 300, 168, 38], ['🌼', 8, 180, 30]].map(([g, x, y, z]) => put(g as string, x as number, y as number, z as number)), put('🦋', 236, 66, 32), put('🦋', 92, 72, 22)),
  cabin: bg(stars(20, 80), C(270, 38, 17, '#f4f8ff'), C(264, 34, 14, '#fff'), hills(144, '#5f86c9'), fir(18, 176, 2, '#2f7a63', '#24624f', true), fir(120, 162, 1.1, '#2f7a63', '#24624f', true), fir(312, 180, 2.2, '#2f7a63', '#24624f', true), fir(270, 168, 1.3, '#2f7a63', '#24624f', true), P('M0 178Q80 156 165 172T330 166V214H0Z', '#dcebfb'),
    house(66, 184, 1.350, '#a9693a', '#7a3f2a'), S('M91 128C86 118 98 112 92 100', '#e9f1fb', 6, 0.700), floor(198, '#fff'), snow(34)),
  city: bg(stars(26, 80), hi(put('🌙', 206, 10, 36)), ...[[0, 34, 92], [30, 30, 66], [58, 26, 104], [82, 32, 82], [226, 30, 88], [252, 34, 58], [284, 24, 98], [304, 30, 74]].map(([x, w, t], i) => tower(x, w, t, i % 2 ? '#2b2f6e' : '#363b85')), tower(114, 30, 122, '#23265c'), tower(146, 36, 134, '#2b2f6e'), tower(184, 40, 116, '#23265c'), S('M44 66V46M268 58V36', '#363b85', 2.600), C(44, 45, 2.400, '#ff5a6e'), C(268, 35, 2.400, '#ff5a6e'),
    P('M0 178H330V214H0Z', '#191b45'), S('M0 184Q80 200 165 184T330 184', '#ffd766', 1.400), lamps(cone(184, 0, 165, 7, 8).concat(cone(184, 165, 330, 7, 8)), ['#ffd766'])),
  space: bg(stars(60, 170), hi(put('🪐', 200, 4, 62)), put('🌍', 14, 26, 58), C(96, 24, 6, '#c9b6ff'), S('M250 96l28-16', '#fff', 2, 0.700), C(250, 96, 2.400, '#fff'), P('M0 190Q165 146 330 190V214H0Z', '#8d86a8'), P('M0 200Q165 160 330 200V214H0Z', '#a59ec0'), ...[[48, 196, 16, 4.500], [96, 184, 9, 2.600], [262, 192, 18, 5], [222, 180, 8, 2.400], [306, 204, 11, 3.400]].map(([x, y, a, b]) => E(x, y, a, b, '#7a7396')), put('🚀', 268, 116, 58)),
  globe: bg(stars(24, 90), hi(put('✈️', 196, 14, 38)), S('M20 70Q110 10 192 36', '#fff', 2, 0.500), put('🎈', 28, 30, 46), P('M-20 214Q165 110 350 214Z', '#2f8fe0'), P('M40 184Q80 160 124 158Q150 170 126 180Q100 196 60 200ZM200 158Q256 164 292 192Q262 206 236 192Q206 180 200 158Z', '#52c26b'), put('🗼', 34, 122, 58), put('🕌', 84, 128, 42), put('🗽', 206, 122, 44), put('🏯', 246, 132, 52), put('🌴', 292, 160, 36), put('🗿', 4, 166, 36)),

  /* ---------- New Year ---------- */
  newyear: bg(R(0, 0, 330, 214, 0, '#8e2f3f'), ...Array.from({ length: 12 }, (_, i) => R(i * 28, 0, 13, 160, 0, '#9c3a4a')), R(112, 24, 78, 74, 5, '#fff4e4'), R(118, 30, 66, 62, 3, '#1f3f7d'), ...[[128, 42], [146, 56], [168, 40], [176, 66], [134, 74], [156, 80], [160, 48]].map(([x, y]) => C(x, y, 2, '#fff')), P('M118 84Q136 74 152 82T184 80V92H118Z', '#e9f4ff'), S('M151 30V92M118 60H184', '#fff4e4', 4), P('M106 98H196V105H106Z', '#fff4e4'),
    R(4, 96, 84, 70, 3, '#c9705a'), S('M4 110H88M4 124H88M4 138H88M4 152H88M24 96V110M60 96V110M42 110V124M14 124V138M76 124V138', '#a8523f', 2), R(-4, 86, 100, 12, 3, '#fff4e4'), P('M20 166V134Q20 116 46 116Q72 116 72 134V166Z', '#3a1a1e'), P('M46 126C58 140 62 150 56 160C52 166 40 166 36 160C30 150 40 144 46 126Z', '#ff7a2e'), P('M46 142C52 150 53 156 50 160C48 163 44 163 42 160C39 156 43 151 46 142Z', '#ffe07a'),
    ...[[10, '#2f9a5a'], [76, '#4a8cf0']].map(([x, f]) => P(`M${x} 100h11v16q8 1 8 7t-8 5h-8q-4 0-4-5Z`, f as string) + R((x as number) - 1.500, 97, 14, 6, 2, '#fff')), S('M34 84V74M46 84V70M58 84V74', '#fff4e4', 4), glowDot(34, 71, 2.200, '#ffc84f'), glowDot(46, 67, 2.200, '#ffc84f'), glowDot(58, 71, 2.200, '#ffc84f'),
    P('M0 164H330V214H0Z', '#7a4a2e'), S('M0 178H330M0 196H330M60 164V178M220 164V178M130 178V196M280 178V196', '#653a22', 2), E(165, 200, 104, 14, '#e8dcc6'), E(165, 200, 88, 10, '#d8505f'), tree(276, 186, 1.300), put('gift', 222, 158, 40), put('gift', 296, 168, 34), hi(S('M0 6Q55 34 110 10T220 10T330 8', '#3f6b45', 3), lamps([[20, 14], [48, 20], [78, 17], [110, 11], [140, 18], [170, 21], [200, 14], [232, 14], [262, 20], [294, 15], [318, 10]], ['#ffd35c', '#ff7a8a', '#7ce0ff', '#8ee3a0']))),
  fireworks: bg(stars(30, 90), burst(56, 50, 32, '#ff7aa8'), burst(282, 44, 36, '#ffd35c', 16), hi(burst(166, 30, 22, '#7ce0ff', 12)), burst(222, 88, 16, '#a78bff', 10), burst(110, 92, 15, '#8ee3a0', 10), ...[[0, 30, 118], [28, 26, 100], [250, 28, 106], [276, 24, 124], [298, 34, 96]].map(([x, w, t], i) => tower(x, w, t, i % 2 ? '#2c3a7c' : '#253170') + R(x - 1, t - 3, w + 2, 6, 3, '#e9f4ff')),
    R(62, 96, 30, 84, 2, '#4a3c78'), P('M58 98L77 66L96 98Z', '#6a58a8'), C(77, 114, 11, '#fff6d6'), S('M77 114V106M77 114H83', '#4a3c78', 2.400), S('M77 66V56', '#ffd35c', 2.400), P('M0 178Q80 164 165 174T330 170V214H0Z', '#cfe0f7'), floor(196, '#fff'), tree(238, 190, 0.820), put('snowman', 6, 150, 56), put('gift', 262, 176, 26), snow(26)),
  lapland: bg(stars(36, 100), P('M0 66C50 18 90 74 140 40C190 6 230 62 330 20V54C240 94 200 40 146 76C96 108 50 56 0 104Z', '#3ee6a5', 0.500), P('M0 86C60 44 100 92 150 60C200 30 250 80 330 44V66C250 100 200 56 152 88C100 118 60 74 0 118Z', '#8f7bff', 0.400), hills(150, '#4d72b8'), fir(16, 178, 1.900, '#2f7a63', '#24624f', true), fir(116, 164, 1, '#2f7a63', '#24624f', true), fir(232, 164, 1.100, '#2f7a63', '#24624f', true), P('M0 180Q80 160 165 174T330 168V214H0Z', '#dcebfb'),
    house(58, 188, 1.250, '#b5452f', '#5a3a2a'), put('🦌', 230, 128, 56), put('🛷', 284, 158, 46), S('M276 160L290 172', '#8a5427', 2), floor(200, '#fff'), snow(30)),
}

/* ---------- the countries: the same few lands in each one's colours, its landmarks standing on the ground ---------- */
const HANGS = new Set(['☀️', '🌙', '🌈', '🎈', '⭐', '🦅', '🦇', '🌌', '🎆', '🌅', '🎵', '🎶', '✨', '🏮', '🦋', '🎉', '🪅', '🧿', '🌃'])
const SEA = ['⛵', '🏝️', '🌊', '🐠', '🏖️', '🐟', '🐚', '🧜‍♀️', '🐢'], DRY = ['🏜️', '🐪', '🌵', '🏺'], HIGH = ['🏔️', '⛰️', '🌋', '🗻', '⛷️'], TOWN = ['🏙️', '🗽', '🌃']
const SKIES: Record<string, () => string> = {
  '🌌': () => P('M0 60C50 14 90 68 140 34C190 2 230 56 330 16V48C240 86 200 34 146 70C96 100 50 50 0 96Z', '#3ee6a5', 0.45),
  '🌅': () => C(222, 116, 46, '#fff3c4', 0.45) + C(222, 116, 30, '#ffd25e'),
  '🎆': () => burst(222, 44, 28, '#ffd35c') + burst(60, 40, 22, '#ff7aa8', 12),
  '🌃': () => hi(put('🌙', 206, 12, 34)),
}
export type Land = 'sea' | 'dry' | 'high' | 'town' | 'green'
export const landOf = (deco: string[]): Land => (deco.some((d) => DRY.includes(d)) ? 'dry' : deco.some((d) => TOWN.includes(d)) ? 'town' : deco.some((d) => HIGH.includes(d)) ? 'high' : deco.some((d) => SEA.includes(d)) ? 'sea' : 'green')
/** Big things stand further back, small ones (food, instruments) lie in front. */
const BIG = new Set(['🏰', '🕌', '🛕', '⛪', '🏯', '🏛️', '🏡', '🏙️', '🗼', '🗽', '🗻', '🏔️', '⛰️', '🌋', '🏜️', '🏝️', '🏖️', '⛺', '🌴', '🌲', '🌳', '🎄', '🐘', '🦒', '🗿'])
export function countryLand(deco: string[], a1: string, a2: string, cold: boolean, mix: (a: string, b: string, k: number) => string): string {
  const land = landOf(deco)
  const g = cold ? ['#c3d8f2', '#e4effb', '#ffffff'] : land === 'dry' ? ['#f0c98a', '#eab567', '#dc9f4c'] : land === 'sea' ? ['#4db6e6', '#8fdcf2', '#ffe2a6'] : land === 'town' ? ['#8d95b8', '#747da6', '#5d668f'] : land === 'high' ? ['#8fb98a', '#6da572', '#54905c'] : ['#a5d98c', '#7cc474', '#5fae62']
  const back = land === 'high' ? peak(80, 160, 90, 78, mix(a1, '#8ba6cf', 0.8), mix(a1, '#6f8cba', 0.8)) + peak(250, 160, 96, 92, mix(a2, '#a3bada', 0.85), mix(a2, '#84a0c8', 0.85))
    : land === 'town' ? [[0, 30, 96], [28, 26, 112], [96, 24, 122], [212, 24, 118], [274, 28, 100], [300, 30, 86]].map(([x, w, t], i) => tower(x, w, t, mix(i % 2 ? a1 : a2, '#8d9ac8', 0.7), '#fff6c9')).join('')
      : land === 'sea' ? P('M0 122H330V180H0Z', g[0]) + S('M20 134q8-5 16 0t16 0M250 132q8-5 16 0t16 0M130 142q8-5 16 0t16 0', '#e4f8ff', 2.4) : hills(146, mix(g[0], a1, 0.2))
  const at = (d: string, x: number, small: number) => { const z = BIG.has(d) ? 92 : small; return put(d, x - z / 2, 196 - z * 0.96, z) }
  // Little framed pictures would look like stickers here: the sky and the ground show them instead.
  const [d1, d2 = d1, d3] = deco.filter((d) => !SKIES[d]).map((d) => (d === '🏜️' ? '🌵' : d))
  const sky = deco.map((d) => SKIES[d]?.() ?? '').join('')
  const third = !d3 ? '' : HANGS.has(d3) ? hi(put(d3, 206, 12, 40)) : BIG.has(d3) ? (land === 'high' && HIGH.includes(d3) ? '' : put(d3, 84, 122, 52)) : put(d3, 88, 176, 34)
  const front = (d: string, x: number) => (HANGS.has(d) ? put(d, x - 26, 40, 52) : at(d, x, 66))
  return hi(cloud(108, 30, 0.7, '#fff')) + sky + back + (BIG.has(d3) ? third : '') + (land === 'sea' ? P('M0 172Q90 158 165 168T330 166V214H0Z', g[1]) : P('M0 172Q80 154 165 166T330 162V214H0Z', g[1])) + front(d1, 48) + front(d2, 284) + floor(202, g[2]) + (BIG.has(d3) ? '' : third) + (cold ? snow(22) : '')
}
