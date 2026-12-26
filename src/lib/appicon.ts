import type { Design } from '../types'
import { ICON_IDS, type IconId } from './iconlist'

/*
 * The app's icon: chosen by hand, or else the one that goes with the look (scripts/icons.mjs draws them all).
 *
 * What a phone allows a web app: Android's Chrome compares the manifest on launch and offers the new icon by itself.
 * iOS takes the icon once, when the app is put on the Home Screen, so there a new icon means adding it again:
 * the page opened as «?look=clay» carries that icon, whoever is signed in (index.html sets it before anything else).
 */
const KEY = 'familyhub:icon'
const known = (x: string | null | undefined): IconId | null => (ICON_IDS.includes(x as IconId) ? (x as IconId) : null)
export const iconOf = (d: Pick<Design, 'icon' | 'skin'>): IconId => known(d.icon) ?? d.skin ?? 'glass'

/** The icon asked for in the address: this page was opened to put its icon on the Home Screen. */
export const askedLook = (search = location.search): IconId | null => known(new URLSearchParams(search).get('look'))
export const savedLook = (): IconId => { try { return known(localStorage.getItem(KEY)) ?? 'glass' } catch { return 'glass' } }
export const iconUrl = (icon: IconId, size: 180 | 192 | 512 = 192) => `icons/${icon}-${size}.png`
/** The small copy: always on the device, also without a connection. */
export const iconThumb = (icon: IconId) => `icons/${icon}-t.jpg`

const link = (rel: string, href: string) => {
  const el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (el && el.getAttribute('href') !== href) { if (rel === 'icon') el.type = 'image/png'; el.setAttribute('href', href) }
}
let now: IconId | null = null
export function applyIcon(own: IconId) {
  const icon = askedLook() ?? own
  try { localStorage.setItem(KEY, own) } catch { /* private window */ }
  if (icon === now) return
  now = icon
  link('apple-touch-icon', iconUrl(icon, 180))
  link('icon', iconUrl(icon))
  link('manifest', `./manifest-${icon}.webmanifest`)
  // The service worker shows notifications while the app is closed: this is how it knows the icon.
  if ('caches' in window) void caches.open('fh-look').then((c) => c.put('./look', new Response(own))).catch(() => { /* not essential */ })
}

export type Device = 'ios' | 'android' | 'other'
export const deviceOf = (ua = navigator.userAgent, touch = navigator.maxTouchPoints): Device =>
  /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'other'
export const installed = () => matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone
/** Opens this app in Safari itself, not inside the installed one (iOS 17 and later). */
export const safariUrl = (icon: IconId) => { const u = new URL('./', location.href); u.search = `?look=${icon}`; return u.href }
