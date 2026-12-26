/*
 * How each creature lives in its room: the way it walks when nobody touches it, and the way it jumps up when somebody does.
 * The movements themselves are drawn in moods.css (.go-… for steps, .act-… for everything done on the spot).
 */
export type Step = 'trot' | 'prowl' | 'dash' | 'hop' | 'bound' | 'lumber' | 'roll' | 'waddle' | 'rock' | 'crawl' | 'plod' | 'scurry' | 'stilt' | 'jelly' | 'swim' | 'fly' | 'prance' | 'slide' | 'glide'
export type Act = '' | 'hop' | 'look' | 'tilt' | 'stretch' | 'jump' | 'spin' | 'wiggle' | 'talk'
  | 'flip' | 'puff' | 'shiver' | 'melt' | 'hide' | 'headturn' | 'roar' | 'dance' | 'soar' | 'stand' | 'tumble' | 'near' | 'bounce'

/** How long a movement lasts, ms; the rest take 900. */
export const ACT_MS: Partial<Record<Act, number>> = { flip: 850, puff: 1100, shiver: 800, melt: 1700, hide: 1600, headturn: 1500, roar: 1200, dance: 1500, soar: 1700, stand: 1300, tumble: 1000, near: 1500, bounce: 1100, talk: 1300 }

export interface Gait {
  step: Step
  /** Pixels a second and seconds for one step. */
  speed: number; beat: number
  /** Rest between walks, seconds: from, to. */
  rest: [number, number]
  /** What it does on the spot when it has nowhere to go. */
  habits: Act[]
  /** Caught on its way: how it jumps up. */
  startle: Act
  /** Petted: one of these, never the same twice in a row. */
  answers: Act[]
}
const g = (step: Step, speed: number, beat: number, rest: [number, number], startle: Act, habits: Act[], answers: Act[]): Gait => ({ step, speed, beat, rest, habits, startle, answers })

export const GAITS: Record<string, Gait> = {
  fox: g('trot', 62, 0.38, [2, 6], 'jump', ['look', 'tilt', 'stretch'], ['wiggle', 'flip', 'hop', 'tilt', 'near']),
  cat: g('prowl', 30, 1, [4, 11], 'shiver', ['stretch', 'look', 'melt'], ['melt', 'stretch', 'tilt', 'near', 'headturn']),
  dog: g('dash', 120, 0.26, [1, 4], 'bounce', ['look', 'wiggle', 'hop'], ['bounce', 'spin', 'flip', 'wiggle', 'near']),
  rabbit: g('hop', 72, 0.5, [2, 6], 'bounce', ['look', 'hop', 'shiver'], ['bounce', 'flip', 'shiver', 'tilt', 'hop']),
  bear: g('lumber', 26, 1.05, [4, 9], 'stand', ['stretch', 'look', 'tilt'], ['stand', 'near', 'wiggle', 'dance', 'melt']),
  panda: g('roll', 70, 1.5, [4, 10], 'tumble', ['melt', 'tilt', 'look'], ['tumble', 'melt', 'dance', 'near', 'wiggle']),
  penguin: g('waddle', 34, 0.56, [2, 7], 'puff', ['look', 'stretch', 'tilt'], ['hop', 'dance', 'puff', 'spin', 'tilt']),
  hedgehog: g('scurry', 56, 0.2, [3, 8], 'hide', ['look', 'shiver', 'tilt'], ['puff', 'hide', 'tumble', 'wiggle', 'near']),
  koala: g('crawl', 13, 1.5, [6, 13], 'near', ['melt', 'tilt', 'stretch'], ['near', 'melt', 'tilt', 'wiggle', 'stretch']),
  owl: g('rock', 22, 1.1, [3, 8], 'puff', ['headturn', 'tilt', 'look'], ['headturn', 'puff', 'tilt', 'soar', 'hop']),
  sloth: g('crawl', 7, 2.4, [6, 12], 'stretch', ['melt', 'tilt', 'stretch'], ['stretch', 'melt', 'tilt', 'near', 'stand']),
  turtle: g('plod', 11, 1.5, [4, 10], 'hide', ['stretch', 'look', 'tilt'], ['hide', 'stretch', 'tilt', 'near', 'spin']),
  flamingo: g('stilt', 32, 0.9, [3, 9], 'soar', ['tilt', 'stretch', 'look'], ['dance', 'spin', 'soar', 'tilt', 'stretch']),
  octopus: g('jelly', 38, 0.95, [2, 7], 'puff', ['wiggle', 'look', 'melt'], ['spin', 'melt', 'wiggle', 'puff', 'dance']),
  lion: g('lumber', 32, 0.95, [4, 10], 'roar', ['stretch', 'look', 'tilt'], ['roar', 'stand', 'near', 'melt', 'tilt']),
  unicorn: g('prance', 56, 0.55, [2, 7], 'soar', ['tilt', 'hop', 'look'], ['soar', 'spin', 'dance', 'flip', 'hop']),
  whale: g('swim', 24, 2.4, [2, 6], 'soar', ['tilt', 'stretch', 'look'], ['soar', 'tumble', 'stretch', 'near', 'tilt']),
  dragon: g('fly', 64, 1, [3, 8], 'roar', ['stretch', 'look', 'puff'], ['roar', 'flip', 'soar', 'puff', 'near']),
  parrot: g('hop', 46, 0.42, [2, 6], 'soar', ['headturn', 'tilt', 'wiggle'], ['dance', 'headturn', 'soar', 'bounce', 'wiggle']),
  camel: g('plod', 24, 1.3, [4, 10], 'stand', ['look', 'stretch', 'tilt'], ['stand', 'wiggle', 'tilt', 'near', 'headturn']),
  kangaroo: g('bound', 104, 0.72, [2, 6], 'bounce', ['look', 'hop', 'stretch'], ['bounce', 'flip', 'jump', 'dance', 'hop']),
  snowman: g('slide', 30, 0.8, [3, 8], 'shiver', ['look', 'tilt', 'wiggle'], ['spin', 'shiver', 'melt', 'bounce', 'tilt']),
  deer: g('prance', 50, 0.6, [2, 7], 'jump', ['look', 'headturn', 'tilt'], ['jump', 'wiggle', 'tilt', 'dance', 'near']),
  hamster: g('dash', 88, 0.2, [1, 5], 'shiver', ['look', 'puff', 'stretch'], ['puff', 'tumble', 'shiver', 'bounce', 'melt']),
  raccoon: g('crawl', 34, 0.7, [2, 7], 'stand', ['look', 'headturn', 'wiggle'], ['stand', 'flip', 'headturn', 'wiggle', 'near']),
  axolotl: g('swim', 34, 1.6, [2, 6], 'bounce', ['wiggle', 'tilt', 'look'], ['wiggle', 'tumble', 'soar', 'near', 'melt']),
  moonfox: g('glide', 36, 2.2, [3, 8], 'soar', ['tilt', 'look', 'stretch'], ['soar', 'spin', 'near', 'headturn', 'tilt']),
}
export const gaitOf = (kind: string): Gait => GAITS[kind] ?? GAITS.fox

/** Rooms where there is less ground to walk on: a pier, the inside of a glass ball. */
const NARROW: Record<string, number> = { 'scene:starlake': 0.22, 'scene:snowglobe': 0.5, 'scene:train': 0.75 }
export const reachOf = (scene: string) => NARROW[scene] ?? 1
