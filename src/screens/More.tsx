import { useRef, useState, type CSSProperties } from 'react'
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

function count(s: State, id: ModuleId): number | string {
  const me = s.me
  switch (id) {
    case 'photos': return visible(s.photos, me).length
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
    case 'home': case 'dates': case 'inbox': case 'archive':
      return visible(s.notes, me).filter((n) => n.module === id && !n.done).length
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

/** «More» by meaning: what each section is for, not one wall of tiles. Sections outside these groups go to «Other». */
const GROUPS: { id: string; emoji: string; mods: ModuleId[] }[] = [
  { id: 'together', emoji: '💞', mods: ['us', 'dates', 'wishlist', 'photos'] },
  { id: 'home', emoji: '🏠', mods: ['tasks', 'groceries', 'calendar', 'home', 'lists', 'inbox', 'archive'] },
  { id: 'money', emoji: '💰', mods: ['budget', 'travel'] },
  { id: 'fun', emoji: '🍿', mods: ['watch', 'music', 'recipes'] },
  { id: 'care', emoji: '🐶', mods: ['pet', 'cycle', 'today'] },
]

/** A small tile inside a group: icon, name and what the number means («3 · in the queue»). */
function MiniTile({ id, editing }: { id: ModuleId; editing: boolean }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const l = moduleLabel(s, id)
  const [c1, c2] = accentColors(id, s)
  const fav = s.prefs.favorites?.includes(id)
  const press = useTilePress(id, editing, () => nav.push({ mod: id }), (added) => toast(added ? t('favAdded') : t('favRemoved')))
  const n = count(s, id)
  const unit = t(`more.u.${id}` as TKey)
  const caption = n === '' ? unit : typeof n === 'string' && !/\d/.test(n) ? `${n} ${unit}` : `${n} · ${unit}`
  return (
    <button className={'more-item' + (editing ? ' editing' : '')} {...press}>
      <span className="more-icon" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}>{l.emoji}</span>
      <span className="more-text"><b>{l.title}</b><small>{caption}</small></span>
      {editing && <span className={'fav-star' + (fav ? ' on' : '')}><Icon name="star" /></span>}
    </button>
  )
}

function Tile({ id, big, editing }: { id: ModuleId; big?: boolean; editing: boolean }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const l = moduleLabel(s, id)
  const [c1, c2] = accentColors(id, s)
  const fav = s.prefs.favorites?.includes(id)
  const press = useTilePress(id, editing, () => nav.push({ mod: id }), (added) => toast(added ? t('favAdded') : t('favRemoved')))
  const n = count(s, id)
  return (
    <button className={'card mod-tile' + (big ? ' fav' : '') + (editing ? ' editing' : '')} {...press}
      style={big ? { '--a1': c1, '--a2': c2 } as CSSProperties : undefined}>
      <div className="card-top">
        <span className="card-emoji" style={big ? undefined : { background: `linear-gradient(135deg, ${c1}, ${c2})` }}>{l.emoji}</span>
        {editing
          ? <span className={'fav-star' + (fav ? ' on' : '')}><Icon name="star" /></span>
          : <span className={'card-num' + (typeof n === 'string' && n.length > 3 ? ' small' : '')}>{n}</span>}
      </div>
      <span className="card-label">{l.title}</span>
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
  const favs = (s.prefs.favorites ?? []).filter((m) => mods.includes(m))
  const rest = mods.filter((m) => !favs.includes(m))
  return (
    <Screen title={t('more')} accent="more" searchable={false}
      right={<>
        <GlassButton icon={editing ? 'check' : 'pencil'} label={editing ? t('done') : t('edit')} tint={editing} onClick={() => { haptic(); setEditing(!editing) }} />
        <GlassButton icon="gear" label={t('settings')} onClick={() => nav.settings()} />
      </>}
      head={<button className="quick lg" style={{ border: 0, width: 'calc(100% - 28px)', textAlign: 'left', color: 'var(--quick-ink, rgba(255,255,255,.75))' }} onClick={nav.search}>
        <span style={{ position: 'relative', zIndex: 2 }}><Icon name="search" style={{ width: 18, height: 18 }} /></span>
        <span style={{ position: 'relative', zIndex: 2, fontWeight: 500 }}>{t('searchAll')}</span>
      </button>}>
      {favs.length > 0 && <>
        <div className="section-header" style={{ padding: '2px 30px 8px' }}><span>⭐️ {t('favSections')}</span></div>
        <div className="cards fav-cards">{favs.map((id) => <Tile key={id} id={id} big editing={editing} />)}</div>      </>}
      {[...GROUPS, { id: 'other', emoji: '✨', mods: rest.filter((m) => !GROUPS.some((g) => g.mods.includes(m))) }].map((g) => {
        const items = rest.filter((m) => g.mods.includes(m))
        if (!items.length) return null
        return (
          <div key={g.id} className="more-group">
            <div className="more-head">
              <span className="more-head-emoji">{g.emoji}</span>
              <div><b>{t(`more.g.${g.id}` as TKey)}</b><small>{t(`more.g.${g.id}Sub` as TKey)}</small></div>
            </div>
            <div className="more-grid">{items.map((id) => <MiniTile key={id} id={id} editing={editing} />)}</div>
          </div>
        )
      })}
      {(editing || favs.length === 0) && <div className="section-footer" style={{ margin: '-6px 14px 16px' }}>{t('favHint')}</div>}
      <div className="section">
        <div className="list">
          <button className="row tap with-icon" onClick={() => nav.settings()}>
            <div className="row-icon" style={{ background: 'var(--gray)', color: '#fff' }}><Icon name="gear" style={{ width: 20, height: 20 }} /></div>
            <div className="row-main"><div className="row-title">{t('settings')}</div></div>
          </button>
          <a className="row tap with-icon" href={findDeviceUrl(platform)} target={platform === 'android' ? '_blank' : undefined} rel="noreferrer" style={{ color: 'inherit' }}>
            <div className="row-icon" style={{ background: 'linear-gradient(135deg,#34c759,#30b0c7)' }}>📍</div>
            <div className="row-main"><div className="row-title">{t(platform === 'android' ? 'openFindHub' : 'openFindMy')}</div></div>
          </a>
        </div>
      </div>
    </Screen>
  )
}
