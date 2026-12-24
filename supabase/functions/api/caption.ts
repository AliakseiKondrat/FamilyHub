/*
 * What a video or a page says about itself, put into words worth keeping: a short name instead of the whole
 * Instagram post, and the ingredients and steps when the author wrote them down. Used by the server and by the app.
 */
const NAMED: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', deg: '°', frac12: '½', frac14: '¼', frac34: '¾', eacute: 'é', ouml: 'ö', uuml: 'ü', auml: 'ä', szlig: 'ß' }
/** Every HTML entity: &amp;, &#39;, &#x432;. */
export const decodeEntities = (s: string) => s.replace(/&(?:#x([\da-f]{1,6})|#(\d{1,7})|(\w{2,8}));/gi, (all, hex, dec, name) => {
  if (name) return NAMED[name] ?? NAMED[name.toLowerCase()] ?? all
  const n = parseInt(hex ?? dec, hex ? 16 : 10)
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
})

export interface Caption { title?: string; /** The name reads like a name: short, whole, not a hello to somebody. */ sure?: boolean; ingredients: string[]; steps: string[]; author?: string }

const NEED = /^(?:итак\W+)?(?:что нужно|нам понадоб|вам понадоб|понадоб|ингредиент|інгредієнт|состав|рецепт\s*:|składnik|potrzebuj|ingredien|zutaten|rezept\s*:|recipe\s*:|receta\s*:|you(?:'|’)?ll need|what you need|necesit|secret sauce|соус\s*:|sauce\s*:|au(?:ß|ss)erdem|для )/i
const HOW = /^(?:приготовлен|способ|как готов|готовим|шаги|инструкц|приготуван|method|instruction|direction|steps|how to|preparation|zubereitung|przygotowan|sposób|preparaci|elaboraci|procediment|preparazione)/i
const STOP = /^(?:nährwert|кбжу|калори|kcal|calori|nutrition|macros|wartości|подпис|сохран|follow|save this|enjoy|приятного|bon app|smacznego|#)/i
const BULLET = /^\s*(?:[-–—•●▪◦*·✔✅☑]|\p{Extended_Pictographic}\ufe0f?|\d{1,2}[.)]\s)\s*/u

const plain = (x: string) => x.replace(/[\u200b-\u200f\u2028\u2029\u2800\ufeff]/g, ' ').replace(/\p{Extended_Pictographic}|\p{Emoji_Modifier}|[\ufe0f\u200d]/gu, ' ').replace(/[#@][\p{L}\p{N}_.]+/gu, ' ').replace(/\s+/g, ' ').trim()
const calm = (x: string) => (x.length > 6 && x === x.toUpperCase() && x !== x.toLowerCase() ? x[0] + x.slice(1).toLowerCase() : x)
const trim = (x: string) => x.replace(/^[\s"“”«»'.,:;!?|–—-]+|[\s"“”«',:;|–—-]+$/g, '')

function nameOf(line: string): string {
  let x = plain(line)
  // «Kebab at home - easier than it looks»: the name is before the dash; else the first sentence.
  const dash = x.split(/\s[-–—|]\s/)[0]
  if (dash.length >= 6 && dash.length < x.length) x = dash
  const first = x.match(/^.{12,}?[.!?](?=\s|$)/)?.[0]
  if (first) x = first
  x = trim(x).replace(/[.!?]+$/, '')
  if (x.length > 60) x = x.slice(0, 60).replace(/\s+\S*$/, '').replace(/[\s,;:–-]+$/, '') + '…'
  return calm(x)
}

/** A post squeezed into one line: its headings and bullets are still there to split on. */
function unfold(x: string): string {
  let s = x.replace(/\s+((?:ингредиенты|приготовление|способ приготовления|ingredients|method|instructions|directions|zutaten|zubereitung|składniki|przygotowanie|ingredientes|preparación|ingredienti|preparazione)\s*:?)(?=\s)/giu, '\n$1\n')
    .replace(/\s+(\p{Lu}[\p{Lu} ]{4,}:)/gu, '\n$1\n').replace(/([^\s:]*(?:понадобится|понадобятся|potrzebujesz|you.ll need)\s*:)/giu, '$1\n').replace(/\s+(#[\p{L}\p{N}_]+)/u, '\n$1')
  // The mark repeated most often is the bullet of the list.
  const marks = new Map<string, number>()
  for (const [, m] of s.matchAll(/(?:^|\s)([•●▪◦]|[-–*]|\p{Extended_Pictographic}\ufe0f?)(?=\s)/gu)) marks.set(m, (marks.get(m) ?? 0) + 1)
  const [mark, n] = [...marks].sort((a, b) => b[1] - a[1])[0] ?? ['', 0]
  if (n < 2 && !/[•●▪◦]/.test(mark)) return s
  const parts = s.split(mark)
  // After the last thing on the list the story goes on: it starts with a new sentence.
  const last = parts.length - 1
  if (parts[last].split('\n')[0].length > 60) parts[last] = parts[last].replace(/([\p{L})])\s+(?=1[.)]\s*\p{Lu})/u, '$1\n').replace(/([\p{Ll}\d)])\s+(?=\p{Lu}\p{Ll}+\s)/u, '$1\n')
  return parts.map((p, i) => (i ? `\n${mark} ${p.trim()}` : p)).join('')
}

export function readCaption(raw: string): Caption {
  let s = decodeEntities(raw).replace(/\r/g, '')
  // Facebook puts the counters first: «11 M views · 1 M reactions | …».
  const counted = s
  s = s.replace(/^[^|\n]{0,90}(?:просмотр|реакц|views|reaction|wyświetle|reakcj|visualiz|reproducc|visualizzaz|reazion)[^|\n]{0,60}\|\s*/i, '')
    .replace(/\s*\|\s*Facebook\s*$/i, '').replace(/\s+on Reels\b.*$/i, '')
  let author: string | undefined
  if (s !== counted) s = s.replace(/\s*\|\s*([^|\n]{2,40})$/, (_, who) => { author = trim(who); return '' })
  const ig = s.match(/^([\s\S]{0,160}?)\s+(?:в|on|na|en|su|auf|di)\s+Instagram\s*:\s*["“«]?([\s\S]*)$/i)
  if (ig) { author = trim(plain(ig[1])) || undefined; s = ig[2].replace(/["”»]\s*$/, '') }
  if (!s.includes('\n')) s = unfold(s)
  const lines = s.split(/\n|\u2028/).map((x) => x.trim())
  const ingredients: string[] = [], steps: string[] = []
  let mode: 'intro' | 'need' | 'how' | 'end' = 'intro', title: string | undefined, before: string | undefined, sure = false, gap = 0
  for (const line of lines) {
    const text = trim(plain(line.replace(BULLET, '')))
    if (!text) { gap++; if (/^#/.test(line)) mode = 'end'; continue }
    if (STOP.test(text) || /^#/.test(line)) { if (mode !== 'intro') mode = 'end'; gap = 0; continue }
    if (HOW.test(text) && text.length < 60) { mode = 'how'; gap = 0; continue }
    if (NEED.test(/:\s*$/.test(line) ? text + ':' : text) && (text.length < 45 || /:\s*$/.test(line))) {
      // The line right above the list is usually the name of the dish.
      if (mode === 'intro' && before && before.length <= 48 && !/[.!?,]$/.test(before)) { title = nameOf(before); sure = true }
      mode = 'need'; gap = 0; continue
    }
    if (mode === 'intro') {
      if (BULLET.test(line) && /^\s*[-–—•●▪◦*·\d]/.test(line)) continue
      before = plain(line)
      if (!title) { title = nameOf(line) || undefined; sure = !!title && title.length <= 60 && !title.endsWith('…') && !/@/.test(line) }
    }
    else if (mode === 'need') {
      const listed = BULLET.test(line)
      if (/:\s*$/.test(line)) {
        // «cucumber for the sauce:» in a squeezed post: the thing stays, the heading goes.
        const thing = listed && text.match(/^(.+?)\s+(?:для|for|do|für|para|per)\s+(?:the\s+)?\S+$/i)?.[1]
        if (thing) ingredients.push(thing)
        gap = 0; continue
      }
      if ((gap && !listed && ingredients.length && text.length > 45) || text.length > 110) { mode = ingredients.length ? 'how' : 'end'; if (mode === 'how') steps.push(text); continue }
      ingredients.push(text)
    } else if (mode === 'how') steps.push(text)
    gap = 0
  }
  // A long talk after the list is not a recipe step by step; keep steps only when there are a few of them.
  return { title: title && calm(trim(title)), sure: sure || undefined, ingredients: ingredients.length > 1 ? ingredients.slice(0, 40) : [], steps: steps.filter((x) => x.length > 3).slice(0, 30), author }
}

/** A name that is really a whole post, or has code in it: needs to be read again. */
export const isPost = (title: string) => /&(?:#x?[\da-f]+|\w+);|\bInstagram\s*:/i.test(title) || title.length > 140
