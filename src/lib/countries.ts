import type { Lang } from '../types'

/** Country of a trip by its name or a well-known city, in any of the app's languages; the browser knows the names. */
const CODES = ('AD AE AL AM AR AT AU AZ BA BE BG BO BR BY CA CH CL CN CO CR CU CY CZ DE DK DO DZ EC EE EG ES ET FI FJ FR GB GE GR GT HK HR HU ID IE IL IN IR IS IT JM JO JP KE KG KH KR KZ LA LB LI LK LT LU LV MA MC MD ME MG MK MM MN MT MU MV MX MY NA NL NO NP NZ OM PA PE PH PL PT PY QA RO RS RU SA SC SE SG SI SK SM TH TN TR TW TZ UA US UY UZ VE VN ZA').split(' ')
const LANGS: Lang[] = ['ru', 'en', 'pl', 'es', 'it']
/** Stems of cities people name a trip after. */
const CITIES: Record<string, string> = {
  барселон: 'ES', barcelon: 'ES', мадрид: 'ES', madr: 'ES', валенси: 'ES', valenc: 'ES', севиль: 'ES', sevil: 'ES', малаг: 'ES', malag: 'ES', тенериф: 'ES', tenerif: 'ES', майорк: 'ES', mallorc: 'ES', majork: 'ES', канар: 'ES', canar: 'ES',
  осло: 'NO', oslo: 'NO', берген: 'NO', bergen: 'NO', тромс: 'NO', troms: 'NO', париж: 'FR', paris: 'FR', paryż: 'FR', parigi: 'FR', ницц: 'FR', лион: 'FR',
  рим: 'IT', rome: 'IT', roma: 'IT', rzym: 'IT', милан: 'IT', milan: 'IT', mediolan: 'IT', венеци: 'IT', venice: 'IT', venez: 'IT', неапол: 'IT', napoli: 'IT', флоренц: 'IT', сицили: 'IT', sicil: 'IT',
  лондон: 'GB', london: 'GB', londra: 'GB', londres: 'GB', берлин: 'DE', berlin: 'DE', мюнхен: 'DE', munich: 'DE', гамбург: 'DE', амстердам: 'NL', amsterdam: 'NL', прага: 'CZ', прагу: 'CZ', prague: 'CZ', praga: 'CZ', вена: 'AT', вену: 'AT', vienna: 'AT', wien: 'AT', wiedeń: 'AT', viena: 'AT',
  варшав: 'PL', warsaw: 'PL', warszaw: 'PL', краков: 'PL', krak: 'PL', гданьск: 'PL', gdań: 'PL', закопан: 'PL', zakopane: 'PL', вроцлав: 'PL', wroc: 'PL', лиссабон: 'PT', lisb: 'PT', lizbon: 'PT', порто: 'PT', афин: 'GR', athens: 'GR', крит: 'GR',
  стамбул: 'TR', istanbul: 'TR', stambuł: 'TR', анталь: 'TR', токио: 'JP', tokyo: 'JP', tokio: 'JP', киото: 'JP', дубай: 'AE', dubai: 'AE', dubaj: 'AE', бали: 'ID', bali: 'ID', пхукет: 'TH', phuket: 'TH', бангкок: 'TH', копенгаген: 'DK', copenhag: 'DK', kopenhag: 'DK', стокгольм: 'SE', stockholm: 'SE', sztokholm: 'SE', хельсинки: 'FI', helsinki: 'FI',
  рейкьявик: 'IS', reykjav: 'IS', будапешт: 'HU', budapest: 'HU', тбилиси: 'GE', батуми: 'GE', ереван: 'AM', минск: 'BY', minsk: 'BY', вильнюс: 'LT', vilnius: 'LT', рига: 'LV', ригу: 'LV', riga: 'LV', таллин: 'EE', tallinn: 'EE', дублин: 'IE', dublin: 'IE', мальт: 'MT', malta: 'MT', 'нью-йорк': 'US', 'new york': 'US', 'nowy jork': 'US', 'nueva york': 'US',
}
const norm = (x: string) => x.toLowerCase().replace(/ё/g, 'е').trim()
let names: [string, string][] | null = null
const all = () => names ??= LANGS.flatMap((l) => { const d = new Intl.DisplayNames([l], { type: 'region' }); return CODES.map((c) => [norm(d.of(c) ?? c), c] as [string, string]) }).filter(([n]) => n.length > 3)

export function countryOf(...texts: (string | undefined)[]): string | undefined {
  const text = ` ${texts.filter(Boolean).map((x) => norm(x!)).join(' ')} `
  if (!text.trim()) return undefined
  // The longest name wins, and only at the start of a word: «Оман» is not in «Роман».
  const at = (n: string) => { const i = text.indexOf(n); return i > 0 && !/\p{L}/u.test(text[i - 1]) }
  const byName = all().filter(([n]) => at(n.length > 5 ? n.slice(0, -1) : n)).sort((a, b) => b[0].length - a[0].length)[0]
  if (byName) return byName[1]
  return Object.entries(CITIES).filter(([n]) => at(n)).sort((a, b) => b[0].length - a[0].length)[0]?.[1]
}
export const flagOf = (code: string) => String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
export const countryName = (code: string, lang: Lang) => new Intl.DisplayNames([lang], { type: 'region' }).of(code) ?? code
