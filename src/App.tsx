import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { G, ModIcon } from './icons'
import { getState, update, useApp } from './store'
import { moduleLabel, useT } from './i18n'
import { consumeSkipLeave, setWideNav, useNav, type Route, type Tab } from './nav'
import { liveModule, moduleOrder } from './defaults'
import { Icon, Section, Sheet, TextRow, haptic, toast } from './ui'
import { accentColors, applyDesign, paintStatus } from './theme'
import { iconOf, iconThumb } from './lib/appicon'
import type { ModuleId } from './types'
import Today from './screens/Today'
import Groceries from './screens/Groceries'
import Tasks from './screens/Tasks'
import Calendar from './screens/Calendar'
import Budget, { bookRecurring } from './screens/Budget'
import Watch from './screens/Watch'
import Music, { MiniPlayer } from './screens/Music'
import Recipes, { cleanRecipeNames } from './screens/Recipes'
import Pet from './screens/Pet'
import Later from './screens/Later'
import Lists from './screens/Lists'
import Places from './screens/Places'
import Travel, { TripDays, TripDetail } from './screens/Travel'
import Cycle from './screens/Cycle'
import Wishlist from './screens/Wishlist'
import Us, { Celebration, useLevelUp } from './screens/Us'
import Couple from './screens/Couple'
import More from './screens/More'
import Settings from './screens/Settings'
import Login from './screens/Login'
import Search from './screens/Search'
import AddHost from './screens/AddMenu'
import { ShareSheet, takeLaunchParams, type Shared } from './screens/Share'
import { getHousehold, useSync } from './sync'
import Tour, { guideKeyOf, tourBus } from './screens/Tour'
import { SYNC_ENABLED } from './config'
import { takeInviteParams } from './screens/Pairing'
import { inTelegram, loadTelegram, paintTelegram, telegramBack, telegramLink } from './lib/telegram'
import { useDevice } from './lib/platform'
import { ms } from './lib/feel'
import { JoyPeek } from './screens/Voice'

// ?join=CODE and ?ref=hN must survive the sign-up round trip.
takeInviteParams()
import { GiftNotice, TryOnBar } from './screens/Collection'
import { UnlockBanner } from './screens/Progress'
import { activeLook, useServerUnlocks, useTryOn } from './lib/unlocks'


function moduleScreen(id: ModuleId, back: boolean): ReactNode {
  switch (id) {
    case 'today': return <Today back={back} />
    case 'groceries': return <Groceries back={back} />
    case 'tasks': return <Tasks back={back} />
    case 'calendar': return <Calendar back={back} />
    case 'budget': return <Budget back={back} />
    case 'watch': return <Watch back={back} />
    case 'music': return <Music back={back} />
    case 'recipes': return <Recipes back={back} />
    case 'pet': return <Pet back={back} />
    case 'inbox': return <Later back={back} />
    case 'lists': return <Lists back={back} />
    case 'dates': return <Places back={back} />
    case 'travel': return <Travel back={back} />
    case 'cycle': return <Cycle back={back} />
    case 'wishlist': return <Wishlist back={back} />
    case 'us': return <Us back={back} />
    case 'couple': return <Couple back={back} />
  }
}

function routeScreen(r: Route): ReactNode {
  if ('mod' in r) return moduleScreen(r.mod, true)
  if ('trip' in r) return r.day ? <TripDays key={r.day} id={r.trip} day={r.day} /> : <TripDetail id={r.trip} />
  if ('search' in r) return <Search from={r.from} />
  return <Settings page={r.settings} />
}

function useResolvedTheme(theme: 'auto' | 'light' | 'dark') {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const [sysDark, setSysDark] = useState(mq.matches)
  useEffect(() => {
    const on = (e: MediaQueryListEvent) => setSysDark(e.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [mq])
  return theme === 'auto' ? (sysDark ? 'dark' : 'light') : theme
}

function useWidth() {
  const [w, setW] = useState(window.innerWidth)
  useEffect(() => {
    const on = () => setW(window.innerWidth)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return w
}

/** iPad / Mac: every section in a glass sidebar instead of the tab bar. */
function Sidebar() {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  // Settings and search open over a section: only the one on top is lit.
  const over = nav.stack.some((r) => 'search' in r || 'settings' in r)
  const mods = moduleOrder(s)
    .filter((m) => (!s.modules[m]?.hidden || s.prefs.tabs.includes(m)) && (m !== 'cycle' || s.me === 'j'))
  return (
    <aside className="sidebar lg">
      <div className="sb-head">
        <img className="sb-logo" src={iconThumb(iconOf(s.design))} alt="" />
        <div><b>Family Hub</b><span>{s.users[s.me].emoji} {s.users[s.me].name}</span></div>
      </div>
      <button title={t('search')} className={'sb-item' + (nav.stack.some((r) => 'search' in r) ? ' on' : '')} onClick={() => { const top = nav.stack[nav.stack.length - 1]; nav.search(!top ? nav.tab : 'mod' in top ? top.mod : undefined) }} style={{ marginBottom: 8 }}>
        <span className="sb-ico" style={{ background: 'var(--fill2)' }}><Icon name="search" style={{ width: 16, height: 16 }} /></span><span>{t('search')}</span>
      </button>
      <div className="sb-list">
        {mods.map((m, i) => {
          const l = moduleLabel(s, m)
          const [c1, c2] = accentColors(m, s)
          return (
            <button key={m} title={l.title} className={'sb-item' + (nav.tab === m && !over ? ' on' : '') + (!s.prefs.order?.length && i === s.prefs.tabs.length - 1 ? ' sep' : '')}
              onClick={() => (nav.tab === m && nav.stack.length ? history.go(-nav.stack.length) : nav.setTab(m))}>
              <span className="sb-ico" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}><ModIcon id={m} /></span>
              <span>{l.title}</span>
            </button>
          )
        })}
      </div>
      <button title={t('settings')} className={'sb-item' + (nav.stack.some((r) => 'settings' in r) ? ' on' : '')} onClick={() => nav.settings()}>
        <span className="sb-ico" style={{ background: 'linear-gradient(135deg, #3f3f46, #71717a)' }}><G e="⚙️" /></span><span>{t('settings')}</span>
      </button>
    </aside>
  )
}

/** First sign-in of a new couple: ask my name (the starting data has none; our own couple's names are real). */
function NameSheet() {
  const s = useApp()
  const t = useT()
  const sync = useSync()
  const mine = s.users[s.me]
  const stale = !mine.name.trim() || (getHousehold() !== 'h1' && (mine.name === 'Лёша' || mine.name === 'Юля'))
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState(mine.emoji)
  const [closed, setClosed] = useState(false)
  if (!SYNC_ENABLED || sync.status !== 'ready' || !stale || closed) return null
  const save = () => update((st) => { st.users = { ...st.users, [st.me]: { ...st.users[st.me], name: name.trim(), emoji } } })
  return (
    <Sheet title={t('name.title')} onClose={() => setClosed(true)} onDone={save} doneDisabled={!name.trim()}>
      <Section footer={t('name.hint')}>
        <TextRow value={name} onChange={setName} placeholder={t('name.placeholder')} autoFocus />
      </Section>
      <div className="chips-wrap" style={{ paddingTop: 0 }}>
        {['🙂', '😊', '🧔', '👩', '👨', '👱‍♀️', '🧑', '🦊', '🐻', '🐱', '🌸', '☀️'].map((e) => (
          <button key={e} className={'chip' + (emoji === e ? ' on' : '')} onClick={() => setEmoji(e)}>{e}</button>
        ))}
      </div>
    </Sheet>
  )
}

/** Keeps the popped screen mounted for its slide-out animation. */
function useLeaving(stack: Route[], tab: Tab) {
  const prev = useRef({ stack, tab })
  const [leaving, setLeaving] = useState<Route | null>(null)
  useLayoutEffect(() => {
    const was = prev.current
    prev.current = { stack, tab }
    if (was.stack === stack && was.tab === tab) return
    // Another section or another page on top: what was on its way out is gone at once, two pages never move together.
    if (was.tab !== tab || stack.length >= was.stack.length || consumeSkipLeave()) { setLeaving(null); return }
    setLeaving(was.stack[was.stack.length - 1])
    const id = setTimeout(() => setLeaving(null), ms(320))
    return () => clearTimeout(id)
  }, [stack, tab])
  return leaving
}

export default function App() {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const sync = useSync()
  const celebration = useLevelUp()
  const [tour, setTour] = useState(false)
  // Everyone (our own couple too) gets the walkthrough once after signing in; Settings can replay it.
  useEffect(() => {
    if (sync.status !== 'ready') return
    const hh = getHousehold()
    if (new URLSearchParams(location.search).has('tour') || (SYNC_ENABLED && hh && !s.prefs.tourDone)) setTour(true)
  }, [sync.status]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const on = () => setTour(true); tourBus.addEventListener('open', on); return () => tourBus.removeEventListener('open', on) }, [])
  // A screen's own tips: on its first visit after the big tour (switchable in Settings → Help), or replayed from there.
  const [guide, setGuide] = useState<string | null>(null)
  useEffect(() => { const on = (e: Event) => setGuide((e as CustomEvent<string>).detail); tourBus.addEventListener('guide', on); return () => tourBus.removeEventListener('guide', on) }, [])
  const guideKey = guideKeyOf(nav)
  useEffect(() => {
    if (guide && guideKey !== guide) { setGuide(null); return }
    if (!guideKey || tour || guide) return
    const p = getState().prefs
    const force = new URLSearchParams(location.search).has('guides')
    if (p.guides === false || (!p.tourDone && !force) || (p.guidesSeen ?? []).includes(guideKey)) return
    const id = setTimeout(() => setGuide(guideKey), 900)
    return () => clearTimeout(id)
  }, [guideKey, tour, guide])
  // «Midnight» only exists in the dark.
  const theme = useResolvedTheme(s.design.skin === 'midnight' ? 'dark' : s.theme)
  const leaving = useLeaving(nav.stack, nav.tab)
  const [squish, setSquish] = useState(0)
  const barRef = useRef<HTMLElement>(null)
  const lensRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; moved: boolean } | null>(null)
  const swallowClick = useRef(false)
  const [shared, setShared] = useState<Shared | null>(null)

  const width = useWidth()
  const device = useDevice()
  // An iPad or a computer gets the sidebar a bit earlier (iPad portrait); a phone only on a very wide screen.
  const wide = s.prefs.layout === 'wide' || (s.prefs.layout === 'auto' && (width >= 900 || (device !== 'ios' && device !== 'android' && width >= 700)))
  setWideNav(wide)
  useEffect(() => { document.documentElement.dataset.layout = wide ? 'wide' : 'phone' }, [wide])
  useEffect(() => { document.documentElement.dataset.device = device }, [device])
  // Leaving the wide layout while on a section that isn't in the tab bar: fall back to "More".
  useEffect(() => { if (!wide && nav.tab !== 'more' && !s.prefs.tabs.includes(nav.tab)) nav.setTab('more') }, [wide]) // eslint-disable-line react-hooks/exhaustive-deps
  // The look also changes when the server's unlocks arrive or a theme is being tried on.
  const unlocks = useServerUnlocks()
  const trying = useTryOn()
  const look = activeLook(s)
  useEffect(() => {
    applyDesign(s, theme)
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
    paintTelegram(bg)
    paintStatus()
    // Not on every change of the data: the look touches <html>, and then the styles of the whole page are counted anew.
  }, [s.design, look, s.lang, theme, unlocks, trying]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(paintStatus, [nav.stack.length, nav.tab])
  // Inside Telegram: its back button mirrors our screen stack, and the bot learns who's signed in.
  useEffect(() => { telegramBack(nav.stack.length > 0) }, [nav.stack.length])
  useEffect(() => { if (inTelegram()) loadTelegram() }, [])
  useEffect(() => { if (sync.status === 'ready' && inTelegram()) telegramLink() }, [sync.status])
  // Book this month's recurring payments once the data is ready.
  useEffect(() => { if (sync.status === 'ready') bookRecurring() }, [sync.status])
  useEffect(() => { cleanRecipeNames() }, [s.recipes])
  // Back from Google sign-in (?google=ok|error): say how it went and tidy the address.
  useEffect(() => {
    const g = new URLSearchParams(location.search).get('google')
    if (!g || sync.status !== 'ready') return
    toast(g === 'ok' ? t('gOk') : t('gFail'))
    history.replaceState(history.state, '', location.pathname)
    nav.settings('google')
  }, [sync.status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Opened from an icon shortcut (?open=groceries) or from Android's Share menu (?url=…&text=…).
  useEffect(() => {
    if (sync.status !== 'ready') return
    const p = takeLaunchParams()
    if (p.open) nav.open(p.open)
    if (p.shared) setShared(p.shared)
  }, [sync.status]) // eslint-disable-line react-hooks/exhaustive-deps

  // A notification was tapped while the app was already open: the service worker says where to go.
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (typeof e.data?.goto !== 'string') return
      try { const m = liveModule(new URL(e.data.goto, location.href).searchParams.get('open')); if (m) nav.open(m) } catch { /* not an address */ }
    }
    navigator.serviceWorker?.addEventListener('message', on)
    return () => navigator.serviceWorker?.removeEventListener('message', on)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (sync.status === 'loading') return <div className="loading"><G e="❤️" /></div>
  if (sync.status !== 'ready') return <Login />

  const tabs: { id: Tab; icon: ReactNode; label: string }[] = [
    ...s.prefs.tabs.map((id) => {
      return { id: id as Tab, icon: <ModIcon id={id} />, label: moduleLabel(s, id).title }
    }),
    { id: 'more', icon: <Icon name="grid" />, label: t('more') },
  ]
  const active = tabs.findIndex((tb) => tb.id === nav.tab)
  const go = (id: Tab) => {
    if (nav.tab === id && nav.stack.length) history.go(-nav.stack.length)
    else if (nav.tab !== id) { setSquish((n) => n + 1); nav.setTab(id); haptic('select') }
  }

  // Slide a finger along the bar: the lens follows and the nearest tab opens on release.
  const tabAt = (clientX: number) => {
    const r = barRef.current!.getBoundingClientRect()
    return Math.max(0, Math.min(tabs.length - 1, Math.floor(((clientX - r.left - 4) / (r.width - 8)) * tabs.length)))
  }
  const restLens = () => {
    drag.current = null
    const l = lensRef.current
    if (l) { l.style.transition = ''; l.style.transform = `translateX(${Math.max(0, active) * 100}%)` }
  }
  const onBarDown = (e: React.PointerEvent) => { swallowClick.current = false; if (s.prefs.swipeTabs) drag.current = { x: e.clientX, moved: false } }
  const onBarMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || !lensRef.current || !barRef.current) return
    if (!d.moved && Math.abs(e.clientX - d.x) < 10) return
    if (!d.moved) { d.moved = true; try { barRef.current.setPointerCapture(e.pointerId) } catch { /* the finger is already gone */ } }
    const r = barRef.current.getBoundingClientRect()
    const w = (r.width - 8) / tabs.length
    const x = Math.max(0, Math.min(r.width - 8 - w, e.clientX - r.left - 4 - w / 2))
    lensRef.current.style.transition = 'none'
    lensRef.current.style.transform = `translateX(${x}px) scale(1.08)`
  }
  const onBarUp = (e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d?.moved || !lensRef.current) return
    swallowClick.current = true
    const i = tabAt(e.clientX)
    lensRef.current.style.transition = ''
    lensRef.current.style.transform = `translateX(${i * 100}%)`
    go(tabs[i].id)
  }

  const layers = [...nav.stack.map((r, i) => ({ r, i, out: false })), ...(leaving ? [{ r: leaving, i: nav.stack.length, out: true }] : [])]
  const activeAccent = nav.tab === 'more' ? 'more' : nav.tab
  const screens = (
    <>
      <div className={nav.stack.length ? 'covered-wrap' : undefined} key={nav.tab}>
        {nav.tab === 'more' ? <More /> : moduleScreen(nav.tab, false)}
      </div>
      {layers.map(({ r, i, out }) => (
        <div key={i} className={out ? 'leaving-wrap' : i < nav.stack.length - 1 ? 'covered-wrap' : undefined}>{routeScreen(r)}</div>
      ))}
      <MiniPlayer />
      <JoyPeek />
      {celebration.milestone > 0 && <Celebration n={celebration.milestone} onClose={celebration.dismiss} />}
      <TryOnBar />
      <GiftNotice />
      <NameSheet />
      <UnlockBanner hold={celebration.milestone > 0} />
      {tour && <Tour onClose={() => setTour(false)} />}
      {guide && !tour && <Tour key={guide} guide={guide} onClose={() => setGuide(null)} />}
      <AddHost />
      {shared && <ShareSheet shared={shared} onClose={() => setShared(null)} />}
    </>
  )

  if (wide) {
    return (
      <div className="app wide-app">
        <Sidebar />
        <main className="main">{screens}</main>
      </div>
    )
  }

  return (
    <div className="app" style={{ '--tab-accent': accentColors(activeAccent, s)[0] } as React.CSSProperties}>
      {screens}
      <nav className="tabbar lg" ref={barRef} onPointerDown={onBarDown} onPointerMove={onBarMove} onPointerUp={onBarUp}
        onPointerCancel={restLens}
        onClickCapture={(e) => { if (swallowClick.current) { swallowClick.current = false; e.stopPropagation() } }}>
        <div className="tab-lens" ref={lensRef} style={{ width: `calc((100% - 8px) / ${tabs.length})`, transform: `translateX(${Math.max(0, active) * 100}%)`, opacity: active < 0 ? 0 : 1 }}>
          <i key={squish} className={squish ? 'squish' : undefined} />
        </div>
        {tabs.map((tb) => (
          <button key={tb.id} className={'tab' + (nav.tab === tb.id ? ' on' : '')} onClick={() => go(tb.id)}>
            <span className="tab-ico">{tb.icon}</span>
            <span>{tb.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
