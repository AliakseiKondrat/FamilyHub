import type { Lang } from '../types'
import { ART } from './art'
import { FLAMES, FRAMES, ITEMS, LOOKS, PIGGIES, isCulture, landscape, type Item, type Kind } from './catalog'
import { LIVE_CARDS } from './scenes'

/*
 * Four levels of everything in the collection. A level is a promise about what is inside, never only a word on a label.
 * Themes:
 *   common — colours and a wallpaper; rare — also a drawing on the couple card;
 *   epic — also things in the air and a room for the mascot; legendary — also a sky that moves by itself.
 * Things (mascots, hats, scenes, frames, flames, postcards, savings):
 *   common — simply drawn; rare — with details of its own; epic — it moves by itself;
 *   legendary — it moves and answers: a touch, a note opened, money saved, the day's flame lit (MAGIC below).
 * Who gets a thing is a different matter (the rules in the catalogue): levels change nothing there.
 */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary'
export const RARITIES: Rarity[] = ['common', 'rare', 'epic', 'legendary']

/** What flies out of a legendary thing when it answers. Having an entry here is what makes a thing legendary. */
export const MAGIC: Record<string, string[]> = {
  'mascot:unicorn': ['✨', '🌟', '💗', '🌈'], 'mascot:dragon': ['🔥', '✨', '💎'], 'mascot:moonfox': ['🌙', '⭐', '✨'],
  'hat:crown': ['💎', '✨', '👑'], 'hat:medal': ['⭐', '💗', '✨'], 'hat:wizard': ['🌟', '🌙', '✨'], 'hat:halo': ['✨', '🪶', '⭐'],
  'scene:fireworks': ['✨', '🎆', '🎉'], 'scene:snowglobe': ['❄️', '⭐'], 'scene:starlake': ['⭐', '✨', '🌠'],
  'frame:royal': ['👑', '✨', '💜'], 'frame:stardust': ['⭐', '✨', '🌠'], 'frame:roses': ['🌹', '🌸', '💗'],
  'flame:sun': ['☀️', '✨', '⭐'], 'flame:comet': ['☄️', '⭐', '✨'], 'flame:phoenix': ['🔥', '🪶', '✨'], 'flame:twin': ['💗', '💕'],
  'card:petals': ['🌸', '🌷', '💗'], 'card:salute': ['🎆', '✨', '🎉'],
  'piggy:hoard': ['coin', '🔥', '💎'], 'piggy:goose': ['egg', '✨'], 'piggy:chest': ['coin', '💎', 'coin'],
}
/** Creatures with something in the air around them. */
export const AURA: Record<string, string> = { parrot: '🪶', octopus: '🫧', whale: '💧', axolotl: '🫧', unicorn: '✨', dragon: '🔥', moonfox: '⭐' }
/** Hats with moving parts (drawn in wear.tsx). */
const LIVE_HATS = ['lights', 'rocket', 'rainbow', 'propeller', 'butterfly']
/** Things of a still kind that have details of their own. */
const DETAILED: Partial<Record<Kind, string[]>> = {
  mascot: ['panda', 'koala', 'owl', 'sloth', 'turtle', 'deer', 'flamingo', 'lion', 'camel', 'kangaroo', 'raccoon'],
  hat: ['santa', 'party', 'tophat', 'grad', 'headphones', 'scarf', 'sunflower', 'helmet', 'chef', 'wreath'],
  scene: ['newyear', 'beach', 'mountains', 'cafe', 'garden', 'city', 'globe', 'library'],
  frame: ['newyear', 'leaves', 'hearts', 'sakura', 'gold', 'snow', 'shells'],
  flame: ['candle', 'lantern', 'torch'],
  card: ['newyear', 'bloom', 'night', 'retro', 'watercolor', 'passport', 'lace', 'm01', 'm02', 'm03', 'm04', 'm05', 'm06', 'm07', 'm08', 'm09', 'm10', 'm11'],
  piggy: ['sleigh', 'suitcase', 'moneytree', 'safe'],
}
const live = (svg?: string) => !!svg?.includes('class="mv ')
/** Does it move by itself? Read from the drawing, so a level cannot promise what is not there. */
export function moves({ kind, key }: Item): boolean {
  switch (kind) {
    case 'mascot': return key in AURA
    case 'hat': return LIVE_HATS.includes(key) || `hat:${key}` in MAGIC
    case 'scene': return live(landscape(key))
    case 'card': return live(LIVE_CARDS[key])
    case 'piggy': return !!PIGGIES[key]?.bob || live(ART[PIGGIES[key]?.emoji])
    case 'flame': return !!FLAMES[key]?.anim || live(ART[FLAMES[key]?.glyph ?? ''])
    case 'frame': { const x = FRAMES[key]; return !!(x?.spin || x?.orbit || x?.blink) }
    default: return !!LOOKS[key]?.ambient
  }
}

export const isTheme = (i: Item) => i.kind === 'theme' || i.kind === 'atmo'
export function rarityOf(id: string): Rarity {
  const i = ITEMS[id]
  if (i && !isTheme(i)) return MAGIC[id] ? 'legendary' : moves(i) ? 'epic' : DETAILED[i.kind]?.includes(i.key) ? 'rare' : 'common'
  const l = LOOKS[i?.key ?? 'classic'] ?? LOOKS.classic
  return l.sky ? 'legendary' : l.ambient && l.scene ? 'epic' : l.decor ? 'rare' : 'common'
}
/** Our own themes of one level (the countries of the world are a chapter of their own). */
export const themesOf = (r: Rarity): Item[] => Object.values(ITEMS).filter((i) => isTheme(i) && !isCulture(i) && rarityOf(i.id) === r)

/** Where «a legendary …» takes the other gender than «a legendary theme»: the words for it are in rar.x.… */
const OTHER: Record<Lang, Kind[]> = { ru: ['mascot', 'flame'], en: [], pl: ['mascot', 'hat', 'scene', 'card', 'piggy', 'frame'], es: ['mascot', 'scene', 'card', 'piggy', 'flame'], it: ['mascot', 'scene', 'card', 'flame', 'frame'] }
export const levelKey = (r: Rarity, kind: Kind, lang: Lang, many = false) => `rar.${OTHER[lang].includes(kind) ? 'x.' : ''}${r}${many ? 's' : ''}` as const
