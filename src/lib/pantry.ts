import type { Grocery, Meal, Recipe, State, StockItem, Term } from '../types'
import { addDays, today } from './date'
import { plain, sameThing } from './terms'

/*
 * What is at home: our own kitchen list, kept apart from the shopping, plus (if we want it) whatever was bought in the
 * last weeks and is not used up yet. Ingredients are matched by word stems, so «200 г муки» is the «Мука» we have.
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

export interface AtHome { id: string; title: string; category: string; /** Put there by hand, or came with a purchase on this day. */ bought?: string }
type Kitchen = Pick<State, 'terms'> & Partial<Pick<State, 'stock' | 'pantry'>>
export const pantryOf = (s: Partial<Pick<State, 'pantry'>>) => ({ auto: true, days: 14, ...s.pantry })

/** Everything in the kitchen, each thing once. */
export function atHome(s: Kitchen, groceries: Grocery[], stock: StockItem[] = s.stock ?? []): AtHome[] {
  const own: AtHome[] = stock.filter((x) => !x.out).map((x) => ({ id: x.id, title: x.title, category: x.category }))
  const { auto, days } = pantryOf(s)
  if (!auto) return own
  const since = addDays(today(), -days)
  for (const g of groceries) {
    if (!g.done || (g.doneAt ?? '') < since || own.some((x) => sameThing(s.terms, x.title, g.title))) continue
    if (stock.some((x) => x.out && x.out >= g.doneAt! && sameThing(s.terms, x.title, g.title))) continue
    own.push({ id: g.id, title: g.title, category: g.category, bought: g.doneAt })
  }
  return own
}

/** We have it: into the kitchen by hand. */
export function putHome(st: State, item: StockItem) {
  st.stock = [...st.stock.filter((x) => !(sameThing(st.terms, x.title, item.title) && (x.createdBy === st.me || !x.privateTo))), item]
}
/** Used up: our own entry goes; for a purchase it is remembered that this one is gone. */
export function usedUp(st: State, x: AtHome, mark: StockItem) {
  st.stock = st.stock.filter((y) => y.id !== x.id && !(y.out && sameThing(st.terms, y.title, x.title)))
  if (x.bought) st.stock.push({ ...mark, out: x.bought })
}
/** Bought again: whatever was marked as used up counts from the start. */
export function boughtAgain(st: State, title: string) {
  if (st.stock.some((x) => x.out && sameThing(st.terms, x.title, title))) st.stock = st.stock.filter((x) => !(x.out && sameThing(st.terms, x.title, title)))
}

/** The thing itself from a line of a recipe: «200 г муки, просеять» → our own name for it, or just «Муки». */
export function coreOf(st: State, ingredient: string): string {
  const known = [...st.stock, ...st.groceries].find((x) => (!x.privateTo || x.privateTo === st.me) && x.surpriseFor !== st.me && isIngredient(st.terms, ingredient, x.title))
  return known?.title ?? (words(ingredient).join(' ') || ingredient.trim())
}

export type Has = 'home' | 'list' | 'no'
/** At home, already on the shopping list, or missing. */
export function hasAt(s: Kitchen, groceries: Grocery[], ingredient: string): Has {
  const w = words(ingredient).join(' ')
  if (ALWAYS.some((x) => w === norm(x))) return 'home'
  const home = atHome(s, groceries).filter((x) => isIngredient(s.terms, ingredient, x.title))
  if (home.some((x) => !x.bought)) return 'home'
  if (groceries.some((g) => !g.done && isIngredient(s.terms, ingredient, g.title))) return 'list'
  return home.length ? 'home' : 'no'
}

export interface Need { recipe: Recipe; missing: string[]; list: string[]; home: string[] }
export function needOf(s: Kitchen, groceries: Grocery[], recipe: Recipe): Need {
  const n: Need = { recipe, missing: [], list: [], home: [] }
  for (const x of recipe.ingredients) { const h = hasAt(s, groceries, x); (h === 'home' ? n.home : h === 'list' ? n.list : n.missing).push(x) }
  return n
}

/** What the week still needs: every ingredient of its recipes that is neither at home nor on the list, once. */
export function weekNeeds(s: Kitchen, groceries: Grocery[], recipes: Recipe[], meals: Meal[]): string[] {
  const out: string[] = []
  for (const m of meals) {
    const r = m.recipeId ? recipes.find((x) => x.id === m.recipeId) : undefined
    for (const x of r ? needOf(s, groceries, r).missing : []) if (!out.some((y) => isIngredient(s.terms, x, y))) out.push(x)
  }
  return out
}
