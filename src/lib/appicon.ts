import type { Skin } from '../types'

/*
 * The app's icon follows the look (scripts/icons.mjs draws one for each).
 *
 * What a phone allows a web app: Android's Chrome compares the manifest on launch and offers the new icon by itself.
 * iOS takes the icon once, when the app is put on the Home Screen, so there a new icon means adding it again:
 * the page opened as «?look=clay» carries that look's icon, whoever is signed in (index.html sets it before anything else).
 */
export const LOOKS_WITH_ICON: Skin[] = ['glass', 'paper', 'magazine', 'midnight', 'clay', 'nordic']
const KEY = 'familyhub:icon'
const known = (x: string | null | undefined): Skin | null => (LOOKS_WITH_ICON.includes(x as Skin) ? (x as Skin) : null)

/** The look asked for in the address: this page was opened to put its icon on the Home Screen. */
export const askedLook = (search = location.search): Skin | null => known(new URLSearchParams(search).get('look'))
export const savedLook = (): Skin => { try { return known(localStorage.getItem(KEY)) ?? 'glass' } catch { return 'glass' } }
export const iconUrl = (skin: Skin, size: 180 | 192 | 512 = 192) => `icons/${skin}-${size}.png`

const link = (rel: string, href: string) => {
  const el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (el && el.getAttribute('href') !== href) { if (rel === 'icon') el.type = 'image/png'; el.setAttribute('href', href) }
}
let now: Skin | null = null
export function applyIcon(own: Skin) {
  const skin = askedLook() ?? own
  try { localStorage.setItem(KEY, own) } catch { /* private window */ }
  if (skin === now) return
  now = skin
  link('apple-touch-icon', iconUrl(skin, 180))
  link('icon', iconUrl(skin))
  link('manifest', `./manifest-${skin}.webmanifest`)
  // The service worker shows notifications while the app is closed: this is how it knows the look.
  if ('caches' in window) void caches.open('fh-look').then((c) => c.put('./look', new Response(own))).catch(() => { /* not essential */ })
}

export type Device = 'ios' | 'android' | 'other'
export const deviceOf = (ua = navigator.userAgent, touch = navigator.maxTouchPoints): Device =>
  /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'other'
export const installed = () => matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone
/** Opens this app in Safari itself, not inside the installed one (iOS 17 and later). */
export const safariUrl = (skin: Skin) => { const u = new URL('./', location.href); u.search = `?look=${skin}`; return u.href }
