import { ITEMS, LOOKS, isCulture, type Item } from './catalog'

/*
 * Four levels of themes. A level is a promise about what is inside, never only a word on a label:
 *   common    — colours and a wallpaper;
 *   rare      — also a drawing on the couple card;
 *   epic      — also things in the air and a room for the mascot;
 *   legendary — also a sky that moves by itself.
 * Who gets a theme is a different matter (the rules in the catalogue): levels change nothing there.
 */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary'
export const RARITIES: Rarity[] = ['common', 'rare', 'epic', 'legendary']

export const isTheme = (i: Item) => i.kind === 'theme' || i.kind === 'atmo'
export function rarityOf(id: string): Rarity {
  const l = LOOKS[ITEMS[id]?.key ?? 'classic'] ?? LOOKS.classic
  return l.sky ? 'legendary' : l.ambient && l.scene ? 'epic' : l.decor ? 'rare' : 'common'
}
/** Our own themes of one level (the countries of the world are a chapter of their own). */
export const themesOf = (r: Rarity): Item[] => Object.values(ITEMS).filter((i) => isTheme(i) && !isCulture(i) && rarityOf(i.id) === r)
