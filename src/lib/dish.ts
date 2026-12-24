import { groceryEmoji } from './categories'

/** A recipe without a photo still shows what it is: the dish is guessed from its name, tags and main ingredient (RU / EN / PL / ES / IT stems). */
const DISHES: [string[], string][] = [
  [['суп', 'борщ', 'бульон', 'щи ', 'уха', 'солянк', 'soup', 'broth', 'zupa', 'rosół', 'żurek', 'sopa', 'caldo', 'zuppa', 'minestr'], '🍲'],
  [['рамен', 'удон', 'лапш', 'бульдак', 'ramen', 'udon', 'noodle', 'makaron azj', 'fideo'], '🍜'],
  [['карбонар', 'спагетти', 'паста ', 'макарон', 'лазань', 'ньокки', 'spaghetti', 'carbonara', 'pasta', 'lasagn', 'gnocchi', 'makaron', 'espagueti'], '🍝'],
  [['пицц', 'pizza', 'лангош', 'langos', 'lángos', 'хачапур'], '🍕'],
  [['кебаб', 'донер', 'шаурм', 'гирос', 'kebab', 'doner', 'döner', 'shawarma', 'gyros'], '🥙'],
  [['тако', 'буррито', 'кесадиль', 'taco', 'burrito', 'quesadilla'], '🌮'],
  [['бургер', 'burger', 'hamburg'], '🍔'],
  [['сэндвич', 'бутерброд', 'тост', 'бенедикт', 'sandwich', 'toast', 'benedict', 'kanapk', 'bocadillo'], '🥪'],
  [['суши', 'ролл', 'онигири', 'поке', 'sushi', 'onigiri', 'poke '], '🍣'],
  [['пельмен', 'вареник', 'манты', 'хинкал', 'гёдза', 'pierog', 'dumpling', 'gyoza'], '🥟'],
  [['плов', 'ризотто', 'паэль', 'рис ', 'paella', 'risotto', 'pilaf', 'ryż', 'arroz'], '🥘'],
  [['салат', 'salad', 'sałatk', 'ensalada', 'insalata'], '🥗'],
  [['сырник', 'блин', 'олад', 'панкейк', 'вафл', 'pancake', 'waffle', 'naleśnik', 'crepe', 'syrnik'], '🥞'],
  [['омлет', 'яичниц', 'шакшук', 'omelet', 'shakshuka', 'jajecznic', 'tortilla de'], '🍳'],
  [['крем-сыр', 'творож', 'сыр', 'cheese', 'ser ', 'queso', 'formaggio'], '🧀'],
  [['хлеб', 'булк', 'багет', 'фокач', 'bread', 'focaccia', 'chleb', 'bułk', 'pan '], '🍞'],
  [['торт', 'чизкейк', 'пирог', 'cake', 'cheesecake', 'tort ', 'ciasto', 'tarta', 'torta'], '🍰'],
  [['печень', 'cookie', 'ciastk', 'galleta', 'biscott'], '🍪'],
  [['мороженое', 'ice cream', 'lody', 'helado', 'gelato'], '🍨'],
  [['брауни', 'шоколад', 'brownie', 'chocol', 'czekolad'], '🍫'],
  [['десерт', 'пудинг', 'баяна', 'dessert', 'deser', 'postre', 'dolce', 'tiramis', 'тирамис'], '🍮'],
  [['креветк', 'shrimp', 'prawn', 'krewet', 'gamba', 'gamber'], '🍤'],
  [['рыб', 'лосос', 'сёмг', 'семг', 'fish', 'salmon', 'ryb', 'łoso', 'pescado', 'salmón', 'pesce'], '🐟'],
  [['куриц', 'курин', 'цыпл', 'chicken', 'kurczak', 'pollo'], '🍗'],
  [['стейк', 'мяс', 'говяд', 'свинин', 'котлет', 'steak', 'beef', 'pork', 'mięs', 'carne', 'manzo'], '🥩'],
  [['картоф', 'картош', 'фри', 'драник', 'potato', 'fries', 'ziemnia', 'patata'], '🥔'],
  [['каш', 'овсян', 'гранол', 'oat', 'granola', 'owsian', 'avena'], '🥣'],
  [['соус', 'паштет', 'хумус', 'sauce', 'hummus', 'sos ', 'salsa'], '🫙'],
  [['коктейл', 'смузи', 'лимонад', 'smoothie', 'cocktail', 'koktajl', 'batido'], '🍹'],
  [['закуск', 'snack', 'przekąsk', 'tapas'], '🍢'],
  [['завтрак', 'breakfast', 'śniadan', 'desayun'], '🥞'],
  [['выпечк', 'baking', 'wypiek'], '🥐'],
]
const look = (x: string) => { const s = ' ' + x.toLowerCase().replace(/ё/g, 'е') + ' '; return DISHES.find(([w]) => w.some((y) => s.includes(y.replace(/ё/g, 'е'))))?.[1] }

export function dishEmoji(r: { title: string; tags?: string[]; ingredients?: string[] }): string {
  return look(r.title) ?? groceryEmoji(r.title) ?? look((r.tags ?? []).join(' ')) ?? look(r.ingredients?.[0] ?? '') ?? groceryEmoji(r.ingredients?.[0] ?? '') ?? '🍽️'
}

/** A steady colour for a dish without a photo, so the cookbook does not turn into a row of equal tiles. */
export const dishHue = (id: string) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 12 * 30

/** A name nobody gave: «Видео-рецепт (Instagram)». */
export const isPlaceholder = (title: string) => /^(?:видео|video|wideo|vídeo)?[- ]?(?:рецепт|recipe|przepis|receta|ricetta)?\s*\((?:instagram|facebook|youtube|tiktok)\)$/i.test(title.trim())
