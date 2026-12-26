import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { G, ModIcon } from '../icons'
import { update, useApp, visible } from '../store'
import { moduleLabel, useT, type TKey } from '../i18n'
import { useNav } from '../nav'
import { GlassButton, Icon, Screen, haptic, toast } from '../ui'
import { LOCALES, today } from '../lib/date'
import { currencyOf, monthSpending } from './Budget'
import { moduleOrder } from '../defaults'
import { accentColors } from '../theme'
import type { ModuleId, State } from '../types'
import { findDeviceUrl, usePlatform } from '../lib/platform'
import { oftenTiles } from '../lib/often'
import { laterNotes } from './Later'
import { useTogether } from './UsHub'

function count(s: State, id: ModuleId): number | string {
  const me = s.me
  switch (id) {
    case 'music': return visible(s.music, me).length
    case 'watch': return visible(s.watch, me).filter((w) => w.status !== 'done').length
    case 'recipes': return visible(s.recipes, me).length
    case 'pet': return visible(s.petRecords, me).filter((r) => r.nextDue).length
    case 'travel': return visible(s.trips, me).filter((x) => x.end >= today()).length
    case 'tasks': return visible(s.tasks, me).filter((k) => !k.done).length
    case 'groceries': return visible(s.groceries, me).filter((g) => !g.done).length
    case 'cycle': return '🔒'
    case 'wishlist': return visible(s.wishes, me).filter((w) => !w.got).length
    case 'budget': {
      // This month's spending, short enough for a tile ("4,1 тыс. zł").
      const { spent } = monthSpending(s, today().slice(0, 7))
      return new Intl.NumberFormat(LOCALES[s.lang], { style: 'currency', currency: currencyOf(s), notation: spent >= 10000 ? 'compact' : 'standard', maximumFractionDigits: spent >= 10000 ? 1 : 0 }).format(spent)
    }
    case 'inbox': return laterNotes(s).length
    case 'dates': return visible(s.notes, me).filter((n) => n.module === id && !n.done).length
    case 'lists': return visible(s.notes, me).filter((n) => n.module === 'lists').length
    default: return ''
  }
}

const toggleFavorite = (id: ModuleId) => {
  let added = false
  update((st) => {
    const f = st.prefs.favorites ?? []
    added = !f.includes(id)
    st.prefs.favorites = added ? [...f, id] : f.filter((x) => x !== id)
  })
  return added
}

/** Long press (or a tap in edit mode) stars a tile; a normal tap opens the section. */
function useTilePress(id: ModuleId, editing: boolean, open: () => void, onStar: (added: boolean) => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const fired = useRef(false)
  const cancel = () => clearTimeout(timer.current)
  return {
    onPointerDown: () => {
      fired.current = false
      if (editing) return
      timer.current = setTimeout(() => { fired.current = true; haptic('long'); onStar(toggleFavorite(id)) }, 480)
    },
    onPointerUp: cancel, onPointerLeave: cancel, onPointerCancel: cancel,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick: () => {
      if (fired.current) { fired.current = false; return }
      if (editing) { haptic('select'); toggleFavorite(id) } else open()
    },
  }
}

/** A small tile: icon, name and what the number means («3 · in the queue»). */
function MiniTile({ id, editing }: { id: ModuleId; editing: boolean }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const l = moduleLabel(s, id)
  const [c1, c2] = accentColors(id, s)
  const fav = s.prefs.favorites?.includes(id)
  const press = useTilePress(id, editing, () => nav.push({ mod: id }), (added) => toast(added ? t('favAdded') : t('favRemoved')))
  const together = useTogether(s)
  const n = id === 'couple' ? together ?? '' : count(s, id)
  const unit = t(`more.u.${id}` as TKey)
  const caption = n === '' ? unit : typeof n === 'string' && !/\d/.test(n) ? `${n} ${unit}` : `${n} · ${unit}`
  return (
    <button className={'more-item' + (editing ? ' editing' : '')} {...press}>
      <span className="more-icon" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}><ModIcon id={id} /></span>
      <span className="more-text"><b>{l.title}</b><small>{caption}</small></span>
      {editing && <span className={'fav-star' + (fav ? ' on' : '')}><Icon name="star" /></span>}
    </button>
  )
}

function Tile({ id, editing }: { id: ModuleId; editing: boolean }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const l = moduleLabel(s, id)
  const [c1, c2] = accentColors(id, s)
  const fav = s.prefs.favorites?.includes(id)
  const press = useTilePress(id, editing, () => nav.push({ mod: id }), (added) => toast(added ? t('favAdded') : t('favRemoved')))
  const n = count(s, id)
  return (
    <button className={'card mod-tile fav' + (editing ? ' editing' : '')} {...press} style={{ '--a1': c1, '--a2': c2 } as CSSProperties}>
      <div className="card-top">
        <span className="card-emoji"><ModIcon id={id} /></span>
        {editing
          ? <span className={'fav-star' + (fav ? ' on' : '')}><Icon name="star" /></span>
          : <span className={'card-num' + (typeof n === 'string' && n.length > 3 ? ' small' : '')}>{n}</span>}
      </div>
      <span className="card-label">{l.title}{fav && !editing && <span className="pin-star" role="img" aria-label={t('more.pinned')}><Icon name="star" /></span>}</span>
    </button>
  )
}

export default function More() {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const platform = usePlatform()
  const [editing, setEditing] = useState(false)
  // Everything not already in the tab bar; the cycle tracker only exists for Julia.
  const mods = moduleOrder(s).filter((m) => !s.prefs.tabs.includes(m) && !s.modules[m]?.hidden && (m !== 'cycle' || s.me === 'j'))
  // On top: what the person starred, then at least two places for what they open most now; the full list below never moves.
  const favs = (s.prefs.favorites ?? []).filter((m) => mods.includes(m))
  const size = Math.max(4, favs.length + 2 + (favs.length % 2))
  const rest = mods.filter((m) => !favs.includes(m)), key = rest.join() + size
  const [now, setNow] = useState(() => ({ key, tiles: oftenTiles(rest, size - favs.length) }))
  if (now.key !== key) setNow({ key, tiles: oftenTiles(rest, size - favs.length) })
  // The tiles change while they are out of sight: under an opened section, or when the app was put away and taken out again.
  const covered = nav.stack.length > 0
  const fresh = useRef(() => {})
  fresh.current = () => setNow({ key, tiles: oftenTiles(rest, size - favs.length) })
  useEffect(() => {
    if (!covered) return
    const timer = setTimeout(() => fresh.current(), 700)
    return () => clearTimeout(timer)
  }, [covered])
  useEffect(() => {
    const back = () => { if (!document.hidden) fresh.current() }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [])
  const top = [...favs, ...now.tiles]
  return (
    <Screen title={t('more')} accent="more"
      right={<GlassButton icon={editing ? 'check' : 'pencil'} label={editing ? t('done') : t('edit')} tint={editing} onClick={() => { haptic(); setEditing(!editing) }} />}
      end={<GlassButton icon="gear" label={t('settings')} onClick={() => nav.settings()} />}>
      <div className="section-header more-h"><span>{t('more.often')}</span></div>
      <div className="cards fav-cards">{top.map((id) => <Tile key={id} id={id} editing={editing} />)}</div>
      <div className="section-footer more-f">{t('more.oftenHint')}</div>
      <div className="section-header more-h"><span>{t('more.all')}</span></div>
      <div className="more-grid all">{mods.map((id) => <MiniTile key={id} id={id} editing={editing} />)}</div>
      <div className="section">
        <div className="list">
          <button className="row tap with-icon" onClick={() => nav.settings()}>
            <div className="row-icon" style={{ background: 'var(--gray)', color: '#fff' }}><Icon name="gear" style={{ width: 20, height: 20 }} /></div>
            <div className="row-main"><div className="row-title">{t('settings')}</div></div>
          </button>
          <a className="row tap with-icon" href={findDeviceUrl(platform)} target={platform === 'android' ? '_blank' : undefined} rel="noreferrer" style={{ color: 'inherit' }}>
            <div className="row-icon" style={{ background: 'linear-gradient(135deg,#34c759,#30b0c7)' }}><G e="📍" /></div>
            <div className="row-main"><div className="row-title">{t(platform === 'android' ? 'openFindHub' : 'openFindMy')}</div></div>
          </a>
        </div>
      </div>
    </Screen>
  )
}
