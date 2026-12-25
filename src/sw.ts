/// <reference lib="webworker" />
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching'
import { clientsClaim } from 'workbox-core'

declare const self: ServiceWorkerGlobalScope

// Offline app shell.
// Shortcuts, widgets and shared links open «./?open=…»: the same page, so the address after «?» is ignored when looking in the cache.
precacheAndRoute(self.__WB_MANIFEST, { ignoreURLParametersMatching: [/.*/] })
cleanupOutdatedCaches()
self.skipWaiting()
clientsClaim()

// Push from the "push" edge function: { title, body, tag, url }.
self.addEventListener('push', (event) => {
  const data = (() => { try { return event.data?.json() ?? {} } catch { return { title: event.data?.text() } } })()
  event.waitUntil((async () => {
    // The page leaves the chosen look here (lib/appicon.ts); without it, the first icon.
    const look = await caches.open('fh-look').then((c) => c.match('./look')).then((r) => r?.text()).catch(() => undefined)
    const icon = `icons/${/^[a-z]+$/.test(look ?? '') ? look : 'glass'}-192.png`
    await self.registration.showNotification(data.title ?? 'Family Hub', {
      body: data.body ?? '',
      tag: data.tag,
      icon,
      badge: icon,
      data: { url: data.url ?? self.registration.scope },
    })
  })())
})

// Tapping a notification focuses the open app or opens it.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data?.url ?? self.registration.scope
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const open = all.find((c) => c.url.startsWith(self.registration.scope))
    if (open) { open.postMessage({ goto: url }); return open.focus() }
    return self.clients.openWindow(url)
  })())
})
