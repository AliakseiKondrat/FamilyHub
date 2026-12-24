/** A link typed or pasted by hand, made safe to open: «kino.pl» gets its https://, anything that isn't a web, mail or phone address is refused. */
export function safeUrl(raw?: string): string | undefined {
  const x = raw?.trim()
  if (!x) return undefined
  if (/^(https?:\/\/|mailto:|tel:)/i.test(x)) return x
  if (/^[a-z][a-z\d+.-]*:(?!\d)/i.test(x) || /\s/.test(x)) return undefined
  return /^[^/]+\.[^/]{2,}/.test(x) ? `https://${x}` : undefined
}
