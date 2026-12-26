import type { Lang } from '../types'
import { CHARACTER } from './themes'
import { LANDS, countryLand } from './scenes'
import { CULTURES, cultureCharacter, cultureWall, culturePalette, mix, patternWall } from './cultures'

/*
 * The collection: everything that makes the app look like "ours" — themes, atmospheres, the couple's mascot,
 * its scene, postcards for love notes and savings goal designs. Our own set and names (the idea of selling looks
 * comes from Ottership; nothing else does).
 *
 * Who gets what is decided by the household's access tier (see unlocks.ts):
 *   dev    — the developers' couple: everything is open, they tune the rules below in the developer panel;
 *   close  — close couples: an item opens by itself once the couple reaches its usage threshold, or invites `refs` couples;
 *   public — everyone else: the item is bought once for both (Telegram Stars) or gifted by the partner.
 * Items without a rule are free for everyone.
 */

export type Tier = 'dev' | 'close' | 'public'
export type Kind = 'theme' | 'atmo' | 'mascot' | 'scene' | 'card' | 'piggy' | 'flame' | 'frame' | 'hat'
export const KINDS: Kind[] = ['theme', 'atmo', 'mascot', 'scene', 'card', 'piggy', 'flame', 'frame', 'hat']
/**
 * What a close couple's threshold counts: couple level, best flame (days), joint actions, days with the flame, daily quests
 * done, passport stamps from the «Around the world» marathon. 'event' items are only earned through the marathon
 * (or bought by everyone else), never by a threshold.
 */
export type Metric = 'level' | 'flame' | 'acts' | 'days' | 'quests' | 'stamps' | 'event'
  // Things done in each part of the app (the same counts as the progression chains), so rewards open for what fits them.
  | 'cook' | 'watch' | 'notes' | 'dates' | 'trips' | 'gifts' | 'checkins' | 'blind' | 'tasks' | 'shop' | 'taps' | 'moods' | 'photos' | 'music' | 'goals' | 'events'
export const METRICS: Metric[] = ['level', 'flame', 'acts', 'days', 'quests', 'stamps', 'cook', 'watch', 'notes', 'dates', 'trips', 'gifts', 'checkins', 'blind', 'tasks', 'shop', 'taps', 'moods', 'photos', 'music', 'goals', 'events', 'event']
export interface Rule { m: Metric; n: number; refs?: number; price: number }

export interface Item { id: string; kind: Kind; key: string; emoji: string; name: Record<Lang, string>; rule?: Rule }

const N = (ru: string, en: string, pl: string, es: string, it: string): Record<Lang, string> => ({ ru, en, pl, es, it })
const R = (m: Metric, n: number, price: number, refs?: number): Rule => ({ m, n, price, ...(refs ? { refs } : {}) })
/** Earned only in the marathon (or bought by everyone else). */
const EV: Rule = { m: 'event', n: 0, price: 150 }
/** Rewards from our Telegram community: for joining it, and for boosting it (Telegram Premium). */
export const TG_PERKS: Record<string, 'member' | 'boost1' | 'boost2'> = { 'flame:club': 'member', 'frame:booster': 'boost1', 'hat:rocket': 'boost2' }

/* ---------- looks: themes and atmospheres ---------- */
/** [background, card, pressed card, tint for buttons and links] */
type Pal = [string, string, string, string]
export interface Look {
  light: Pal; dark: Pal
  /** One gradient for every section header (the classic theme keeps each section's own colours). */
  headers?: [string, string]
  /** Relatives of `headers`: sections take turns, so they differ without leaving the theme. */
  family?: [string, string][]
  /** A wallpaper behind the screens: [light, dark] CSS backgrounds. */
  wall?: [string, string]
  /** Atmospheres: what drifts through the air, the mascot's scene and the couple card's decoration. */
  ambient?: { glyphs: string[]; motion: 'fall' | 'rise' | 'float' | 'streak'; color?: string; glow?: string; count?: number }
  scene?: string
  decor?: string
  /** Legendary themes: a sky that moves by itself, drawn in moods.css (.sky-…). */
  sky?: Sky
  /** Character beyond colour: the font of titles, how cards look, how round things are. */
  font?: LookFont
  cards?: LookCards
  radius?: number
}
export type Sky = 'aurora' | 'stars' | 'gold' | 'meteors'
export type LookFont = 'serif' | 'classic' | 'hand' | 'script' | 'rounded' | 'condensed' | 'festive' | 'bold'
export type LookCards = 'paper' | 'outline' | 'neo' | 'glass' | 'pill' | 'sharp'

const STARS_DARK = 'radial-gradient(1.5px 1.5px at 12% 18%, #fff, transparent), radial-gradient(1px 1px at 32% 42%, #fff, transparent), '
  + 'radial-gradient(1.5px 1.5px at 58% 12%, #e0e7ff, transparent), radial-gradient(1px 1px at 76% 34%, #fff, transparent), '
  + 'radial-gradient(1.5px 1.5px at 88% 8%, #fff, transparent), radial-gradient(1px 1px at 22% 66%, #c7d2fe, transparent), '
  + 'radial-gradient(1px 1px at 68% 72%, #fff, transparent), radial-gradient(1.5px 1.5px at 92% 58%, #fff, transparent)'

export const LOOKS: Record<string, Look> = {
  classic: { light: ['', '', '', ''], dark: ['', '', '', ''] },
  paper: { light: ['#f4efe6', '#fffdf8', '#ece5d8', '#b4532a'], dark: ['#1a1714', '#24201b', '#322c25', '#e0895a'], headers: ['#8a5a3b', '#d4a373'] },
  mint: { light: ['#e9f5ef', '#ffffff', '#d9ede3', '#0f9d76'], dark: ['#07130f', '#10201a', '#1a2f27', '#34d399'], headers: ['#047857', '#5eead4'] },
  dusk: { light: ['#eeeef9', '#ffffff', '#e1e1f3', '#5b5bd6'], dark: ['#0b0b1a', '#15152a', '#212140', '#8b8bff'], headers: ['#3730a3', '#c026d3'] },
  latte: { light: ['#f3ebe2', '#fffaf4', '#e9ddcf', '#8b5e3c'], dark: ['#15100c', '#211913', '#2e241c', '#d4a574'], headers: ['#6f4e37', '#c8a27a'] },
  sea: { light: ['#e8f4f8', '#ffffff', '#d6ebf2', '#0284c7'], dark: ['#04121a', '#0b1f2a', '#12303f', '#38bdf8'], headers: ['#0369a1', '#2dd4bf'] },
  berry: { light: ['#f8ecf1', '#ffffff', '#efd9e3', '#be185d'], dark: ['#16070d', '#241019', '#341826', '#f472b6'], headers: ['#9d174d', '#a855f7'] },
  forest: { light: ['#eaf0e8', '#fbfdfa', '#dbe6d8', '#2f6b3a'], dark: ['#08110a', '#111d13', '#1b2c1e', '#6fcf7f'], headers: ['#14532d', '#65a30d'] },
  sunrise: {
    light: ['#fdf0ea', '#ffffff', '#f8dfd3', '#ea580c'], dark: ['#170c08', '#241510', '#352018', '#fb923c'], headers: ['#f97316', '#ec4899'],
    wall: ['linear-gradient(180deg, #fde3d6 0%, #fdf0ea 45%)', 'linear-gradient(180deg, #2c1209 0%, #170c08 45%)'],
  },
  noir: { light: ['#f1efe9', '#ffffff', '#e6e2d6', '#a16207'], dark: ['#000000', '#0f0f0f', '#1d1d1d', '#d4af37'], headers: ['#0a0a0a', '#52525b'] },
  aurora: {
    light: ['#edf3f5', '#ffffff', '#dde8ec', '#0d9488'], dark: ['#050b14', '#0d1624', '#18233a', '#5eead4'], headers: ['#0f766e', '#7c3aed'],
    wall: [
      'radial-gradient(120% 50% at 15% 0%, rgba(45, 212, 191, 0.22), transparent 60%), radial-gradient(90% 45% at 95% 5%, rgba(168, 85, 247, 0.2), transparent 60%), #edf3f5',
      'radial-gradient(120% 55% at 15% 0%, rgba(45, 212, 191, 0.35), transparent 60%), radial-gradient(90% 50% at 95% 5%, rgba(168, 85, 247, 0.35), transparent 60%), #050b14',
    ],
  },
  cosmos: {
    light: ['#eeecf8', '#ffffff', '#e0dcf2', '#7c3aed'], dark: ['#04030c', '#0f0d1f', '#1b1834', '#a78bfa'], headers: ['#1e1b4b', '#7c3aed'],
    wall: [
      'radial-gradient(100% 50% at 80% 0%, rgba(124, 58, 237, 0.16), transparent 60%), #eeecf8',
      `${STARS_DARK}, radial-gradient(120% 60% at 80% 0%, rgba(124, 58, 237, 0.35), transparent 60%), #04030c`,
    ],
  },
  gold: {
    light: ['#f7f1e3', '#fffcf3', '#eee3c8', '#a67c00'], dark: ['#0c0a05', '#1a160c', '#2a2414', '#e6c35c'], headers: ['#8a6d1d', '#e6c35c'],
    wall: [
      'radial-gradient(100% 45% at 50% 0%, rgba(230, 195, 92, 0.28), transparent 65%), #f7f1e3',
      'radial-gradient(100% 45% at 50% 0%, rgba(230, 195, 92, 0.22), transparent 65%), #0c0a05',
    ],
  },
  // Atmospheres
  snow: {
    light: ['#eef4fa', '#ffffff', '#dce8f4', '#2563eb'], dark: ['#060b14', '#0f1828', '#1a263b', '#93c5fd'], headers: ['#1e3a8a', '#60a5fa'],
    ambient: { glyphs: ['❄', '❅', '❆'], motion: 'fall', color: '#93c5fd' }, scene: 'cabin', decor: '❄️',
  },
  sakura: {
    light: ['#fbf0f3', '#ffffff', '#f4dde5', '#db2777'], dark: ['#160a0f', '#241319', '#341c25', '#f9a8d4'], headers: ['#be185d', '#f9a8d4'],
    ambient: { glyphs: ['🌸'], motion: 'fall', count: 12 }, scene: 'garden', decor: '🌸',
  },
  leaves: {
    light: ['#f8efe2', '#fffaf2', '#eedfc6', '#c2410c'], dark: ['#140c05', '#22160b', '#322112', '#fb923c'], headers: ['#9a3412', '#eab308'],
    ambient: { glyphs: ['🍂', '🍁'], motion: 'fall', count: 10 }, scene: 'campfire', decor: '🍁',
  },
  fireflies: {
    light: ['#eef3e6', '#ffffff', '#dfe8d1', '#65a30d'], dark: ['#050a06', '#0e1710', '#18251a', '#facc15'], headers: ['#1a2e05', '#ca8a04'],
    ambient: { glyphs: ['●'], motion: 'float', color: '#facc15', glow: '#fde047', count: 18 }, scene: 'mountains', decor: '✨',
  },
  valentine: {
    light: ['#fdeef2', '#ffffff', '#f7dae3', '#e11d48'], dark: ['#17070b', '#261017', '#381823', '#fb7185'], headers: ['#be123c', '#f472b6'],
    ambient: { glyphs: ['💗', '💕'], motion: 'rise', count: 10 }, scene: 'cafe', decor: '💌',
  },
  newyear: {
    light: ['#f8f1e8', '#fffdf9', '#efe3d3', '#b3202f'], dark: ['#0b140e', '#15241a', '#203628', '#ff8a80'], headers: ['#a11d33', '#1f7a45'], decor: '🎄',
  },
  midnight: {
    light: ['#eef1fb', '#ffffff', '#dde4f6', '#8a5a00'], dark: ['#070b1f', '#111a38', '#1c2850', '#ffd35c'], headers: ['#1a2a6c', '#b8860b'],
    wall: ['radial-gradient(26px 26px at 86% 60px, rgba(255, 200, 80, 0.4) 97%, transparent), radial-gradient(16px 16px at 72% 34px, rgba(255, 200, 80, 0.3) 97%, transparent), radial-gradient(12px 12px at 94% 108px, rgba(255, 170, 90, 0.35) 97%, transparent), radial-gradient(100% 46% at 50% 0%, rgba(120, 150, 255, 0.24), transparent 64%), #eef1fb',
      `radial-gradient(30px 30px at 86% 64px, rgba(255, 211, 92, 0.2) 97%, transparent), radial-gradient(18px 18px at 72% 36px, rgba(255, 211, 92, 0.16) 97%, transparent), radial-gradient(14px 14px at 94% 112px, rgba(255, 150, 120, 0.2) 97%, transparent), ${STARS_DARK}, linear-gradient(180deg, #16205a 0%, #070b1f 46%)`],
    ambient: { glyphs: ['❄️', '✨'], motion: 'fall', count: 12 }, scene: 'fireworks', decor: 'baubles',
  },
  lapland: {
    light: ['#ecf4f5', '#ffffff', '#d9e8ea', '#0f766e'], dark: ['#04101a', '#0c1f2c', '#15303f', '#5eead4'], headers: ['#0f4c5c', '#b3202f'],
    wall: ['radial-gradient(90% 34% at 20% 0%, rgba(52, 211, 153, 0.3), transparent 70%), radial-gradient(80% 30% at 90% 4%, rgba(139, 92, 246, 0.2), transparent 70%), #ecf4f5', `radial-gradient(90% 34% at 20% 0%, rgba(52, 211, 153, 0.32), transparent 70%), radial-gradient(80% 30% at 90% 4%, rgba(139, 92, 246, 0.28), transparent 70%), ${STARS_DARK}, #04101a`],
    ambient: { glyphs: ['❄', '❆'], motion: 'fall', color: '#9fdcf0', count: 14 }, scene: 'lapland', decor: '🦌',
  },
  starfall: {
    light: ['#eef0fb', '#ffffff', '#dfe3f6', '#4f46e5'], dark: ['#03040d', '#0c0f22', '#171b36', '#fde68a'], headers: ['#0f172a', '#6366f1'],
    wall: ['radial-gradient(100% 50% at 50% 0%, rgba(99, 102, 241, 0.16), transparent 60%), #eef0fb', `${STARS_DARK}, #03040d`],
    ambient: { glyphs: ['✦'], motion: 'streak', color: '#fde68a', glow: '#fef3c7', count: 8 }, scene: 'space', decor: '🌠',
  },
}

for (const [k, v] of Object.entries(CHARACTER)) LOOKS[k] = { ...LOOKS[k], ...v }

/* What a level promises beyond colours (see rarity.ts): a drawing for the rare, everything at once for the legendary. */
const MORE: Record<string, Partial<Look>> = {
  sea: { decor: '🐚' }, berry: { decor: '🍓' }, forest: { decor: '🌲' }, sunrise: { decor: '☀️' }, noir: { decor: '🎭' },
  aurora: { sky: 'aurora', ambient: { glyphs: ['●'], motion: 'float', color: '#7ff0d4', glow: '#2dd4bf', count: 12 }, scene: 'northern', decor: '🏔️' },
  cosmos: { sky: 'stars', ambient: { glyphs: ['✦'], motion: 'float', color: '#c4b5fd', glow: '#a78bfa', count: 14 }, scene: 'space', decor: '🪐' },
  gold: { sky: 'gold', ambient: { glyphs: ['✦', '●'], motion: 'fall', color: '#e6c35c', count: 12 }, scene: 'palace', decor: '👑' },
  starfall: { sky: 'meteors' },
}
for (const [k, v] of Object.entries(MORE)) LOOKS[k] = { ...LOOKS[k], ...v }

/* ---------- the mascot's scene ---------- */
/** The colour of the sky; the landscape itself is drawn in scenes.ts. */
export interface Scene { bg?: string }
export const SCENES: Record<string, Scene> = {
  none: {},
  meadow: { bg: 'linear-gradient(180deg, #aee0ff, #f2fbe6)' },
  library: { bg: '#8a5638' },
  rain: { bg: 'linear-gradient(180deg, #35507f, #6d8ab8)' },
  lanterns: { bg: 'linear-gradient(180deg, #141641, #4a3f8f)' },
  train: { bg: 'linear-gradient(180deg, #8fcfff, #ffe3c2 60%)' },
  snowglobe: { bg: 'linear-gradient(180deg, #5b3f66, #8c5a6d)' },
  starlake: { bg: 'linear-gradient(180deg, #0d1240, #46459a 62%, #1f2c74)' },
  morning: { bg: 'linear-gradient(180deg, #fff7d6, #ffd9b8)' },
  mint: { bg: 'linear-gradient(180deg, #dcfce7, #a7f3d0)' },
  lavender: { bg: 'linear-gradient(180deg, #ede9fe, #c4b5fd)' },
  caramel: { bg: 'linear-gradient(180deg, #fde68a, #d97706)' },
  deepsea: { bg: 'linear-gradient(180deg, #0ea5e9, #1e3a8a)' },
  glow: { bg: 'radial-gradient(circle at 50% 45%, #fef9c3, #f9a8d4 55%, #a78bfa)' },
  campfire: { bg: 'linear-gradient(180deg, #1e1b4b, #7c2d12)' },
  beach: { bg: 'linear-gradient(180deg, #7dd3fc 0%, #bae6fd 58%, #fde68a 59%, #fcd34d 100%)' },
  mountains: { bg: 'linear-gradient(180deg, #93c5fd, #e0f2fe)' },
  cafe: { bg: 'linear-gradient(180deg, #78350f, #d6a77a)' },
  garden: { bg: 'linear-gradient(180deg, #bbf7d0, #86efac)' },
  cabin: { bg: 'linear-gradient(180deg, #1e3a8a, #93c5fd)' },
  city: { bg: 'linear-gradient(180deg, #0f172a, #4c1d95)' },
  space: { bg: 'radial-gradient(circle at 70% 30%, #4c1d95, #020617 70%)' },
  newyear: { bg: '#8e2f3f' },
  fireworks: { bg: 'linear-gradient(180deg, #0b1140, #3a2f7d)' },
  lapland: { bg: 'linear-gradient(180deg, #0b1a3f, #3f62a8)' },
  // Rooms that come only with their legendary themes.
  northern: { bg: 'linear-gradient(180deg, #061426, #17506a)' },
  palace: { bg: 'linear-gradient(180deg, #4a2f0c, #a87a26)' },
  globe: { bg: 'radial-gradient(circle at 50% 120%, #22c55e, #0ea5e9 45%, #1e3a8a)' },
}

/* ---------- postcards for love notes ---------- */
/** `frame`: a drawing in two corners; `branch`: one hanging from both upper corners. */
export interface Card { bg: string; ink: string; frame?: string; branch?: string; serif?: boolean; edge?: string }
export const CARDS: Record<string, Card> = {
  plain: { bg: '#ffffff', ink: '#1f2937' },
  kraft: { bg: 'linear-gradient(135deg, #d9bd92, #c49a64)', ink: '#3b2a14', serif: true },
  hearts: { bg: 'radial-gradient(circle at 15% 20%, #ffd1dc 0 10%, transparent 11%), radial-gradient(circle at 85% 80%, #ffd1dc 0 12%, transparent 13%), #fff1f5', ink: '#9d174d', frame: '💗' },
  bloom: { bg: 'linear-gradient(160deg, #fef3c7, #fce7f3)', ink: '#7c2d12', frame: '💐', serif: true },
  night: { bg: `${STARS_DARK}, linear-gradient(160deg, #1e1b4b, #0f172a)`, ink: '#e0e7ff', frame: '🌙' },
  retro: { bg: '#fdf6e3', ink: '#374151', frame: '✉️', serif: true, edge: 'repeating-linear-gradient(135deg, #ef4444 0 10px, #fdf6e3 10px 20px, #3b82f6 20px 30px, #fdf6e3 30px 40px)' },
  watercolor: { bg: 'radial-gradient(circle at 25% 25%, #bae6fd, transparent 45%), radial-gradient(circle at 75% 75%, #fbcfe8, transparent 45%), radial-gradient(circle at 80% 20%, #fde68a, transparent 35%), #ffffff', ink: '#334155', frame: '🎨' },
  goldfoil: { bg: 'linear-gradient(135deg, #111827, #1f2937)', ink: '#f5d77a', frame: '✨', serif: true, edge: 'linear-gradient(135deg, #b8860b, #f5d77a, #b8860b)' },
  newyear: { bg: 'radial-gradient(circle at 18% 78%, rgba(255, 255, 255, 0.5) 0 1.6%, transparent 2.2%), radial-gradient(circle at 82% 70%, rgba(255, 255, 255, 0.45) 0 1.4%, transparent 2%), radial-gradient(circle at 60% 88%, rgba(255, 255, 255, 0.4) 0 1.2%, transparent 1.8%), radial-gradient(circle at 34% 92%, rgba(255, 255, 255, 0.4) 0 1.4%, transparent 2%), linear-gradient(180deg, #b7263a, #8b1830)', ink: '#fff3dc', branch: 'firtl', serif: true, edge: 'repeating-linear-gradient(135deg, #d8344a 0 9px, #fffaf2 9px 18px)' },
  // The marathon: a postcard for each month of quests, and the passport for 39 weeks in a row.
  m01: { bg: 'radial-gradient(circle at 20% 20%, #ffffff 0 8%, transparent 9%), radial-gradient(circle at 80% 70%, #e0f2fe 0 12%, transparent 13%), linear-gradient(160deg, #dbeafe, #eff6ff)', ink: '#1e3a8a', frame: '❄️' },
  m02: { bg: 'repeating-linear-gradient(45deg, #fce7f3 0 12px, #fbcfe8 12px 24px)', ink: '#9d174d', frame: '🧤' },
  m03: { bg: 'radial-gradient(circle at 85% 15%, #ffffff 0 10%, transparent 11%), linear-gradient(180deg, #f0fdf4, #bbf7d0)', ink: '#166534', frame: '🌱' },
  m04: { bg: 'radial-gradient(circle at 30% 0%, #bae6fd, transparent 60%), linear-gradient(180deg, #f0f9ff, #e0f2fe)', ink: '#075985', frame: '💧' },
  m05: { bg: 'radial-gradient(circle at 75% 25%, #ddd6fe 0 18%, transparent 19%), radial-gradient(circle at 20% 80%, #e9d5ff 0 14%, transparent 15%), #faf5ff', ink: '#6b21a8', frame: '💜' },
  m06: { bg: 'linear-gradient(180deg, #e0e7ff, #fdf4ff 60%, #fef3c7)', ink: '#3730a3', frame: '🌙', serif: true },
  m07: { bg: 'radial-gradient(circle at 15% 25%, #fecaca 0 7%, transparent 8%), radial-gradient(circle at 70% 60%, #fecaca 0 6%, transparent 7%), radial-gradient(circle at 40% 85%, #fecaca 0 5%, transparent 6%), #fff1f2', ink: '#9f1239', frame: '🍓' },
  m08: { bg: `${STARS_DARK}, linear-gradient(160deg, #0f172a, #312e81)`, ink: '#fef3c7', frame: '🌠' },
  m09: { bg: 'linear-gradient(135deg, #fef9c3, #fde68a 60%, #fca5a5)', ink: '#7c2d12', frame: '🍎', serif: true },
  m10: { bg: 'linear-gradient(160deg, #fed7aa, #fdba74 50%, #fb923c)', ink: '#7c2d12', frame: '🍁' },
  m11: { bg: 'repeating-linear-gradient(0deg, rgba(124, 45, 18, 0.35) 0 2px, transparent 2px 22px), repeating-linear-gradient(90deg, rgba(124, 45, 18, 0.35) 0 2px, transparent 2px 22px), #fde68a', ink: '#451a03', frame: '☕', serif: true },
  m12: { bg: 'linear-gradient(180deg, #111827, #1f2937)', ink: '#f8fafc', frame: '✨' },
  // One new sheet for each level; the live ones have a layer of their own (LIVE_CARDS in scenes.ts).
  grid: { bg: 'linear-gradient(90deg, transparent 26px, #f0a0aa 26px 27.500px, transparent 27.500px), linear-gradient(rgba(60, 110, 200, 0.16) 1px, transparent 1px) 0 7px / 100% 15px, linear-gradient(90deg, rgba(60, 110, 200, 0.16) 1px, transparent 1px) 0 0 / 15px 100%, #fffef8', ink: '#24407e' },
  lace: { bg: 'radial-gradient(circle at 50% 0, #fff 8px, transparent 8.800px) 0 0 / 20px 10px repeat-x, radial-gradient(circle at 50% 100%, #fff 8px, transparent 8.800px) 0 100% / 20px 10px repeat-x, radial-gradient(circle at 0 50%, #fff 8px, transparent 8.800px) 0 0 / 10px 20px repeat-y, radial-gradient(circle at 100% 50%, #fff 8px, transparent 8.800px) 100% 0 / 10px 20px repeat-y, radial-gradient(circle, rgba(255, 255, 255, 0.75) 1.600px, transparent 2.200px) 0 0 / 20px 20px, linear-gradient(160deg, #f6cdd9, #eeb3c6)', ink: '#7a1f45', frame: '🌹', serif: true },
  snowfall: { bg: 'linear-gradient(180deg, #1c3270, #5a82c8)', ink: '#ffffff' },
  waves: { bg: 'linear-gradient(180deg, #ffd9b8, #ffeedd 60%)', ink: '#123a5c' },
  petals: { bg: 'linear-gradient(160deg, #fff5f8, #ffe1ea)', ink: '#8c1f4a', serif: true },
  salute: { bg: 'linear-gradient(180deg, #0c1140, #37307c)', ink: '#ffffff' },
  passport: { bg: 'repeating-linear-gradient(0deg, transparent 0 22px, rgba(30, 58, 138, 0.08) 22px 23px), #f5f0e1', ink: '#1e3a8a', frame: '🛂', serif: true, edge: 'repeating-linear-gradient(90deg, #1e3a8a 0 8px, #f5f0e1 8px 12px)' },
}

/* ---------- savings goal designs ---------- */
/** The emoji rides along the progress bar; the bar takes the fill colours. */
export const PIGGIES: Record<string, { emoji: string; fill: [string, string]; bob?: boolean }> = {
  classic: { emoji: '', fill: ['#34d399', '#16a34a'] },
  piggy: { emoji: '🐷', fill: ['#f9a8d4', '#ec4899'] },
  jar: { emoji: '🫙', fill: ['#fcd34d', '#f59e0b'] },
  amphora: { emoji: '🏺', fill: ['#fdba74', '#c2410c'] },
  rocket: { emoji: '🚀', fill: ['#60a5fa', '#7c3aed'], bob: true },
  moneytree: { emoji: '🌳', fill: ['#86efac', '#15803d'] },
  hoard: { emoji: '🐉', fill: ['#fde68a', '#b45309'], bob: true },
  suitcase: { emoji: '🧳', fill: ['#fcd34d', '#b45309'] },
  sleigh: { emoji: '🛷', fill: ['#ff9a8a', '#d8232f'] },
  wallet: { emoji: 'wallet', fill: ['#d9a27a', '#8a4f2c'] },
  safe: { emoji: 'safe', fill: ['#a9b8e0', '#4d5a80'] },
  hotair: { emoji: 'hotair', fill: ['#bfe3ff', '#ff6b5e'] },
  loco: { emoji: 'loco', fill: ['#9fb2c9', '#e8485a'] },
  goose: { emoji: 'goose', fill: ['#fff0b8', '#e8a51c'] },
  chest: { emoji: 'chest', fill: ['#ffe08a', '#a8642f'] },
}

/* ---------- the flame's colour, the couple card's frame, the mascot's hat ---------- */
/** The flame: its three colours (outside, middle, heart) or another drawing, and maybe an animation. */
export const FLAMES: Record<string, { fire?: [string, string, string]; glyph?: string; anim?: 'rainbow' | 'pulse' | 'flicker' }> = {
  classic: { fire: ['#ff6a2a', '#ffa233', '#ffe27a'] },
  blue: { fire: ['#2d6bff', '#4fa8ff', '#cdeeff'] },
  violet: { fire: ['#7a3ff0', '#b07bff', '#ecd9ff'] },
  emerald: { fire: ['#0f9d63', '#3ad08a', '#cffbe0'] },
  rose: { fire: ['#e8316f', '#ff7aa8', '#ffd9e6'] },
  gold: { fire: ['#d98a0b', '#ffc42e', '#fff3bf'], anim: 'flicker' },
  ice: { fire: ['#7fc9ee', '#b9e8fc', '#ffffff'] },
  ember: { fire: ['#8f1d14', '#d9401f', '#ffb04a'], anim: 'flicker' },
  rainbow: { fire: ['#ff5c7a', '#ffb03a', '#fff07a'], anim: 'rainbow' },
  heart: { glyph: '💗', anim: 'pulse' },
  star: { glyph: '🌟', anim: 'pulse' },
  sakura: { glyph: '🌸', anim: 'flicker' },
  snow: { glyph: '❄️', anim: 'flicker' },
  sun: { glyph: '☀️', anim: 'pulse' },
  comet: { glyph: '☄️', anim: 'flicker' },
  sparkler: { glyph: 'sparkler', anim: 'flicker' },
  club: { fire: ['#1489d8', '#4fc3ff', '#e0f7ff'], anim: 'pulse' },
  peach: { fire: ['#ff8a70', '#ffb59a', '#ffe9d9'] },
  candle: { glyph: 'candle' }, lantern: { glyph: 'lantern' }, torch: { glyph: 'torch' },
  // These move by themselves: the movement is drawn inside.
  flyjar: { glyph: 'flyjar' }, phoenix: { glyph: 'phoenix' }, twin: { glyph: 'twin' },
}
/** The ring around the couple's avatars: a CSS background for the ring, maybe a glow, a spin, little things around it. */
/** `orbit`: something that goes round the pair; `blink`: the light breathes. */
export const FRAMES: Record<string, { ring?: string; glow?: string; spin?: boolean; deco?: string; orbit?: string; blink?: boolean }> = {
  none: {},
  sunset: { ring: 'conic-gradient(from var(--fa, 0deg), #f97316, #ec4899, #8b5cf6, #f97316)' },
  ocean: { ring: 'conic-gradient(from var(--fa, 0deg), #0ea5e9, #22d3ee, #6366f1, #0ea5e9)' },
  mint: { ring: 'linear-gradient(135deg, #34d399, #a7f3d0, #10b981)' },
  gold: { ring: 'linear-gradient(135deg, #b8860b, #f5d77a, #b8860b, #f5d77a)', glow: 'rgba(245, 215, 122, 0.55)' },
  rainbow: { ring: 'conic-gradient(from var(--fa, 0deg), #ef4444, #f59e0b, #eab308, #22c55e, #3b82f6, #a855f7, #ef4444)', spin: true },
  neon: { ring: 'linear-gradient(135deg, #22d3ee, #a855f7)', glow: 'rgba(34, 211, 238, 0.75)', blink: true },
  hearts: { ring: 'linear-gradient(135deg, #fb7185, #f472b6)', deco: '💗' },
  sakura: { ring: 'linear-gradient(135deg, #fbcfe8, #f9a8d4, #fce7f3)', deco: '🌸' },
  stars: { ring: 'conic-gradient(from var(--fa, 0deg), #1e1b4b, #6366f1, #fde68a, #1e1b4b)', deco: '✨', spin: true },
  leaves: { ring: 'linear-gradient(135deg, #65a30d, #eab308, #c2410c)', deco: '🍃' },
  snow: { ring: 'linear-gradient(135deg, #e0f2fe, #93c5fd, #ffffff)', deco: '❄️', glow: 'rgba(147, 197, 253, 0.6)' },
  newyear: { ring: 'repeating-conic-gradient(#1f7a45 0 14deg, #35a862 14deg 28deg, #e0304a 28deg 35deg, #1f7a45 35deg 48deg, #35a862 48deg 60deg, #ffcf45 60deg 66deg)', deco: 'bauble', glow: 'rgba(255, 207, 69, 0.45)' },
  royal: { ring: 'conic-gradient(from var(--fa, 0deg), #6d28d9, #f5d77a, #6d28d9, #f5d77a, #6d28d9)', glow: 'rgba(109, 40, 217, 0.5)', spin: true, deco: '👑' },
  dots: { ring: 'repeating-conic-gradient(#f43f5e 0 15deg, #fde68a 15deg 30deg)' },
  candy: { ring: 'repeating-linear-gradient(45deg, #f472b6 0 6px, #ffffff 6px 12px)' },
  pearl: { ring: 'linear-gradient(135deg, #ffffff, #e6ddf0 35%, #cfc3dd 60%, #fff6fb)' },
  shells: { ring: 'linear-gradient(135deg, #f7dcb4, #e9b98a, #fbeedd, #7fcfd0)', deco: '🐚' },
  orbit: { ring: 'conic-gradient(from var(--fa, 0deg), #312e81, #7c6cf0, #c4b5fd, #312e81)', spin: true, orbit: '🪐' },
  bulbs: { ring: 'repeating-conic-gradient(from var(--fa, 0deg), #1f5a3a 0 12deg, #ffd35c 12deg 24deg, #1f5a3a 24deg 36deg, #ff6b7d 36deg 48deg, #1f5a3a 48deg 60deg, #7ce0ff 60deg 72deg)', glow: 'rgba(255, 211, 92, 0.5)', spin: true, blink: true },
  stardust: { ring: 'conic-gradient(from var(--fa, 0deg), transparent 0 20%, #7c6cf0 45%, #ffd35c 85%, #ffffff)', glow: 'rgba(124, 108, 240, 0.55)', spin: true, orbit: '⭐', deco: '✨' },
  roses: { ring: 'conic-gradient(from var(--fa, 0deg), #2f8f4d, #ff7a9a, #2f8f4d, #d81f45, #2f8f4d)', glow: 'rgba(216, 31, 69, 0.4)', spin: true, orbit: '🦋', deco: '🌹' },
  booster: { ring: 'conic-gradient(from var(--fa, 0deg), #229ed9, #7dd3fc, #a855f7, #229ed9)', glow: 'rgba(34, 158, 217, 0.6)', spin: true, deco: '⚡' },
}

/* ---------- the catalog ---------- */
const item = (kind: Kind, key: string, emoji: string, name: Record<Lang, string>, rule?: Rule): Item => ({ id: `${kind}:${key}`, kind, key, emoji, name, rule })

export const CATALOG: Item[] = [
  // Themes — colours of the whole app, each person picks their own.
  item('theme', 'classic', '🎨', N('Классика', 'Classic', 'Klasyka', 'Clásico', 'Classico')),
  // New Year: one thing on every shelf, free for everyone.
  item('theme', 'newyear', '🎄', N('У ёлки', 'By the tree', 'Przy choince', 'Junto al árbol', "Accanto all'albero")),
  item('theme', 'paper', '📜', N('Бумага', 'Paper', 'Papier', 'Papel', 'Carta')),
  item('theme', 'mint', '🍃', N('Мятный чай', 'Mint tea', 'Herbata miętowa', 'Té de menta', 'Tè alla menta')),
  item('theme', 'dusk', '🌆', N('Сумерки', 'Dusk', 'Zmierzch', 'Crepúsculo', 'Crepuscolo'), R('level', 8, 120)),
  item('theme', 'latte', '☕', N('Латте', 'Latte', 'Latte', 'Latte', 'Latte'), R('cook', 10, 120)),
  item('theme', 'sea', '🌊', N('Морской бриз', 'Sea breeze', 'Morska bryza', 'Brisa marina', 'Brezza marina'), R('trips', 2, 150)),
  item('theme', 'berry', '🫐', N('Ягодный морс', 'Berry punch', 'Owocowy poncz', 'Ponche de frutos rojos', 'Frutti di bosco'), R('notes', 10, 150)),
  item('theme', 'forest', '🌲', N('Хвойный лес', 'Pine forest', 'Las sosnowy', 'Pinar', 'Pineta'), R('dates', 8, 180)),
  item('theme', 'sunrise', '🌅', N('Рассвет', 'Sunrise', 'Wschód słońca', 'Amanecer', 'Alba'), R('moods', 30, 200)),
  item('theme', 'noir', '🖤', N('Нуар', 'Noir', 'Noir', 'Noir', 'Noir'), R('watch', 30, 250)),
  item('theme', 'aurora', '🌌', N('Северное сияние', 'Northern lights', 'Zorza polarna', 'Aurora boreal', 'Aurora boreale'), R('level', 65, 300, 2)),
  item('theme', 'cosmos', '🪐', N('Космос', 'Cosmos', 'Kosmos', 'Cosmos', 'Cosmo'), R('days', 365, 400, 3)),
  item('theme', 'gold', '👑', N('Золотая пара', 'Golden couple', 'Złota para', 'Pareja de oro', "Coppia d'oro"), R('level', 95, 500, 5)),
  // Atmospheres — a theme plus things drifting in the air, a scene for the mascot and a touch on the couple card.
  item('atmo', 'midnight', '🎆', N('Новогодняя ночь', "New Year's Eve", 'Noc sylwestrowa', 'Nochevieja', 'Notte di Capodanno')),
  item('atmo', 'lapland', '🦌', N('Лапландия', 'Lapland', 'Laponia', 'Laponia', 'Lapponia')),
  item('atmo', 'snow', '❄️', N('Первый снег', 'First snow', 'Pierwszy śnieg', 'Primera nevada', 'Prima neve'), R('flame', 14, 200)),
  item('atmo', 'sakura', '🌸', N('Сакура', 'Sakura', 'Sakura', 'Sakura', 'Sakura'), R('photos', 30, 200)),
  item('atmo', 'leaves', '🍁', N('Медовая осень', 'Honey autumn', 'Miodowa jesień', 'Otoño de miel', 'Autunno di miele'), R('acts', 500, 250)),
  item('atmo', 'fireflies', '✨', N('Светлячки', 'Fireflies', 'Świetliki', 'Luciérnagas', 'Lucciole'), R('taps', 14, 250)),
  item('atmo', 'valentine', '💌', N('Валентинка', 'Valentine', 'Walentynka', 'San Valentín', 'San Valentino'), R('notes', 50, 300, 2)),
  item('atmo', 'starfall', '🌠', N('Звездопад', 'Starfall', 'Deszcz gwiazd', 'Lluvia de estrellas', 'Pioggia di stelle'), R('level', 95, 600, 5)),
  // Mascots — shared by the couple.
  item('mascot', 'fox', '🦊', N('Лиса', 'Fox', 'Lis', 'Zorro', 'Volpe')),
  item('mascot', 'snowman', '⛄', N('Снеговик', 'Snowman', 'Bałwanek', 'Muñeco de nieve', 'Pupazzo di neve')),
  item('mascot', 'deer', '🦌', N('Северный олень', 'Reindeer', 'Renifer', 'Reno', 'Renna')),
  item('mascot', 'cat', '🐱', N('Кот', 'Cat', 'Kot', 'Gato', 'Gatto')),
  item('mascot', 'dog', '🐶', N('Пёс', 'Dog', 'Pies', 'Perro', 'Cane')),
  item('mascot', 'rabbit', '🐰', N('Кролик', 'Bunny', 'Królik', 'Conejo', 'Coniglio')),
  item('mascot', 'bear', '🐻', N('Медведь', 'Bear', 'Miś', 'Oso', 'Orso')),
  item('mascot', 'panda', '🐼', N('Панда', 'Panda', 'Panda', 'Panda', 'Panda')),
  item('mascot', 'penguin', '🐧', N('Пингвин', 'Penguin', 'Pingwin', 'Pingüino', 'Pinguino')),
  item('mascot', 'hedgehog', '🦔', N('Ёжик', 'Hedgehog', 'Jeż', 'Erizo', 'Riccio'), R('level', 5, 80)),
  item('mascot', 'koala', '🐨', N('Коала', 'Koala', 'Koala', 'Koala', 'Koala'), R('flame', 7, 100)),
  item('mascot', 'owl', '🦉', N('Сова', 'Owl', 'Sowa', 'Búho', 'Gufo'), R('checkins', 8, 120)),
  item('mascot', 'sloth', '🦥', N('Ленивец', 'Sloth', 'Leniwiec', 'Perezoso', 'Bradipo'), R('watch', 25, 150)),
  item('mascot', 'turtle', '🐢', N('Черепаха', 'Turtle', 'Żółw', 'Tortuga', 'Tartaruga'), R('trips', 3, 150)),
  item('mascot', 'flamingo', '🦩', N('Фламинго', 'Flamingo', 'Flaming', 'Flamenco', 'Fenicottero'), R('flame', 21, 180)),
  item('mascot', 'octopus', '🐙', N('Осьминог', 'Octopus', 'Ośmiornica', 'Pulpo', 'Polpo'), R('tasks', 250, 200)),
  item('mascot', 'lion', '🦁', N('Лев', 'Lion', 'Lew', 'León', 'Leone'), R('level', 38, 250)),
  item('mascot', 'unicorn', '🦄', N('Единорог', 'Unicorn', 'Jednorożec', 'Unicornio', 'Unicorno'), R('blind', 5, 300, 2)),
  item('mascot', 'whale', '🐳', N('Кит', 'Whale', 'Wieloryb', 'Ballena', 'Balena'), R('flame', 100, 350, 3)),
  item('mascot', 'dragon', '🐉', N('Дракон', 'Dragon', 'Smok', 'Dragón', 'Drago'), R('level', 75, 400, 4)),
  item('mascot', 'hamster', '🐹', N('Хомяк', 'Hamster', 'Chomik', 'Hámster', 'Criceto'), R('shop', 15, 100)),
  item('mascot', 'raccoon', '🦝', N('Енот', 'Raccoon', 'Szop', 'Mapache', 'Procione'), R('goals', 10, 180)),
  item('mascot', 'axolotl', '🦎', N('Аксолотль', 'Axolotl', 'Aksolotl', 'Ajolote', 'Axolotl'), R('moods', 45, 250, 2)),
  item('mascot', 'moonfox', '🌙', N('Лунная лиса', 'Moon fox', 'Księżycowy lis', 'Zorro lunar', 'Volpe lunare'), R('level', 120, 450, 4)),
  // Scenes for the mascot — shared.
  item('scene', 'meadow', '🌼', N('Поляна', 'Meadow', 'Łąka', 'Pradera', 'Prato')),
  item('scene', 'library', '📚', N('Библиотека', 'Library', 'Biblioteka', 'Biblioteca', 'Biblioteca'), R('watch', 15, 150)),
  item('scene', 'rain', '🌧️', N('Дождь за окном', 'Rain outside', 'Deszcz za oknem', 'Lluvia tras la ventana', 'Pioggia alla finestra'), R('notes', 30, 180)),
  item('scene', 'lanterns', '🏮', N('Небесные фонарики', 'Sky lanterns', 'Lampiony na niebie', 'Farolillos voladores', 'Lanterne nel cielo'), R('dates', 30, 200)),
  item('scene', 'train', '🚂', N('Поезд вдвоём', 'Train for two', 'Pociąg we dwoje', 'Tren para dos', 'Treno per due'), R('trips', 8, 200, 2)),
  item('scene', 'snowglobe', '🔮', N('Снежный шар', 'Snow globe', 'Śnieżna kula', 'Bola de nieve', 'Palla di neve'), R('days', 120, 350, 3)),
  item('scene', 'starlake', '🌌', N('Звёздное озеро', 'Star lake', 'Gwiezdne jezioro', 'Lago de estrellas', 'Lago di stelle'), R('level', 110, 400, 4)),
  item('scene', 'none', '⬜', N('Без фона', 'No background', 'Bez tła', 'Sin fondo', 'Senza sfondo')),
  item('scene', 'newyear', '🎄', N('У ёлки', 'By the tree', 'Przy choince', 'Junto al árbol', "Accanto all'albero")),
  item('scene', 'fireworks', '🎆', N('Салют на площади', 'Fireworks', 'Fajerwerki', 'Fuegos artificiales', "Fuochi d'artificio")),
  item('scene', 'lapland', '🦌', N('Лапландия', 'Lapland', 'Laponia', 'Laponia', 'Lapponia')),
  item('scene', 'morning', '🌤️', N('Утро', 'Morning', 'Poranek', 'Mañana', 'Mattino')),
  item('scene', 'mint', '🌿', N('Мята', 'Mint', 'Mięta', 'Menta', 'Menta')),
  item('scene', 'lavender', '💜', N('Лаванда', 'Lavender', 'Lawenda', 'Lavanda', 'Lavanda')),
  item('scene', 'caramel', '🍯', N('Карамель', 'Caramel', 'Karmel', 'Caramelo', 'Caramello'), R('cook', 5, 50)),
  item('scene', 'deepsea', '🫧', N('Глубина', 'Deep sea', 'Głębia', 'Mar profundo', 'Abissi'), R('level', 10, 50)),
  item('scene', 'glow', '🔆', N('Сияние', 'Glow', 'Blask', 'Resplandor', 'Bagliore'), R('moods', 14, 50)),
  item('scene', 'campfire', '🏕️', N('У костра', 'By the campfire', 'Przy ognisku', 'Junto a la hoguera', 'Accanto al falò'), R('acts', 80, 150)),
  item('scene', 'beach', '🏖️', N('Пляж', 'Beach', 'Plaża', 'Playa', 'Spiaggia'), R('trips', 1, 150)),
  item('scene', 'mountains', '🏔️', N('Горы', 'Mountains', 'Góry', 'Montañas', 'Montagne'), R('trips', 5, 150)),
  item('scene', 'cafe', '☕', N('Кофейня', 'Café', 'Kawiarnia', 'Cafetería', 'Caffè'), R('cook', 25, 150)),
  item('scene', 'garden', '🌷', N('Сад', 'Garden', 'Ogród', 'Jardín', 'Giardino'), R('photos', 20, 150)),
  item('scene', 'cabin', '🏡', N('Зимний домик', 'Winter cabin', 'Zimowa chatka', 'Cabaña de invierno', "Baita d'inverno"), R('flame', 45, 150)),
  item('scene', 'city', '🌃', N('Огни города', 'City lights', 'Światła miasta', 'Luces de la ciudad', 'Luci della città'), R('dates', 20, 150)),
  item('scene', 'space', '🪐', N('Открытый космос', 'Outer space', 'Kosmos', 'Espacio exterior', 'Spazio profondo'), R('level', 56, 200, 2)),
  // Postcards for love notes — shared.
  item('card', 'plain', '🤍', N('Простая', 'Plain', 'Prosta', 'Sencilla', 'Semplice')),
  item('card', 'newyear', '🎄', N('С Новым годом', 'Happy New Year', 'Szczęśliwego Nowego Roku', 'Feliz Año Nuevo', 'Buon anno')),
  item('card', 'kraft', '📦', N('Крафт', 'Kraft', 'Kraft', 'Kraft', 'Kraft')),
  item('card', 'hearts', '💗', N('Сердечки', 'Little hearts', 'Serduszka', 'Corazones', 'Cuoricini'), R('notes', 5, 100)),
  item('card', 'bloom', '💐', N('Букет', 'Bouquet', 'Bukiet', 'Ramo', 'Bouquet'), R('gifts', 3, 100)),
  item('card', 'night', '🌙', N('Ночное небо', 'Night sky', 'Nocne niebo', 'Cielo nocturno', 'Cielo notturno'), R('taps', 7, 120)),
  item('card', 'retro', '✉️', N('Ретро-почта', 'Retro mail', 'Retro poczta', 'Correo retro', 'Posta rétro'), R('notes', 15, 120)),
  item('card', 'watercolor', '🎨', N('Акварель', 'Watercolour', 'Akwarela', 'Acuarela', 'Acquerello'), R('photos', 15, 150)),
  item('card', 'goldfoil', '✨', N('Золотое тиснение', 'Gold foil', 'Złote tłoczenie', 'Estampado dorado', "Lamina d'oro"), R('notes', 100, 200, 2)),
  item('card', 'grid', '📓', N('Листок в клетку', 'Squared paper', 'Kartka w kratkę', 'Hoja cuadriculada', 'Foglio a quadretti')),
  item('card', 'lace', '🌹', N('Кружево', 'Lace', 'Koronka', 'Encaje', 'Pizzo'), R('gifts', 8, 120)),
  item('card', 'snowfall', '🌨️', N('Снегопад', 'Snowfall', 'Śnieżyca', 'Nevada', 'Nevicata'), R('notes', 40, 180)),
  item('card', 'waves', '⛵', N('Морская', 'Seaside', 'Morska', 'Marina', 'Marina'), R('trips', 4, 180)),
  item('card', 'petals', '🌸', N('Письмо с лепестками', 'Letter of petals', 'List z płatkami', 'Carta con pétalos', 'Lettera di petali'), R('notes', 150, 300, 3)),
  item('card', 'salute', '🎆', N('Салют для тебя', 'Fireworks for you', 'Fajerwerki dla ciebie', 'Fuegos para ti', "Fuochi d'artificio per te"), R('level', 90, 350, 3)),
  // Savings goal designs — shared.
  item('piggy', 'classic', '📊', N('Простая', 'Simple', 'Prosta', 'Sencilla', 'Semplice')),
  item('piggy', 'sleigh', '🛷', N('Сани с подарками', 'Sleigh of gifts', 'Sanie z prezentami', 'Trineo de regalos', 'Slitta di regali')),
  item('piggy', 'piggy', '🐷', N('Свинка', 'Piggy', 'Świnka', 'Cerdito', 'Porcellino')),
  item('piggy', 'jar', '🫙', N('Банка с монетками', 'Coin jar', 'Słoik na monety', 'Bote de monedas', 'Barattolo di monete'), R('goals', 5, 80)),
  item('piggy', 'amphora', '🏺', N('Амфора', 'Amphora', 'Amfora', 'Ánfora', 'Anfora'), R('goals', 25, 100)),
  item('piggy', 'rocket', '🚀', N('Ракета', 'Rocket', 'Rakieta', 'Cohete', 'Razzo'), R('goals', 50, 120)),
  item('piggy', 'moneytree', '🌳', N('Денежное дерево', 'Money tree', 'Drzewko szczęścia', 'Árbol del dinero', 'Albero dei soldi'), R('goals', 100, 150)),
  item('piggy', 'hoard', '🐉', N('Драконье золото', "Dragon's hoard", 'Smoczy skarb', 'Tesoro del dragón', 'Tesoro del drago'), R('level', 75, 250, 3)),
  item('piggy', 'wallet', '👛', N('Кошелёк', 'Wallet', 'Portfel', 'Cartera', 'Portafoglio')),
  item('piggy', 'safe', '🔐', N('Сейф', 'Safe', 'Sejf', 'Caja fuerte', 'Cassaforte'), R('goals', 35, 120)),
  item('piggy', 'hotair', '🎈', N('Воздушный шар', 'Hot-air balloon', 'Balon', 'Globo aerostático', 'Mongolfiera'), R('trips', 6, 160)),
  item('piggy', 'loco', '🚂', N('Паровозик', 'Little train', 'Ciuchcia', 'Trenecito', 'Trenino'), R('goals', 70, 180)),
  item('piggy', 'goose', '🪿', N('Гусыня с золотыми яйцами', 'Goose with golden eggs', 'Gęś ze złotymi jajami', 'Gansa de los huevos de oro', "Oca dalle uova d'oro"), R('goals', 150, 300, 3)),
  item('piggy', 'chest', '💰', N('Сундук с сокровищами', 'Treasure chest', 'Skrzynia skarbów', 'Cofre del tesoro', 'Forziere del tesoro'), R('level', 105, 350, 4)),
  // The flame's colour — shared by the couple.
  item('flame', 'classic', '🔥', N('Классический', 'Classic', 'Klasyczny', 'Clásico', 'Classico')),
  item('flame', 'sparkler', '🎇', N('Бенгальский огонь', 'Sparkler', 'Zimny ogień', 'Bengala', 'Stellina scintillante')),
  item('flame', 'blue', '💙', N('Голубое пламя', 'Blue flame', 'Niebieski płomień', 'Llama azul', 'Fiamma blu'), R('level', 10, 80)),
  item('flame', 'heart', '💗', N('Сердечко', 'Little heart', 'Serduszko', 'Corazoncito', 'Cuoricino'), R('taps', 3, 100)),
  item('flame', 'emerald', '💚', N('Изумрудное', 'Emerald', 'Szmaragdowy', 'Esmeralda', 'Smeraldo'), R('tasks', 100, 100)),
  item('flame', 'violet', '💜', N('Фиалковое', 'Violet', 'Fiołkowy', 'Violeta', 'Viola'), R('quests', 100, 120)),
  item('flame', 'rose', '🌹', N('Розовое', 'Rose', 'Różany', 'Rosa', 'Rosa'), R('notes', 20, 120)),
  item('flame', 'star', '🌟', N('Звезда', 'Star', 'Gwiazda', 'Estrella', 'Stella'), R('stamps', 4, 150)),
  item('flame', 'ice', '🧊', N('Ледяное', 'Ice', 'Lodowy', 'Hielo', 'Ghiaccio'), R('days', 60, 150)),
  item('flame', 'sakura', '🌸', N('Сакура', 'Sakura', 'Sakura', 'Sakura', 'Sakura'), R('photos', 50, 180)),
  item('flame', 'gold', '✨', N('Золотое', 'Golden', 'Złoty', 'Dorada', 'Dorata'), R('flame', 60, 200, 2)),
  item('flame', 'ember', '🌋', N('Угли', 'Embers', 'Żar', 'Brasas', 'Brace'), R('cook', 50, 200)),
  item('flame', 'snow', '❄️', N('Снежинка', 'Snowflake', 'Płatek śniegu', 'Copo de nieve', 'Fiocco di neve'), R('checkins', 13, 200)),
  item('flame', 'rainbow', '🌈', N('Радужное', 'Rainbow', 'Tęczowy', 'Arcoíris', 'Arcobaleno'), R('level', 100, 300, 3)),
  item('flame', 'sun', '☀️', N('Солнце', 'Sun', 'Słońce', 'Sol', 'Sole'), R('level', 150, 300)),
  item('flame', 'comet', '☄️', N('Комета', 'Comet', 'Kometa', 'Cometa', 'Cometa'), R('level', 250, 400, 5)),
  item('flame', 'peach', '🍑', N('Персиковое', 'Peach', 'Brzoskwiniowy', 'Melocotón', 'Pesca'), R('level', 4, 60)),
  item('flame', 'candle', '🕯️', N('Свеча', 'Candle', 'Świeca', 'Vela', 'Candela'), R('cook', 10, 100)),
  item('flame', 'lantern', '🏮', N('Фонарь', 'Lantern', 'Latarnia', 'Farol', 'Lanterna'), R('dates', 10, 120)),
  item('flame', 'torch', '🔦', N('Факел', 'Torch', 'Pochodnia', 'Antorcha', 'Torcia'), R('flame', 10, 120)),
  item('flame', 'flyjar', '✨', N('Светлячки в банке', 'Fireflies in a jar', 'Świetliki w słoiku', 'Luciérnagas en un tarro', 'Lucciole nel barattolo'), R('taps', 21, 200)),
  item('flame', 'twin', '💞', N('Два огня', 'Two flames', 'Dwa ognie', 'Dos fuegos', 'Due fuochi'), R('blind', 8, 350, 3)),
  item('flame', 'phoenix', '🐦‍🔥', N('Феникс', 'Phoenix', 'Feniks', 'Fénix', 'Fenice'), R('flame', 120, 400, 4)),
  // Frames for the couple card — shared.
  item('frame', 'none', '⭕', N('Без рамки', 'No frame', 'Bez ramki', 'Sin marco', 'Senza cornice')),
  item('frame', 'newyear', '🎄', N('Еловый венок', 'Fir wreath', 'Świąteczny wieniec', 'Corona de abeto', 'Ghirlanda di abete')),
  item('frame', 'sunset', '🌅', N('Закат', 'Sunset', 'Zachód', 'Atardecer', 'Tramonto'), R('level', 8, 80)),
  item('frame', 'ocean', '🌊', N('Океан', 'Ocean', 'Ocean', 'Océano', 'Oceano'), R('trips', 1, 80)),
  item('frame', 'leaves', '🍃', N('Листья', 'Leaves', 'Liście', 'Hojas', 'Foglie'), R('dates', 5, 100)),
  item('frame', 'hearts', '💗', N('Сердечки', 'Hearts', 'Serduszka', 'Corazones', 'Cuori'), R('notes', 10, 100)),
  item('frame', 'candy', '🍭', N('Леденец', 'Candy', 'Lizak', 'Caramelo', 'Caramella'), R('shop', 30, 100)),
  item('frame', 'mint', '🌿', N('Мятная', 'Mint', 'Miętowa', 'Menta', 'Menta'), R('tasks', 50, 100)),
  item('frame', 'sakura', '🌸', N('Сакура', 'Sakura', 'Sakura', 'Sakura', 'Sakura'), R('stamps', 8, 150)),
  item('frame', 'stars', '✨', N('Звёздная', 'Starry', 'Gwiaździsta', 'Estrellada', 'Stellata'), R('blind', 3, 150)),
  item('frame', 'gold', '🥇', N('Золотая', 'Golden', 'Złota', 'Dorado', 'Dorata'), R('level', 60, 200)),
  item('frame', 'snow', '❄️', N('Иней', 'Hoarfrost', 'Szron', 'Escarcha', 'Brina'), R('moods', 60, 200)),
  item('frame', 'neon', '💡', N('Неон', 'Neon', 'Neon', 'Neón', 'Neon'), R('music', 20, 200)),
  item('frame', 'dots', '🎪', N('Цирк', 'Circus', 'Cyrk', 'Circo', 'Circo'), R('events', 25, 200)),
  item('frame', 'rainbow', '🌈', N('Радуга', 'Rainbow', 'Tęcza', 'Arcoíris', 'Arcobaleno'), R('level', 120, 300, 3)),
  item('frame', 'royal', '👑', N('Королевская', 'Royal', 'Królewska', 'Real', 'Reale'), R('level', 200, 400, 4)),
  item('frame', 'pearl', '🤍', N('Жемчужная', 'Pearl', 'Perłowa', 'Perla', 'Perla'), R('gifts', 2, 80)),
  item('frame', 'shells', '🐚', N('Ракушки', 'Shells', 'Muszle', 'Conchas', 'Conchiglie'), R('trips', 2, 100)),
  item('frame', 'orbit', '🪐', N('Орбита', 'Orbit', 'Orbita', 'Órbita', 'Orbita'), R('level', 70, 200)),
  item('frame', 'bulbs', '💡', N('Бегущие огоньки', 'Running lights', 'Biegnące światełka', 'Luces en marcha', 'Luci in corsa'), R('events', 40, 200)),
  item('frame', 'roses', '🌹', N('Живые розы', 'Living roses', 'Żywe róże', 'Rosas vivas', 'Rose vive'), R('notes', 120, 350, 3)),
  item('frame', 'stardust', '🌠', N('Звёздная пыль', 'Stardust', 'Gwiezdny pył', 'Polvo de estrellas', 'Polvere di stelle'), R('level', 160, 350, 4)),
  // What the mascot wears — shared.
  item('hat', 'none', '🚫', N('Без шапочки', 'Nothing', 'Bez czapki', 'Sin nada', 'Niente')),
  item('hat', 'santa', '🎅', N('Колпак Деда Мороза', 'Santa hat', 'Czapka Mikołaja', 'Gorro de Papá Noel', 'Cappello di Babbo Natale')),
  item('hat', 'lights', '💡', N('Гирлянда', 'Fairy lights', 'Lampki', 'Guirnalda de luces', 'Lucine')),
  item('hat', 'bow', '🎀', N('Бантик', 'Bow', 'Kokardka', 'Lazo', 'Fiocco'), R('level', 3, 50)),
  item('hat', 'flower', '🌸', N('Цветочек', 'Flower', 'Kwiatek', 'Florecita', 'Fiorellino'), R('moods', 7, 50)),
  item('hat', 'cap', '🧢', N('Кепка', 'Cap', 'Czapka z daszkiem', 'Gorra', 'Cappellino'), R('tasks', 20, 60)),
  item('hat', 'party', '🎉', N('Праздник', 'Party', 'Impreza', 'Fiesta', 'Festa'), R('events', 5, 60)),
  item('hat', 'shades', '🕶️', N('Тёмные очки', 'Shades', 'Okulary przeciwsłoneczne', 'Gafas de sol', 'Occhiali da sole'), R('dates', 3, 80)),
  item('hat', 'tophat', '🎩', N('Цилиндр', 'Top hat', 'Cylinder', 'Chistera', 'Cilindro'), R('blind', 1, 80)),
  item('hat', 'sunflower', '🌻', N('Подсолнух', 'Sunflower', 'Słonecznik', 'Girasol', 'Girasole'), R('shop', 20, 80)),
  item('hat', 'glasses', '👓', N('Очки умника', 'Smart glasses', 'Okulary mądrali', 'Gafas de listo', 'Occhiali da secchione'), R('checkins', 4, 80)),
  item('hat', 'grad', '🎓', N('Шапочка выпускника', 'Graduation cap', 'Biret', 'Birrete', 'Tocco'), R('level', 25, 100)),
  item('hat', 'headphones', '🎧', N('Наушники', 'Headphones', 'Słuchawki', 'Auriculares', 'Cuffie'), R('music', 10, 100)),
  item('hat', 'scarf', '🧣', N('Шарф', 'Scarf', 'Szalik', 'Bufanda', 'Sciarpa'), R('flame', 45, 120)),
  item('hat', 'clover', '🍀', N('Клевер на удачу', 'Lucky clover', 'Koniczyna na szczęście', 'Trébol de la suerte', 'Quadrifoglio'), R('quests', 150, 120)),
  item('hat', 'star', '⭐', N('Звёздочка', 'Little star', 'Gwiazdka', 'Estrellita', 'Stellina'), R('stamps', 2, 120)),
  item('hat', 'helmet', '⛑️', N('Каска спасателя', 'Rescue helmet', 'Kask ratownika', 'Casco de rescate', 'Casco da soccorso'), R('tasks', 200, 150)),
  item('hat', 'rainbow', '🌈', N('Радуга', 'Rainbow', 'Tęcza', 'Arcoíris', 'Arcobaleno'), R('level', 50, 150)),
  item('hat', 'crown', '👑', N('Корона', 'Crown', 'Korona', 'Corona', 'Corona'), R('level', 75, 250, 3)),
  item('hat', 'medal', '🏅', N('Медаль за любовь', 'Medal for love', 'Medal za miłość', 'Medalla al amor', "Medaglia all'amore"), R('level', 300, 400, 5)),
  item('hat', 'beanie', '🧶', N('Шапка с помпоном', 'Bobble hat', 'Czapka z pomponem', 'Gorro con pompón', 'Berretto col pompon')),
  item('hat', 'chef', '🧑‍🍳', N('Поварской колпак', 'Chef hat', 'Czapka kucharska', 'Gorro de chef', 'Cappello da chef'), R('cook', 15, 100)),
  item('hat', 'wreath', '🌼', N('Венок из цветов', 'Flower crown', 'Wianek', 'Corona de flores', 'Corona di fiori'), R('photos', 10, 100)),
  item('hat', 'propeller', '🚁', N('Кепка с пропеллером', 'Propeller cap', 'Czapka ze śmigiełkiem', 'Gorra con hélice', "Berretto con l'elica"), R('quests', 60, 150)),
  item('hat', 'butterfly', '🦋', N('Бабочки', 'Butterflies', 'Motyle', 'Mariposas', 'Farfalle'), R('moods', 30, 150)),
  item('hat', 'halo', '😇', N('Нимб', 'Halo', 'Aureola', 'Aureola', 'Aureola'), R('gifts', 20, 300, 3)),
  item('hat', 'wizard', '🧙', N('Шляпа волшебника', 'Wizard hat', 'Kapelusz czarodzieja', 'Sombrero de mago', 'Cappello da mago'), R('level', 130, 300, 3)),
  // Our Telegram community: joining it and boosting it (TG_PERKS below).
  item('flame', 'club', '💙', N('Огонёк клуба', 'Club flame', 'Płomyk klubu', 'Llama del club', 'Fiamma del club'), EV),
  item('frame', 'booster', '⚡', N('Рамка бустера', 'Booster frame', 'Ramka boostera', 'Marco de booster', 'Cornice del booster'), EV),
  item('hat', 'rocket', '🚀', N('Ракета бустера', 'Booster rocket', 'Rakieta boostera', 'Cohete de booster', 'Razzo del booster'), EV),
  // «Around the world» — earned in the marathon (marathon.ts): weeks in a row and months of quests.
  item('mascot', 'parrot', '🦜', N('Попугай-путешественник', 'Travelling parrot', 'Papuga podróżniczka', 'Loro viajero', 'Pappagallo viaggiatore'), EV),
  item('mascot', 'camel', '🐫', N('Верблюд', 'Camel', 'Wielbłąd', 'Camello', 'Cammello'), EV),
  item('mascot', 'kangaroo', '🦘', N('Кенгуру', 'Kangaroo', 'Kangur', 'Canguro', 'Canguro'), EV),
  item('scene', 'globe', '🌍', N('Глобус', 'Globe', 'Globus', 'Globo', 'Mappamondo'), EV),
  item('piggy', 'suitcase', '🧳', N('Чемодан странствий', 'Travel suitcase', 'Walizka podróżnika', 'Maleta viajera', 'Valigia del viaggiatore'), EV),
  item('card', 'passport', '🛂', N('Паспорт', 'Passport', 'Paszport', 'Pasaporte', 'Passaporto'), EV),
  item('card', 'm01', '❄️', N('Январь · Морозный узор', 'January · Frost pattern', 'Styczeń · Mroźny wzór', 'Enero · Escarcha', 'Gennaio · Ricami di brina'), EV),
  item('card', 'm02', '🧤', N('Февраль · Варежки', 'February · Mittens', 'Luty · Rękawiczki', 'Febrero · Manoplas', 'Febbraio · Muffole'), EV),
  item('card', 'm03', '🌱', N('Март · Подснежники', 'March · Snowdrops', 'Marzec · Przebiśniegi', 'Marzo · Campanillas', 'Marzo · Bucaneve'), EV),
  item('card', 'm04', '💧', N('Апрель · Капель', 'April · Spring drops', 'Kwiecień · Roztopy', 'Abril · Gotas de primavera', 'Aprile · Gocce di primavera'), EV),
  item('card', 'm05', '💜', N('Май · Сирень', 'May · Lilac', 'Maj · Bez', 'Mayo · Lilas', 'Maggio · Lillà'), EV),
  item('card', 'm06', '🌙', N('Июнь · Белые ночи', 'June · White nights', 'Czerwiec · Białe noce', 'Junio · Noches blancas', 'Giugno · Notti bianche'), EV),
  item('card', 'm07', '🍓', N('Июль · Земляника', 'July · Wild strawberries', 'Lipiec · Poziomki', 'Julio · Fresas silvestres', 'Luglio · Fragoline'), EV),
  item('card', 'm08', '🌠', N('Август · Звездопад', 'August · Shooting stars', 'Sierpień · Spadające gwiazdy', 'Agosto · Estrellas fugaces', 'Agosto · Stelle cadenti'), EV),
  item('card', 'm09', '🍎', N('Сентябрь · Яблоки', 'September · Apples', 'Wrzesień · Jabłka', 'Septiembre · Manzanas', 'Settembre · Mele'), EV),
  item('card', 'm10', '🍁', N('Октябрь · Листопад', 'October · Falling leaves', 'Październik · Liście', 'Octubre · Hojas caídas', 'Ottobre · Foglie'), EV),
  item('card', 'm11', '☕', N('Ноябрь · Плед и какао', 'November · Blanket and cocoa', 'Listopad · Koc i kakao', 'Noviembre · Manta y cacao', 'Novembre · Coperta e cioccolata'), EV),
  item('card', 'm12', '✨', N('Декабрь · Огоньки', 'December · Fairy lights', 'Grudzień · Światełka', 'Diciembre · Lucecitas', 'Dicembre · Lucine'), EV),
  // One atmosphere for each culture of the year (cultures.ts).
  ...CULTURES.map((c) => item('atmo', `c-${c.code}`, c.flag, c.name, EV)),
]

/* Ordinary themes and atmospheres: a character of their own. */
const CHAR: Record<string, [LookFont | undefined, LookCards | undefined, number | undefined]> = {
  paper: ['serif', 'paper', 10], mint: ['rounded', 'pill', 28], dusk: ['condensed', 'glass', 20], latte: ['classic', 'paper', 14],
  sea: ['rounded', 'glass', 26], berry: ['hand', 'pill', 26], forest: ['classic', 'outline', 16], sunrise: ['festive', undefined, 22],
  noir: ['serif', 'sharp', 4], aurora: ['condensed', 'glass', 22], cosmos: ['bold', 'glass', 18], gold: ['serif', 'outline', 12],
  snow: ['condensed', 'glass', 22], sakura: ['rounded', 'pill', 28], leaves: ['hand', 'paper', 12], fireflies: ['classic', 'glass', 20],
  valentine: ['script', 'pill', 26], newyear: ['festive', 'paper', 20], midnight: ['serif', 'glass', 22], lapland: ['rounded', 'glass', 24], starfall: ['serif', 'glass', 18],
}
for (const [k, [font, cards, radius]] of Object.entries(CHAR)) Object.assign(LOOKS[k], { font, cards, radius })

/** A calm sea: three long swells at the foot of the screen and a breath of light at the top. Nothing small and busy behind the words. */
function seaWall(sky: string, sea: string, base: string, a: number): string {
  const wave = (d: string, fill: string, o: number) => `<path d='${d}V320H0Z' fill='${fill}' fill-opacity='${o}'/>`
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 390 320' preserveAspectRatio='none'>${
    wave('M0 74C70 34 130 30 195 62C260 94 320 96 390 52', sky, a)}${wave('M0 150C60 178 130 182 200 150C270 118 330 116 390 146', sea, a)}${wave('M0 236C80 204 140 206 205 232C270 258 330 256 390 226', sky, a * 1.2)}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 100% / 100% 46% no-repeat, linear-gradient(180deg, ${mix(base, sky, a * 2.4)}, ${base} 40%)`
}

/* Ordinary themes get a quiet pattern of their own (light, dark). */
LOOKS.paper.wall = [patternWall('grid', '#8a5a3b', '#d4a373', LOOKS.paper.light[0], 0.1), patternWall('grid', mix('#8a5a3b', '#ffffff', 0.3), mix('#d4a373', '#ffffff', 0.3), LOOKS.paper.dark[0], 0.14)]
LOOKS.mint.wall = [patternWall('dots', '#0f9d76', '#5eead4', LOOKS.mint.light[0], 0.14), patternWall('dots', mix('#0f9d76', '#ffffff', 0.3), mix('#5eead4', '#ffffff', 0.3), LOOKS.mint.dark[0], 0.18000000000000002)]
LOOKS.dusk.wall = [patternWall('diag', '#5b5bd6', '#c026d3', LOOKS.dusk.light[0], 0.06), patternWall('diag', mix('#5b5bd6', '#ffffff', 0.3), mix('#c026d3', '#ffffff', 0.3), LOOKS.dusk.dark[0], 0.07)]
LOOKS.latte.wall = [patternWall('scales', '#8b5e3c', '#c8a27a', LOOKS.latte.light[0], 0.06), patternWall('scales', mix('#8b5e3c', '#ffffff', 0.3), mix('#c8a27a', '#ffffff', 0.3), LOOKS.latte.dark[0], 0.07)]
LOOKS.sea.wall = [seaWall('#0284c7', '#14b8a6', LOOKS.sea.light[0], 0.09), seaWall('#38bdf8', '#2dd4bf', LOOKS.sea.dark[0], 0.05)]
LOOKS.berry.wall = [patternWall('dots', '#be185d', '#a855f7', LOOKS.berry.light[0], 0.14), patternWall('dots', mix('#be185d', '#ffffff', 0.3), mix('#a855f7', '#ffffff', 0.3), LOOKS.berry.dark[0], 0.18000000000000002)]
LOOKS.forest.wall = [patternWall('stripes', '#2f6b3a', '#65a30d', LOOKS.forest.light[0], 0.06), patternWall('stripes', mix('#2f6b3a', '#ffffff', 0.3), mix('#65a30d', '#ffffff', 0.3), LOOKS.forest.dark[0], 0.08)]
LOOKS.newyear.wall = [patternWall('tartan', '#b3202f', '#1f7a45', LOOKS.newyear.light[0], 0.08), patternWall('tartan', '#e0566a', '#4bb57a', LOOKS.newyear.dark[0], 0.09)]
LOOKS.noir.wall = [patternWall('stripes', '#a16207', '#d4af37', LOOKS.noir.light[0], 0.08), patternWall('stripes', mix('#a16207', '#ffffff', 0.3), mix('#d4af37', '#ffffff', 0.3), LOOKS.noir.dark[0], 0.12)]

/** A colour too light for white text on it (white, cream, pale yellow). */
const light = (c: string) => { const n = parseInt(c.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 200 }

/* Each culture's atmosphere: palette from its colours, things in the air, a scene with its landmarks. */
for (const c of CULTURES) {
  const p = culturePalette(c)
  const dot = ['●', '✦', '✨'].includes(c.glyphs[0])
  LOOKS[`c-${c.code}`] = {
    light: p.light, dark: p.dark, headers: [c.a1, light(c.a2) ? mix(c.a1, '#000000', 0.3) : c.a2], wall: cultureWall(c), scene: `c-${c.code}`, decor: c.deco[0], ...cultureCharacter(c.code),
    ambient: { glyphs: c.glyphs, motion: c.motion, count: c.glyphs[0] === '●' ? 16 : 10, ...(dot ? { color: mix(c.a2, '#ffffff', 0.35), glow: c.glyphs[0] === '●' ? mix(c.a2, '#ffffff', 0.6) : undefined } : {}) },
  }
  SCENES[`c-${c.code}`] = { bg: `linear-gradient(180deg, ${mix(c.a2, '#ffffff', 0.5)}, ${mix(c.a1, '#ffffff', 0.78)})` }
}
const lands: Record<string, string> = {}
/** The landscape of a scene (SVG markup): one of ours, or a country's, put together the first time it is shown. */
export function landscape(key: string): string {
  const c = LANDS[key] ? undefined : CULTURES.find((x) => `c-${x.code}` === key)
  return LANDS[key] ?? (lands[key] ??= c ? countryLand(c.deco, c.a1, c.a2, c.glyphs[0] === '❄', mix) : '')
}
/** A culture's atmosphere (the marathon's weekly reward). */
export const isCulture = (i: Item) => i.kind === 'atmo' && i.key.startsWith('c-')

export const ITEMS: Record<string, Item> = Object.fromEntries(CATALOG.map((i) => [i.id, i]))
/** The default pick of each kind — always free. */
export const DEFAULTS: Record<Kind, string> = { theme: 'theme:classic', atmo: 'theme:classic', mascot: 'mascot:fox', scene: 'scene:none', card: 'card:plain', piggy: 'piggy:classic', flame: 'flame:classic', frame: 'frame:none', hat: 'hat:none' }
export const itemName = (i: Item, lang: Lang) => i.name[lang] ?? i.name.en
