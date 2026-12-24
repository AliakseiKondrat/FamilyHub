import type { Grocery, Meal, Recipe, State, Term } from '../types'
import { addDays, today } from './date'
import { plain } from './terms'

/*
 * What is at home, without keeping a separate list: whatever was bought in the last weeks and not put back on the
 * shopping list. Ingredients are matched by word stems, so «200 г муки» is the «Мука» we bought.
 */

/** Things that are always there and never worth a trip to the shop. */
const ALWAYS = ['соль', 'вода', 'перец молотый', 'черный перец', 'кипяток', 'salt', 'water', 'black pepper', 'pepper', 'sól', 'woda', 'pieprz', 'sal', 'agua', 'pimienta', 'sale', 'acqua', 'pepe']
const UNITS = new Set(('г гр кг мл л шт штук штуки ст ч ложка ложки ложек столовая столовые столовых чайная чайные чайных стакан стакана стаканов щепотка щепотки зубчик зубчика зубчиков пучок банка банки пачка пачки упаковка вкусу по для из на и или с без мелко крупно ' +
  'g kg ml l tbsp tsp cup cups pinch clove cloves bunch can cans pack of to taste and or the a an with without fresh ' +
  'dag szt łyżka łyżki łyżek łyżeczka łyżeczki szklanka szklanki szczypta ząbek ząbki do smaku i lub z ' +
  'cucharada cucharadas cucharadita cucharaditas taza tazas pizca diente dientes al gusto de y o con sin ' +
  'cucchiaio cucchiai cucchiaino cucchiaini tazza tazze pizzico spicchio spicchi q b di e').split(' '))
const FORMS: Record<string, string> = { яиц: 'яйц', яйцо: 'яйц', яйца: 'яйц', лука: 'лук', eggs: 'egg', jajek: 'jaj', jajka: 'jaj', jajko: 'jaj', huevos: 'huevo', uova: 'uov', uovo: 'uov' }

const norm = (x: string) => x.toLowerCase().replace(/ё/g, 'е')
/** The words that matter: no amounts, units or what is in brackets and after a comma. */
function words(x: string) {
  const head = norm(x).replace(/\([^)]*\)/g, ' ').split(/[,;]/)[0]
  const all = (head.match(/\p{L}+/gu) ?? []).filter((w) => !UNITS.has(w) && w.length > 1)
  return all.length ? all : (norm(x).match(/\p{L}{2,}/gu) ?? [])
}
/** The part of a word that stays the same in its forms: «мука» and «муки», «помидоры» and «помидоров». */
const stem = (w: string) => FORMS[w] ?? w.slice(0, w.length <= 3 ? w.length : w.length <= 5 ? w.length - 1 : Math.max(4, w.length - 2))
const alike = (a: string, b: string) => { const x = stem(a), y = stem(b); return (b.startsWith(x) || a.startsWith(y) || x === y) && Math.abs(a.length - b.length) <= (Math.min(a.length, b.length) <= 4 ? 2 : 4) }

/** Is the ingredient the thing called `title` on our list? */
export function isIngredient(terms: Term[], ingredient: string, title: string) {
  const a = words(plain(terms, ingredient)), b = words(plain(terms, title))
  if (!a.length || !b.length) return false
  return b.every((w) => a.some((x) => alike(w, x))) || a.every((w) => b.some((x) => alike(w, x)))
}

export type Has = 'home' | 'list' | 'no'
/** At home, already on the shopping list, or missing. */
export function hasAt(s: Pick<State, 'terms'>, groceries: Grocery[], ingredient: string, days = 14): Has {
  const w = words(ingredient).join(' ')
  if (ALWAYS.some((x) => w === norm(x))) return 'home'
  const same = groceries.filter((g) => isIngredient(s.terms, ingredient, g.title))
  if (same.some((g) => !g.done)) return 'list'
  const since = addDays(today(), -days)
  return same.some((g) => g.done && (g.doneAt ?? '') >= since) ? 'home' : 'no'
}

export interface Need { recipe: Recipe; missing: string[]; list: string[]; home: string[] }
export function needOf(s: Pick<State, 'terms'>, groceries: Grocery[], recipe: Recipe): Need {
  const n: Need = { recipe, missing: [], list: [], home: [] }
  for (const x of recipe.ingredients) { const h = hasAt(s, groceries, x); (h === 'home' ? n.home : h === 'list' ? n.list : n.missing).push(x) }
  return n
}

/** What the week still needs: every ingredient of its recipes that is neither at home nor on the list, once. */
export function weekNeeds(s: Pick<State, 'terms'>, groceries: Grocery[], recipes: Recipe[], meals: Meal[]): string[] {
  const out: string[] = []
  for (const m of meals) {
    const r = m.recipeId ? recipes.find((x) => x.id === m.recipeId) : undefined
    for (const x of r ? needOf(s, groceries, r).missing : []) if (!out.some((y) => isIngredient(s.terms, x, y))) out.push(x)
  }
  return out
}
