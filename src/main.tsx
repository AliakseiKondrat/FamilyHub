import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { IconHint } from './screens/AppIcon'
import { applyIcon, savedLook } from './lib/appicon'
import { initSync } from './sync'
import { loadLang } from './i18n'
import { getState } from './store'
import { startFeel } from './lib/feel'
import { startRest } from './lib/rest'
import './styles.css'
import './skins.css'
import './moods.css'

// The screen-checking robot drives the app through these; the published build has no trace of them.
if (import.meta.env.DEV) void Promise.all([import('./nav'), import('./store')]).then(([n, st]) => { Object.assign(window, { __nav: n.navigate, __st: st }) })

/*
 * An installed app sleeps in memory for days and comes back as it was, so it would not notice a new version until fully closed.
 * Looking once more on every return (at most every 5 minutes, and never over something half typed) brings it at once.
 */
registerSW({
  immediate: true,
  onRegisteredSW: (_, reg) => {
    let last = Date.now()
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || !reg || Date.now() - last < 5 * 60000 || document.querySelector('.sheet, input:focus, textarea:focus')) return
      last = Date.now()
      reg.update().catch(() => { /* offline: next time */ })
    })
  },
})
applyIcon(savedLook())
initSync()
startFeel()
startRest()

// Keyboard on iOS: instead of letting Safari push the whole app up, keep it pinned and
// tell the CSS how much room the keyboard takes (--kb), so sheets shrink above it.
const vv = window.visualViewport
if (vv) {
  const onViewport = () => {
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
    document.documentElement.style.setProperty('--kb', `${Math.round(kb)}px`)
    if (window.scrollY !== 0) window.scrollTo(0, 0)
  }
  vv.addEventListener('resize', onViewport)
  vv.addEventListener('scroll', onViewport)
}

// Russian is built in; another language gets a moment to arrive, so the first screen doesn't flash in Russian.
void Promise.race([loadLang(getState().lang), new Promise((r) => setTimeout(r, 2500))]).then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
      <IconHint />
    </StrictMode>,
  ))
