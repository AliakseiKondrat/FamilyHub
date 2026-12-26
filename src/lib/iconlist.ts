/*
 * Every icon of the app by name: public/icons/<name>-{180,192,512}.png and a small <name>-t.jpg for the picker.
 * scripts/icons.mjs draws them, vite.config.ts writes a manifest for each, index.html knows the names too (tests/appicon.test.ts watches it).
 */
/** Little houses: the first six, each in the manner of a look. */
export const LOOK_ICONS = ['glass', 'paper', 'magazine', 'midnight', 'clay', 'nordic'] as const
export const CLAY_ICONS = ['dusk', 'winter', 'planet', 'balloon', 'mugs', 'hug'] as const
export const CRAFT_ICONS = ['globe', 'ginger', 'window', 'wax', 'gold', 'stained', 'stitch', 'origami', 'chalk', 'pixel'] as const
/** Portraits of our mascots, by the mascot's own key. */
export const PET_ICONS = ['fox', 'moonfox', 'cat', 'dog', 'rabbit', 'bear', 'panda', 'koala', 'lion', 'hedgehog', 'sloth', 'penguin', 'owl', 'parrot', 'flamingo', 'turtle', 'octopus', 'whale', 'unicorn', 'dragon', 'snowman', 'deer', 'camel', 'kangaroo', 'hamster', 'raccoon', 'axolotl'] as const
export const ICON_IDS = [...LOOK_ICONS, ...CLAY_ICONS, ...CRAFT_ICONS, ...PET_ICONS]
/** Everything but the icons of the looks: their big copies come from the network. */
export const EXTRA_ICONS = [...CLAY_ICONS, ...CRAFT_ICONS, ...PET_ICONS]
export type IconId = (typeof ICON_IDS)[number]
