import { Fragment, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { G } from '../icons'
import { update, useApp } from '../store'
import { useT, type TKey } from '../i18n'
import { Critter } from './Critter'
import { Art, Fire } from './Art'
import { useNav } from '../nav'
import { Icon, Row, Screen, Section, Segmented, SelectRow, Sheet, ToggleRow, haptic, toast } from '../ui'
import { SYNC_ENABLED } from '../config'
import { fmtDate } from '../lib/date'
import { FONTS, loadFont } from '../theme'
import { CARDS, CATALOG, DEFAULTS, FLAMES, FRAMES, ITEMS, TG_PERKS, KINDS, METRICS, PIGGIES, SCENES, isCulture, itemName, landscape, type Item, type Kind, type Metric, type Rule, type Tier } from '../lib/catalog'
import { marathonOf, nextWeekOf } from '../lib/marathon'
import { RARITIES, isTheme, levelKey, moves, rarityOf, themesOf, type Rarity } from '../lib/rarity'
import { LIVE_CARDS } from '../lib/scenes'
import { Aura, useMagic } from './Magic'
import { Drawing } from './Art'
import { seen } from '../lib/rest'
import {
  activeCard, activeFlame, activeFrame, activeHat, activeLook, activeMascot, activePiggy, activeScene, devGrant, devGrants, devHouseholds, devRevoke, devSetFreeForAll, devSetRule,
  devUpdateHousehold, isOpen, itemsOf, lookOf, ruleOf, startTryOn, stopTryOn, thankForGift, unseenGifts, useTryOn, useUnlocks,
  type Grant, type Household, type HouseholdGrant, type Status,
} from '../lib/unlocks'
import type { State, UserId } from '../types'
import { FeedbackList } from './Pairing'
import { telegramDiag, telegramSetup, type BotDiag } from '../lib/telegram'

/* ---------- previews ---------- */
const isDark = () => document.documentElement.dataset.theme === 'dark'
export const CLASSIC: Record<'light' | 'dark', [string, string, string, string]> = {
  light: ['#f2f3f7', '#ffffff', '#ececf1', '#0a6cff'], dark: ['#000000', '#141416', '#232327', '#3d8bff'],
}

function ThemePreview({ id }: { id: string }) {
  const look = lookOf(id)
  const dark = isDark()
  const pal = (dark ? look.dark : look.light)[0] ? (dark ? look.dark : look.light) : CLASSIC[dark ? 'dark' : 'light']
  const [h1, h2] = look.headers ?? ['#4338ca', '#a855f7']
  return (
    <div className="theme-prev" style={{ background: look.wall?.[dark ? 1 : 0] ?? pal[0] }}>
      {look.sky && <div className={`sky sky-${look.sky}`} aria-hidden><i /><i /><i /></div>}
      <div className="tp-head" style={{ background: `linear-gradient(135deg, ${h1}, ${h2})` }} />
      <div className="tp-body">
        {look.font && <span className="tp-font" style={{ fontFamily: FONTS[look.font].stack, color: pal[3] }} ref={() => loadFont(look.font!)}>Аа</span>}
        <div className="tp-row" style={{ background: pal[1], borderRadius: look.radius != null ? Math.min(10, look.radius / 2) : undefined, boxShadow: look.cards === 'neo' ? `2px 2px 0 ${pal[3]}` : look.cards === 'outline' ? `inset 0 0 0 1px ${pal[3]}` : undefined }} />
        <div className="tp-row" style={{ background: pal[1], width: '72%', borderRadius: look.radius != null ? Math.min(10, look.radius / 2) : undefined }} />
        <div className="tp-dot" style={{ background: pal[3] }} />
      </div>
      {look.decor && <span className="tp-pic" style={{ position: 'absolute', top: 6, right: 8, fontSize: 24, lineHeight: 1 }}><Art g={look.decor} /></span>}
      {look.ambient && look.ambient.glyphs.slice(0, 2).map((g, i) => (
        <span key={i} className="tp-pic" style={{ position: 'absolute', left: `${18 + i * 44}%`, top: `${44 + i * 12}%`, fontSize: 15, lineHeight: 1, color: look.ambient!.color, opacity: 0.9 }}><Art g={g} /></span>
      ))}
    </div>
  )
}

/** The mascot's room: a drawn landscape behind it. */
export function SceneView({ id, className, children, onClick }: { id: string; className?: string; children?: ReactNode; onClick?: (e: MouseEvent<HTMLElement>) => void }) {
  // Countries have scenes of their own that are not in the catalogue: the key comes from the id itself.
  const key = id.replace(/^scene:/, '')
  const land = landscape(key)
  const m = useMagic(id)
  return (
    <div className={(className ?? '') + m.cls} style={SCENES[key]?.bg ? { background: SCENES[key].bg } : undefined} onClick={m.touch || onClick ? (e) => { m.touch?.(e); onClick?.(e) } : undefined}>
      {land && <Drawing className="scene-land" d={land} w={330} h={214} fit="xMidYMax slice" />}
      {children}
      {m.spray}
    </div>
  )
}

/** `greet`: a legendary one shows its magic as the note is opened. */
export function Postcard({ id, text, small, greet }: { id: string; text: ReactNode; small?: boolean; greet?: boolean }) {
  const key = ITEMS[id]?.key ?? 'plain'
  const c = CARDS[key] ?? CARDS.plain
  const m = useMagic(small ? [] : id, { greet })
  const card = (
    <div className={'postcard' + (c.serif ? ' serif' : '') + (small ? ' small' : '') + m.cls} style={{ background: c.bg, color: c.ink, fontSize: small ? 11 : 16 }} onClick={m.touch}>
      {LIVE_CARDS[key] && <Drawing className="pc-live" d={LIVE_CARDS[key]} w={300} h={200} fit="xMidYMid slice" />}
      {c.frame && <><span className="pc-frame up"><Art g={c.frame} /></span><span className="pc-frame down"><Art g={c.frame} /></span></>}
      {c.branch && <><span className="pc-branch"><Art g={c.branch} /></span><span className="pc-branch r"><Art g={c.branch} /></span></>}
      <span className="pc-text">{text}</span>
      {m.spray}
    </div>
  )
  return c.edge ? <div className="postcard-edge" style={{ background: c.edge, padding: small ? 3 : 5 }}>{card}</div> : card
}

/** A savings bar in a goal design: gradient fill with the design's drawing riding at the edge; a legendary one is glad of every saving. */
export function PiggyBar({ id, pct }: { id: string; pct: number }) {
  const p = PIGGIES[ITEMS[id]?.key ?? 'classic'] ?? PIGGIES.classic
  const w = Math.max(0, Math.min(100, pct))
  const m = useMagic(id, { event: w })
  return (
    <div className={'progress' + (p.emoji ? ' ride' : '') + m.cls}>
      <i style={{ width: `${w}%`, '--c': `linear-gradient(90deg, ${p.fill[0]}, ${p.fill[1]})` } as CSSProperties} />
      {p.emoji && <span className="g-ride" style={{ left: `${Math.max(6, Math.min(94, w))}%` }} onClick={m.touch}><span className={p.bob ? 'ride-bob' : undefined}><Art g={p.emoji} /></span>{m.spray}</span>}
    </div>
  )
}

/** A legendary creature or hat in its picture answers a touch, as it does in the room. */
function Answers({ id, className, children }: { id: string; className: string; children: ReactNode }) {
  const m = useMagic(id)
  return <div className={className + m.cls} onClick={m.touch}>{children}{m.spray}</div>
}

/** Small things answer wherever their picture is touched. */
const poke = (e: MouseEvent<HTMLElement>) => {
  const m = e.currentTarget.querySelector<HTMLElement>('.has-magic .g-ride') ?? e.currentTarget.querySelector<HTMLElement>('.has-magic')
  if (m && !m.contains(e.target as Node)) m.click()
}

function ItemPreview({ item, big }: { item: Item; big?: boolean }) {
  const s = useApp()
  const t = useT()
  const cls = 'col-prev' + (big ? ' big' : '')
  // On the shelf only what is alive moves, so a level can be seen at a glance.
  const still = !big && !moves(item)
  switch (item.kind) {
    case 'theme': case 'atmo':
      return <div className={cls}><ThemePreview id={item.id} /></div>
    case 'mascot':
      return <Answers id={item.id} className={cls}><span className="col-pet"><Aura kind={item.key} /><Critter kind={item.key} still={still} size={big ? 168 : 84} /></span></Answers>
    case 'scene':
      return <SceneView id={item.id} className={cls}><span style={{ position: 'relative', alignSelf: 'end' }}><Critter kind={ITEMS[activeMascot(s)].key} still={!big} size={big ? 130 : 66} /></span></SceneView>
    case 'card':
      return <div className={cls} style={{ padding: big ? 14 : 8, display: 'block', background: 'var(--fill)' }}><Postcard id={item.id} text={t('col.sample')} small={!big} /></div>
    case 'piggy':
      return <div className={cls} onClick={poke}><div className="piggy-prev"><PiggyBar id={item.id} pct={62} /></div></div>
    case 'flame':
      return <div className={cls} onClick={poke}><span style={{ fontSize: big ? 84 : 46 }}><FlameGlyph id={item.id} /></span></div>
    case 'frame':
      return <div className={cls} onClick={poke}><FramedAvatars id={item.id} /></div>
    case 'hat':
      return <Answers id={item.id} className={cls}><span style={{ alignSelf: 'end', marginBottom: 4 }}><Critter kind={ITEMS[activeMascot(s)].key} hat={item.key} still={still} size={big ? 146 : 76} /></span></Answers>
  }
}

/** The same picture, the size of an icon in a list. */
export const ItemIcon = ({ item }: { item: Item }) => <span className="item-ic"><ItemPreview item={item} /></span>

/* ---------- status ---------- */
function useStatusLines() {
  const t = useT()
  const s = useApp()
  return (st: Status): { text: string; ok?: boolean; bars?: { text: string; pct: number }[] } => {
    if (st.open) {
      if (st.why === 'owned' && st.grant?.source === 'gift' && st.grant.from_role) return { text: t('col.gifted', { name: s.users[st.grant.from_role].name }), ok: true }
      const key = { free: 'col.free', dev: 'col.devOpen', test: 'col.testOpen', owned: 'col.owned', earned: 'col.earned' } as const
      return { text: t(key[st.why]), ok: st.why !== 'free' }
    }
    if (st.rule.m === 'event') return { text: st.tier === 'public' ? `${eventHow(st.id, s, t)} · ${t('col.price', { n: st.rule.price })}` : eventHow(st.id, s, t) }
    // Everyone can get there by keeping at it; couples who aren't close need twice as far (or buy it sooner).
    const n = st.need
    const bars = [{ text: t(`col.m.${st.rule.m}`, { have: Math.min(st.have, n), n }), pct: (st.have / n) * 100 }]
    if (st.rule.refs) bars.push({ text: t('col.orRefs', { have: Math.min(st.refs, st.rule.refs), n: st.rule.refs }), pct: (st.refs / st.rule.refs) * 100 })
    return { text: bars[0].text, bars }
  }
}

/** Is this the one in use (my look, or the couple's mascot / scene / postcard / savings design)? */
function chosen(item: Item, s: State) {
  switch (item.kind) {
    case 'theme': case 'atmo': return (s.prefs.look && isOpen(s.prefs.look, s) ? s.prefs.look : DEFAULTS.theme) === item.id
    case 'mascot': return activeMascot(s) === item.id
    case 'scene': return (s.game.scene && isOpen(s.game.scene, s) ? s.game.scene : DEFAULTS.scene) === item.id
    case 'card': return activeCard(s) === item.id
    case 'piggy': return activePiggy(s) === item.id
    case 'flame': return activeFlame(s) === item.id
    case 'frame': return activeFrame(s) === item.id
    case 'hat': return activeHat(s) === item.id
  }
}

function choose(item: Item) {
  stopTryOn()
  update((st) => {
    switch (item.kind) {
      case 'theme': case 'atmo': st.prefs = { ...st.prefs, look: item.id === DEFAULTS.theme ? undefined : item.id }; break
      case 'mascot': st.game = { ...st.game, mascotKind: item.key }; break
      case 'scene': st.game = { ...st.game, scene: item.id === DEFAULTS.scene ? undefined : item.id }; break
      case 'card': st.game = { ...st.game, card: item.id === DEFAULTS.card ? undefined : item.id }; break
      case 'piggy': st.game = { ...st.game, piggy: item.id === DEFAULTS.piggy ? undefined : item.id }; break
      case 'flame': st.game = { ...st.game, flame: item.id === DEFAULTS.flame ? undefined : item.id }; break
      case 'frame': st.game = { ...st.game, frame: item.id === DEFAULTS.frame ? undefined : item.id }; break
      case 'hat': st.game = { ...st.game, hat: item.id === DEFAULTS.hat ? undefined : item.id }; break
    }
  })
  haptic('select')
}

/* ---------- the collection screen ---------- */
/** Everything that colours the app is a theme and stands on one shelf, by level; the world's countries have a page of their own. */
export type Shelf = 'look' | 'mascot' | 'hat' | 'scene' | 'frame' | 'flame' | 'card' | 'piggy'
const SHELVES: Shelf[] = ['look', 'mascot', 'hat', 'scene', 'frame', 'flame', 'card', 'piggy']
/** What of a shelf is shown: everything by level or one level. */
type Level = 'all' | Rarity
const LEVELS: Level[] = ['all', ...RARITIES]
/** Countries already ours first, then by when their week comes round. */
const worldOrder = () => CATALOG.filter(isCulture).map((i) => ({ i, own: isOpen(i.id), at: nextWeekOf(i.key.slice(2)) ?? '9999' }))
  .sort((a, b) => Number(b.own) - Number(a.own) || a.at.localeCompare(b.at)).map((x) => x.i)
const toShelf = (k: Kind | Shelf): Shelf => (k === 'theme' || k === 'atmo' ? 'look' : k)
let startKind: Shelf = 'look', startLevel: Level = 'all'
/** Open the collection on a given shelf. */
export function openCollection(nav: ReturnType<typeof useNav>, kind: Kind | Shelf = 'look') { startKind = toShelf(kind); startLevel = 'all'; nav.settings('collection') }

/** The level of a thing in words, on a colour of its own. */
export function LevelMark({ id }: { id: string }) {
  const s = useApp()
  const t = useT()
  const r = rarityOf(id)
  return <span className={`rar rar-${r}`}>{t(levelKey(r, ITEMS[id]?.kind ?? 'theme', s.lang))}</span>
}
/** What the level of this shelf promises. */
const whatKey = (r: Rarity, kind: Kind | Shelf) => (kind === 'look' || kind === 'theme' || kind === 'atmo' ? `rar.${r}What` as const : `rar.w.${kind}.${r}` as const)

/** Things side by side; a touch opens one. */
function ItemGrid({ items }: { items: Item[] }) {
  const t = useT()
  const { s, status } = useUnlocks()
  const lines = useStatusLines()
  const [open, setOpen] = useState<Item | null>(null)
  return <>
    <div className="col-grid">
      {items.map((item) => {
        const st = status(item.id)
        const l = lines(st)
        const on = chosen(item, s)
        return (
          <button key={item.id} ref={seen} className={'col-item' + (on ? ' on' : '')} onClick={() => setOpen(item)}>
            <div style={{ position: 'relative' }}>
              <ItemPreview item={item} />
              {!st.open && <span className="col-lock"><Art g="🔒" /></span>}
              {/* Things stand under the heading of their level; a badge on top would only cover ears and hats. */}
              {isTheme(item) && <LevelMark id={item.id} />}
            </div>
            <div className="col-name">{itemName(item, s.lang)}</div>
            <div className={'col-st' + (on ? ' ok' : '')}>{on ? t('col.active') : l.text}</div>
            {!st.open && l.bars && <div className="col-bar"><i style={{ width: `${Math.min(100, Math.max(l.bars[0].pct, l.bars[1]?.pct ?? 0))}%` }} /></div>}
          </button>
        )
      })}
    </div>
    {open && <ItemSheet item={open} onClose={() => setOpen(null)} />}
  </>
}

/* ---------- the wardrobe ---------- */
const HANGERS = ['hat', 'scene', 'mascot'] as const
/** Dressing the mascot: only what is already ours, a touch puts it on at once. What there is besides and how to get it is told by the collection. */
export function Wardrobe() {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const [kind, setKind] = useState<(typeof HANGERS)[number]>('hat')
  const all = itemsOf(kind), mine = all.filter((i) => isOpen(i.id, s))
  const pet = ITEMS[activeMascot(s)].key, hat = ITEMS[activeHat(s)]?.key
  return (
    <Screen title={t('us.wardrobe')} back accent="us" subtitle={t('ward.sub')}>
      <div className="ward-room"><SceneView id={activeScene(s)} className="col-prev big"><span className="ward-pet"><Aura kind={pet} /><Critter kind={pet} hat={hat} size={132} /></span></SceneView></div>
      <div className="col-tabs">
        {HANGERS.map((k) => <button key={k} aria-pressed={k === kind} className={'chip' + (k === kind ? ' on' : '')} onClick={() => { haptic('select'); setKind(k) }}>{t(`col.shelf.${k}`)}</button>)}
      </div>
      <div className="ward-grid">
        {mine.map((i) => {
          const on = kind === 'scene' ? activeScene(s) === i.id : chosen(i, s)
          return <button key={i.id} ref={seen} aria-pressed={on} className={'ward-item' + (on ? ' on' : '')} onClick={() => { if (!on) choose(i) }}>
            {kind === 'scene' ? <ItemIcon item={i} /> : <Critter kind={kind === 'mascot' ? i.key : pet} hat={kind === 'hat' ? i.key : 'none'} still size={62} />}
            <span>{itemName(i, s.lang)}</span>
          </button>
        })}
      </div>
      <Section><Row icon="✨" title={t('ward.more')} sub={mine.length < all.length ? t('ward.moreSub', { n: all.length - mine.length }) : t('ward.levels')} chevron onClick={() => openCollection(nav, kind)} /></Section>
    </Screen>
  )
}

/** The way to the countries, first thing in the collection: this week's country in its own colours. */
function WorldCard() {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const m = marathonOf(s)
  const c = m.current.culture
  return (
    <button className="mr-card world-card" style={{ '--c1': c.a1, '--c2': c.a2 } as CSSProperties} onClick={() => nav.settings('world')}>
      <span className="mr-flag"><Art g="🌍" /></span>
      <span className="mr-main"><b>{t('rar.world')}</b><span>{c.flag} {t('mr.week', { name: c.name[s.lang] })} · {t('mr.stamps', { n: m.stamps.length })}</span></span>
      <Icon name="fwd" />
    </button>
  )
}

/** The countries of the world: a page of its own, so «back» leads to the collection as it was left. */
export function WorldPage() {
  const t = useT()
  return (
    <Screen title={t('rar.world')} back accent="us" subtitle={t('rar.worldSub', { n: CATALOG.filter(isCulture).length })}>
      <div className="col-hint">{t('col.shelfHint.world')}</div>
      <WorldHeader />
      <ItemGrid items={worldOrder()} />
    </Screen>
  )
}

export default function Collection() {
  const t = useT()
  const nav = useNav()
  const { s, tier, real, stats } = useUnlocks()
  const [kind, setKind] = useState<Shelf>(startKind)
  const [level, setLevel] = useState<Level>(startLevel)
  const toLevel = (l: Level) => { haptic('select'); setLevel(l); startLevel = l }
  const sub = tier === 'dev' ? t('col.subDev') : tier === 'close' ? t('col.subClose') : t('col.subPublic')
  return (
    <Screen title={t('col.title')} back accent="us" subtitle={sub}>
      <WorldCard />
      {tier === 'close' && (
        <div className="col-stats">
          <span><Art g="⭐" /> <b>{stats.level}</b> {t('col.s.level')}</span>
          <span><Art g="🔥" /> <b>{stats.flame}</b> {t('col.s.flame')}</span>
          <span><G e="🤝" /> <b>{stats.acts}</b> {t('col.s.acts')}</span>
          <span><Art g="📅" /> <b>{stats.days}</b> {t('col.s.days')}</span>
          <span><Art g="💌" /> <b>{stats.refs}</b> {t('col.s.refs')}</span>
        </div>
      )}
      <div className="col-tabs">
        {SHELVES.map((k) => (
          <button key={k} className={'chip' + (k === kind ? ' on' : '')} onClick={() => { setKind(k); startKind = k; setLevel('all'); startLevel = 'all' }}>{t(`col.shelf.${k}`)}</button>
        ))}
      </div>
      {(
        <div className="col-tabs col-levels" role="radiogroup" aria-label={t('rar.title')}>
          {LEVELS.map((l) => (
            <button key={l} role="radio" aria-checked={l === level} className={'chip' + (l === level ? ' on' : '')} onClick={() => toLevel(l)}>
              {l !== 'all' && <i className={`rar-dot rar-${l}`} />}{t(l === 'all' ? 'rar.all' : levelKey(l, kind === 'look' ? 'theme' : kind, s.lang, true))}
            </button>
          ))}
        </div>
      )}
      <div className="col-hint">{t(`col.shelfHint.${kind}`)}</div>
      {(level === 'all' ? RARITIES : [level]).map((r) => (
        <Fragment key={r}>
          <div className="rar-head"><b><i className={`rar-dot rar-${r}`} />{t(levelKey(r, kind === 'look' ? 'theme' : kind, s.lang, true))}</b><span>{t(whatKey(r, kind))}</span></div>
          <ItemGrid items={kind === 'look' ? themesOf(r) : itemsOf(kind).filter((i) => rarityOf(i.id) === r)} />
        </Fragment>
      ))}
      {real === 'dev' && (
        <Section><Row icon="🛠" title={t('dev.title')} chevron onClick={() => nav.settings('dev')} /></Section>
      )}
    </Screen>
  )
}

export function ItemSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const t = useT()
  const { s, status } = useUnlocks()
  const lines = useStatusLines()
  const [pay, setPay] = useState(false)
  const st = status(item.id)
  const l = lines(st)
  const on = chosen(item, s)
  const look = item.kind === 'theme' || item.kind === 'atmo'
  const partner = s.users[s.me === 'a' ? 'j' : 'a'].name
  return (
    <Sheet title={itemName(item, s.lang)} onClose={onClose}>
      <div style={{ margin: '0 16px 14px' }}><ItemPreview item={item} big /></div>
      <div className="rar-line"><LevelMark id={item.id} /><span>{t(whatKey(rarityOf(item.id), item.kind))}{!look && rarityOf(item.id) === 'legendary' && `. ${t('rar.touch')}`}</span></div>
      <Section footer={pay ? t('col.paySoon') : undefined}>
        {st.open
          ? <Row icon={<Art g={on ? '✅' : '🔓'} />} title={on ? t('col.active') : l.text} />
          : l.bars
            ? l.bars.map((b, i) => (
                <div key={i} className="row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
                  <span><Art g={i === 0 ? '🔒' : '💌'} /> {b.text}</span>
                  <div className="col-bar" style={{ margin: 0 }}><i style={{ width: `${Math.min(100, b.pct)}%` }} /></div>
                </div>
              ))
            : <Row icon={<Art g="🔒" />} title={l.text} />}
        {st.open && !on && <button className="row tap accent" onClick={() => { choose(item); onClose() }}>{t('col.choose')}</button>}
        {look && !on && <button className="row tap accent" onClick={() => { startTryOn(item.id); onClose() }}><G e="👀" /> {t('col.tryOn')}</button>}
        {!st.open && st.tier === 'public' && <>
          <button className="row tap accent" onClick={() => setPay(true)}><G e="⭐" /> {t('col.buy', { n: st.rule.price })}</button>
          <button className="row tap accent" onClick={() => setPay(true)}><G e="🎁" /> {t('col.gift', { name: partner })}</button>
        </>}
      </Section>
      <div className="col-hint" style={{ margin: '0 30px 16px' }}>{t(`col.hint.${look ? 'theme' : item.kind}`)}</div>
    </Sheet>
  )
}

/* ---------- things that live above every screen ---------- */
/** Snow, petals, fireflies… drifting over the app while an atmosphere is on. */
export function Ambient() {
  const { s } = useUnlocks()
  const { ambient: a, sky } = lookOf(activeLook(s))
  if (!a || s.design.reduceMotion) return null
  const n = a.count ?? 14
  const rnd = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) }
  const durs = { fall: [9, 9], rise: [10, 8], float: [3, 4], streak: [7, 9] }[a.motion]
  return (
    <div className="ambient" aria-hidden><div>
      {sky && <div className={`sky sky-${sky}`}><i /><i /><i /></div>}
      {Array.from({ length: n }, (_, i) => {
        const dur = durs[0] + rnd(i, 4) * durs[1]
        const style = {
          left: a.motion === 'streak' ? `${45 + rnd(i, 1) * 60}%` : `${rnd(i, 1) * 100}%`,
          top: a.motion === 'float' ? `${10 + rnd(i, 2) * 80}%` : a.motion === 'streak' ? `${rnd(i, 2) * 35}%` : 0,
          fontSize: a.motion === 'float' ? 5 + rnd(i, 3) * 5 : a.motion === 'streak' ? 10 + rnd(i, 3) * 6 : 12 + rnd(i, 3) * 12,
          color: a.color,
          '--glow': a.glow, '--anim': `amb-${a.motion}`, '--dur': `${dur}s`,
          '--delay': a.motion === 'streak' ? `${rnd(i, 5) * dur}s` : `${-rnd(i, 5) * dur}s`,
          '--dx': `${(rnd(i, 6) - 0.5) * 90}px`,
        } as CSSProperties
        return <i key={i} className={a.glow ? 'glow' : undefined} style={style}><Art g={a.glyphs[i % a.glyphs.length]} /></i>
      })}
    </div></div>
  )
}

/** "Trying on: Sakura · 0:42 · Undo" while a look is on approval. */
export function TryOnBar() {
  const t = useT()
  const s = useApp()
  const tr = useTryOn()
  const [, tick] = useState(0)
  useEffect(() => {
    if (!tr) return
    const i = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(i)
  }, [tr])
  if (!tr || !ITEMS[tr.id]) return null
  const left = Math.max(0, Math.ceil((tr.until - Date.now()) / 1000))
  return (
    <div className="tryon-bar lg">
      <G e="👀" /> {t('col.trying', { name: itemName(ITEMS[tr.id], s.lang) })} · 0:{String(left).padStart(2, '0')}
      <button onClick={stopTryOn}>{t('col.tryEnd')}</button>
    </div>
  )
}

/** Themes in a row, one touch puts one on. Settings show it beside the look and the character. */
export function ThemeStrip() {
  const t = useT()
  const nav = useNav()
  const { s, status } = useUnlocks()
  const [open, setOpen] = useState<Item | null>(null)
  const row = useRef<HTMLDivElement>(null)
  const now = (s.prefs.look && isOpen(s.prefs.look, s) && ITEMS[s.prefs.look]) || ITEMS[DEFAULTS.theme]
  // A country in use stands first: the strip itself holds only our own themes.
  const items = [...(isCulture(now) ? [now] : []), ...RARITIES.flatMap(themesOf)]
  useEffect(() => {
    const el = row.current, on = el?.querySelector<HTMLElement>('.on')
    if (el && on) el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2
  }, [])
  return (
    <>
      <div className="lk-row th-row" ref={row} role="radiogroup" aria-label={t('col.shelf.look')}>
        {items.map((i) => {
          const free = status(i.id).open, on = i.id === now.id
          return (
            <button key={i.id} role="radio" aria-checked={on} className={'lk-pick' + (on ? ' on' : '')} onClick={() => (free ? choose(i) : setOpen(i))}>
              <span className="th-pic"><ThemePreview id={i.id} />{!free && <span className="col-lock"><Art g="🔒" /></span>}<LevelMark id={i.id} /></span>
              <strong>{itemName(i, s.lang)}</strong>
            </button>
          )
        })}
      </div>
      <div className="dz-note"><div className="pk-note" role="status" key={now.id}>{`${itemName(now, s.lang)}: ${t(`rar.${rarityOf(now.id)}What`).replace(/^./, (x) => x.toLowerCase())}.`}</div></div>
      <Section className="compact"><Row icon="✨" title={t('rar.allThemes')} sub={t('rar.allThemesSub', { n: CATALOG.filter(isTheme).length })} chevron onClick={() => openCollection(nav, 'look')} /></Section>
      {open && <ItemSheet item={open} onClose={() => setOpen(null)} />}
    </>
  )
}

/** A gift from the partner: show it once and say thank you. */
export function GiftNotice() {
  const t = useT()
  const { s } = useUnlocks()
  const g = unseenGifts(s)[0]
  const item = g && ITEMS[g.item]
  if (!g || !item || !g.from_role) return null
  return (
    <Sheet title="" onClose={() => thankForGift(g.item)}>
      <div className="gift-card">
        <div className="gift-emoji"><Art g="gift" /></div>
        <p style={{ fontWeight: 700, fontSize: 19, margin: '8px 16px 14px' }}>{t('col.giftFrom', { name: s.users[g.from_role].name, item: itemName(item, s.lang) })}</p>
      </div>
      <div style={{ margin: '0 16px 14px' }}><ItemPreview item={item} big /></div>
      <Section><button className="row tap accent" onClick={() => thankForGift(g.item)}>{t('col.thanks')}</button></Section>
    </Sheet>
  )
}

/* ---------- developer panel ---------- */
function NumRow({ label, value, onChange }: { label: ReactNode; value: number; onChange: (n: number) => void }) {
  return (
    <label className="row">
      <span className="label" style={{ flex: 1 }}>{label}</span>
      <input type="number" inputMode="numeric" min={0} value={Number.isFinite(value) ? value : ''} style={{ width: 90, textAlign: 'right', border: 0, background: 'none' }}
        onChange={(e) => onChange(Math.max(0, Math.round(Number(e.target.value) || 0)))} />
    </label>
  )
}

export function DevPage() {
  const t = useT()
  const { s, server, real } = useUnlocks()
  const [rule, setRule] = useState<Item | null>(null)
  const [list, setList] = useState<Household[] | null>(null)
  const [err, setErr] = useState('')
  const [couple, setCouple] = useState<Household | null>(null)
  const reload = () => { if (SYNC_ENABLED) devHouseholds().then(setList).catch((e) => setErr(e.message)) }
  useEffect(reload, [])
  const fail = (e: { message?: string }) => toast(t('dev.err', { msg: e?.message ?? '?' }))
  const ruleText = (r: Rule) => `${t(`dev.m.${r.m}`)} ≥ ${r.n}${r.refs ? ` · 💌 ${r.refs}` : ''} · ${r.price} ⭐`

  if (real !== 'dev') return <Screen title={t('dev.title')} back accent="settings"><Section footer={t('col.locked')}>{null}</Section></Screen>

  return (
    <Screen title={t('dev.title')} back accent="settings" subtitle={t('dev.sub')}>
      <div style={{ margin: '0 14px 6px' }}>
        <div className="section-header" style={{ padding: '6px 16px 8px' }}>{t('dev.viewAs')}</div>
        <Segmented inSheet value={s.prefs.devAs ?? 'dev'} onChange={(v) => update((st) => { st.prefs = { ...st.prefs, devAs: v === 'dev' ? undefined : v } })}
          options={(['dev', 'close', 'public'] as const).map((v) => ({ value: v, label: t(`dev.as.${v}`) }))} />
      </div>
      <Section footer={t('dev.testHint')}>
        <ToggleRow icon="🧪" label={t('dev.test')} on={server.freeForAll} onChange={(v) => devSetFreeForAll(v).catch(fail)} />
      </Section>
      <Section header={t('dev.couples')} footer={!SYNC_ENABLED ? t('dev.offline') : err || undefined}>
        {(list ?? []).map((h) => (
          <Row key={h.id} icon={h.tier === 'dev' ? '🛠' : h.tier === 'close' ? '💞' : '👥'} title={`${h.id} · ${h.emails ?? '—'}`} chevron onClick={() => setCouple(h)}
            sub={[t(`tier.${h.tier}`), t('dev.members', { n: h.members }), h.last_active ? t('dev.active', { date: fmtDate(h.last_active.slice(0, 10), s.lang) }) : '',
              h.referred_by ? `💌 ${h.referred_by}` : ''].filter(Boolean).join(' · ')} />
        ))}
      </Section>
      {SYNC_ENABLED && <BotHealth />}
      <FeedbackList />
      <div className="col-hint" style={{ margin: '4px 30px 10px' }}>{t('dev.rulesHint')}</div>
      {KINDS.filter((k) => k !== 'atmo').map((k) => (
        <Section key={k} header={`${t('dev.rules')} · ${t(`col.kind.${k}`)}`}>
          {(k === 'theme' ? CATALOG.filter(isTheme) : itemsOf(k)).map((i) => {
            const r = ruleOf(i.id)
            return <Row key={i.id} icon={<ItemIcon item={i} />} title={itemName(i, s.lang)} sub={r ? ruleText(r) : t('dev.makeFree')}
              detail={i.id in server.overrides ? t('dev.changed') : undefined} chevron onClick={() => setRule(i)} />
          })}
        </Section>
      ))}
      {rule && <RuleSheet item={rule} onClose={() => setRule(null)} onError={fail} />}
      {couple && <CoupleSheet h={couple} all={list ?? []} onClose={() => setCouple(null)} onChanged={reload} onError={fail} />}
    </Screen>
  )
}

function RuleSheet({ item, onClose, onError }: { item: Item; onClose: () => void; onError: (e: Error) => void }) {
  const t = useT()
  const s = useApp()
  const cur = ruleOf(item.id)
  const [free, setFree] = useState(!cur)
  const [m, setM] = useState<Metric>(cur?.m ?? 'level')
  const [n, setN] = useState(cur?.n ?? 10)
  const [refs, setRefs] = useState(cur?.refs ?? 0)
  const [price, setPrice] = useState(cur?.price ?? 100)
  const save = () => devSetRule(item.id, free ? null : { m, n: Math.max(1, n), refs: refs || undefined, price }).then(() => toast(t('dev.saved'))).catch(onError)
  return (
    <Sheet title={itemName(item, s.lang)} onClose={onClose} onDone={save}>
      <Section><ToggleRow icon="🎁" label={t('dev.makeFree')} on={free} onChange={setFree} /></Section>
      {!free && (
        <Section footer={t('dev.rulesHint')}>
          <SelectRow label={t('dev.metric')} value={m} onChange={setM} options={METRICS.map((x) => ({ value: x, label: t(`dev.m.${x}`) }))} />
          <NumRow label={t('dev.n')} value={n} onChange={setN} />
          <NumRow label={t('dev.refs')} value={refs} onChange={setRefs} />
          <NumRow label={t('dev.price')} value={price} onChange={setPrice} />
        </Section>
      )}
      <Section>
        <button className="row tap accent" onClick={() => { devSetRule(item.id, 'reset').then(() => toast(t('dev.saved'))).catch(onError); onClose() }}>{t('dev.reset')}</button>
      </Section>
    </Sheet>
  )
}

const SOURCES = ['dev', 'giftA', 'giftJ'] as const
function CoupleSheet({ h, all, onClose, onChanged, onError }: {
  h: Household; all: Household[]; onClose: () => void; onChanged: () => void; onError: (e: Error) => void
}) {
  const t = useT()
  const s = useApp()
  const [grants, setGrants] = useState<HouseholdGrant[]>([])
  const [what, setWhat] = useState(CATALOG.find((i) => i.rule)!.id)
  const [as, setAs] = useState<(typeof SOURCES)[number]>('dev')
  const load = () => devGrants(h.id).then(setGrants).catch(onError)
  useEffect(() => { load() }, [h.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const setTier = (tier: Tier) => devUpdateHousehold(h.id, { tier }).then(onChanged).catch(onError)
  const setRef = (ref: string) => devUpdateHousehold(h.id, { referred_by: ref || null }).then(onChanged).catch(onError)
  const grant = () => {
    const source: Grant['source'] = as === 'dev' ? 'dev' : 'gift'
    const from: UserId | null = as === 'giftA' ? 'a' : as === 'giftJ' ? 'j' : null
    devGrant(h.id, what, source, from).then(load).catch(onError)
  }
  const srcLabel = (g: HouseholdGrant) => g.source === 'gift' ? t(g.from_role === 'j' ? 'dev.src.giftJ' : 'dev.src.giftA') : t(`dev.src.${g.source}`)
  return (
    <Sheet title={`${h.id} · ${t(`tier.${h.tier}`)}`} onClose={onClose}>
      <Section footer={h.emails ?? undefined}>
        {h.tier === 'dev'
          ? <Row icon="🛠" title={t('dev.tier')} detail={t('tier.dev')} />
          : <SelectRow label={t('dev.tier')} value={h.tier} onChange={setTier} options={(['close', 'public'] as const).map((v) => ({ value: v, label: t(`tier.${v}`) }))} />}
        <SelectRow label={t('dev.refBy')} value={h.referred_by ?? ''} onChange={setRef}
          options={[{ value: '', label: t('dev.nobody') }, ...all.filter((x) => x.id !== h.id).map((x) => ({ value: x.id, label: x.id }))]} />
      </Section>
      <Section header={t('dev.grants')}>
        {grants.length === 0 && <Row title={<span style={{ color: 'var(--label2)' }}>{t('empty')}</span>} />}
        {grants.map((g) => {
          const it = ITEMS[g.item]
          return <Row key={g.item} icon={it ? <ItemIcon item={it} /> : '❔'} title={it ? itemName(it, s.lang) : g.item} sub={srcLabel(g)}
            right={<button className="glass-btn lg" style={{ height: 32, fontSize: 14 }} onClick={() => devRevoke(h.id, g.item).then(load).catch(onError)}>{t('dev.revoke')}</button>} />
        })}
      </Section>
      <Section>
        <SelectRow label={t('dev.grantWhat')} value={what} onChange={setWhat}
          options={CATALOG.filter((i) => ruleOf(i.id)).map((i) => ({ value: i.id, label: `${itemName(i, s.lang)} · ${t(`col.kind.${i.kind}`)}` }))} />
        <SelectRow label={t('dev.grantAs')} value={as} onChange={setAs} options={SOURCES.map((v) => ({ value: v, label: t(`dev.src.${v}`) }))} />
        <button className="row tap accent" onClick={grant}>{t('dev.grant')}</button>
      </Section>
    </Sheet>
  )
}

/** Developers: connect the bot and see whether it works — webhook, delivery errors, who it can write to. */
function BotHealth() {
  const s = useApp()
  const t = useT()
  const [d, setD] = useState<BotDiag | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { telegramDiag().then(setD) }, [])
  const setup = async () => {
    setBusy(true)
    const r = await telegramSetup()
    setBusy(false)
    setD(r)
    toast(r.error === 'not configured' ? t('tgd.noToken') : r.error ? t('dev.err', { msg: r.error }) : t('tg.setupDone', { bot: r.bot ?? '?' }))
  }
  const ok = (v?: boolean) => (v ? '✅' : '⚠️')
  const noToken = d?.error === 'not configured'
  return (
    <Section header="Telegram" footer={noToken ? t('tg.setupHint') : t('tgd.hint')}>
      {d === null ? <div className="row"><span className="label">…</span></div> : noToken ? (
        <div className="row"><span className="label">⚠️ {t('tgd.noToken')}</span></div>
      ) : d.error && d.error !== 'not configured' && d.bot === undefined ? (
        <div className="row"><span className="label">⚠️ {d.error}</span></div>
      ) : (
        <>
          <div className="row"><span className="label">{ok(!!d.bot)} {t('tgd.bot')}</span><span className="value">{d.bot ? '@' + d.bot : '—'}</span></div>
          <div className="row"><span className="label">{ok(d.webhook)} {t('tgd.webhook')}</span><span className="value">{d.webhook ? t('tgd.ours') : d.webhookUrl ?? t('tgd.none')}</span></div>
          <div className="row"><span className="label">{ok(!d.pending)} {t('tgd.pending')}</span><span className="value">{d.pending ?? 0}</span></div>
          {d.lastError && <Row icon="⚠️" title={t('tgd.lastError')} sub={`${d.lastError}${d.lastErrorAt ? ' · ' + fmtDate(d.lastErrorAt.slice(0, 10), s.lang) + ' ' + d.lastErrorAt.slice(11, 16) : ''}`} />}
          <div className="row"><span className="label">{ok(d.meLinked)} {t('tgd.me')}</span><span className="value">{d.meLinked ? '✓' : '—'}</span></div>
          <div className="row"><span className="label"><G e="👥" /> {t('tgd.linked')}</span><span className="value">{d.linked ?? 0}</span></div>
        </>
      )}
      <button className="row tap accent" disabled={busy} onClick={setup}><G e="✈️" /> {busy ? '…' : t('tg.setup')}</button>
      {d?.bot && <a className="row tap accent" href={`https://t.me/${d.bot}`} target="_blank" rel="noreferrer"><G e="💬" /> {t('tgd.open')}</a>}
    </Section>
  )
}

/** How a marathon reward is earned, for its locked card in the collection. */
export function eventHow(id: string, s: State, t: ReturnType<typeof useT>): string {
  const item = ITEMS[id]
  if (!item) return ''
  if (TG_PERKS[id]) return t(`tgp.how.${TG_PERKS[id]}` as TKey)
  if (item.kind === 'atmo' && item.key.startsWith('c-')) {
    const when = nextWeekOf(item.key.slice(2))
    const m = marathonOf(s)
    if (when && when === m.current.monday) return t('mr.now')
    return when ? t('mr.nextTime', { date: fmtDate(when, s.lang, { day: 'numeric', month: 'long', year: 'numeric' }) }) : t('col.event')
  }
  if (item.kind === 'card' && /^m\d\d$/.test(item.key)) return t('mr.howMonth')
  return t('mr.howStreak', { n: ({ parrot: 2, globe: 4, camel: 8, suitcase: 13, kangaroo: 26, passport: 39 } as Record<string, number>)[item.key] ?? 52 })
}


/** The world shelf: the passport so far and this week's country. */
function WorldHeader() {
  const s = useApp()
  const t = useT()
  const m = marathonOf(s)
  return (
    <div className="col-world">
      <span><Art g={m.current.culture.deco[0]} /> <b>{t('mr.week', { name: m.current.culture.name[s.lang] })}</b></span>
      <span><Art g="🛂" /> {t('mr.stamps', { n: m.stamps.length })} · {t('mr.ofAll', { n: CATALOG.filter(isCulture).length })}</span>
    </div>
  )
}

/* ---------- the flame's colour, the couple's frame, the mascot's hat ---------- */
/** The flame in the couple's colour (filters and a little animation — no extra images). */
export function FlameGlyph({ id, fed }: { id?: string; /** Today's flame is lit: a legendary one celebrates the moment. */ fed?: boolean }) {
  const s = useApp()
  const key = id ?? activeFlame(s)
  const f = FLAMES[ITEMS[key]?.key ?? 'classic'] ?? FLAMES.classic
  const m = useMagic(key, { event: fed })
  const g = <span className={'flame-g' + (f.anim ? ` fl-${f.anim}` : '')}>{f.fire ? <Fire c={f.fire} /> : <Art g={f.glyph!} />}</span>
  return m.has ? <span className={'flame-m' + m.cls} onClick={m.touch}>{g}{m.spray}</span> : g
}
/** Class, CSS variables and a little decoration for the ring around the couple's avatars. */
export function frameOf(id: string): { cls: string; style?: CSSProperties } {
  const f = FRAMES[ITEMS[id]?.key ?? 'none'] ?? {}
  if (!f.ring) return { cls: '' }
  return { cls: ' framed' + (f.spin ? ' spin' : '') + (f.blink ? ' blink' : '') + (f.spin || f.orbit ? ' alive' : ''), style: { '--ring': f.ring, '--glow': f.glow ?? 'transparent' } as CSSProperties }
}
/** The little things around the ring; one of them may go round the pair. */
export function FrameBits({ id }: { id: string }) {
  const f = FRAMES[ITEMS[id]?.key ?? 'none'] ?? {}
  return <>
    {f.deco && <><i className="frame-deco d1"><Art g={f.deco} /></i><i className="frame-deco d2"><Art g={f.deco} /></i></>}
    {f.orbit && <i className="frame-orbit" aria-hidden><i><i><Art g={f.orbit} /></i></i></i>}
  </>
}
function FramedAvatars({ id }: { id: string }) {
  const s = useApp()
  const fr = frameOf(id)
  const m = useMagic(id)
  return (
    <span className={'couple-avatars' + fr.cls + m.cls} style={fr.style} onClick={m.touch}>
      <span><Art g={s.users[s.me].emoji} /></span><span><Art g={s.users[s.me === 'a' ? 'j' : 'a'].emoji} /></span>
      <FrameBits id={id} />
      {m.spray}
    </span>
  )
}
