import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { G, Icon } from '../icons'
import { createPortal } from 'react-dom'
import { base, other, update, useApp } from '../store'
import { useT, type TKey } from '../i18n'
import { useNav } from '../nav'
import { Check, Row, Screen, Section, Sheet, haptic, toast } from '../ui'
import { addDays, fmtDate, today } from '../lib/date'
import {
  award, FLAME_MILESTONES, FREEZES_PER_MONTH, pausesOf, QUEST_ICON, MOODS, moodEmoji, moodOf, MASCOT_STAGES, mascotMood, mascotStage, progress, questsFor, questText,
  TAP_GOAL, tapsOn, unaward, DAY_CAP,
} from '../lib/game'
import type { State } from '../types'
import { ITEMS } from '../lib/catalog'
import { activeHat, activeMascot, activeScene } from '../lib/unlocks'
import { FlameGlyph, SceneView, openCollection } from './Collection'
import { Critter } from './Critter'
import { Art } from './Art'
import { FirstSteps, Tiles } from './UsHub'
import { LoveNotesSection, notesOf } from './LoveNotes'
import { CheckinSection } from './Checkin'
import { BlindSection } from './BlindDate'
import { MarathonCard, RewardTrack } from './Progress'
import { titleOf } from '../lib/progression'
import { useAlive, useVoice, type Act } from './Voice'

/** Everything the ritual screens show, computed once per state change. */
export function useGame() {
  const s = useApp()
  const d = today()
  return useMemo(() => {
    const g = s.game
    const pauses = pausesOf(s)
    const p = progress(s.acts, pauses, d)
    const stage = g.pinnedStage ?? mascotStage(p.level)
    const shuffle = g.shuffle?.date === d ? g.shuffle.n : 0
    const quests = questsFor(d, g.questMode, shuffle)
    const marks = new Map(s.acts.filter((a) => a.kind === 'quest' && a.date === d).map((a) => [a.ref.split(':')[1], a]))
    const taps = tapsOn(s.acts, d)
    const pause = pauses.filter((x) => d >= x.from && d <= x.to).sort((a, b) => (a.to < b.to ? 1 : -1))[0]
    return { g, p, stage, quests, marks, taps, pause, mood: mascotMood(p, pauses, d) }
  }, [s.acts, s.game, s.trips, d]) // eslint-disable-line react-hooks/exhaustive-deps
}

const mascotName = (s: State, t: ReturnType<typeof useT>) => s.game.mascotName || t('us.mascotDefault')

/** One love tap from me today (each person's count lives in one act per day). */
function tap() {
  update((st) => {
    const d = today()
    const id = `act:taps:${d}:${st.me}`
    const a = st.acts.find((x) => x.id === id)
    if (a) a.count = Math.min(TAP_GOAL, (a.count ?? 0) + 1)
    else st.acts.unshift({ id, kind: 'taps', ref: `${d}:${st.me}`, date: d, createdBy: st.me, createdAt: new Date().toISOString(), count: 1 })
  })
}

export function setMood(value: number) {
  update((st) => {
    const d = today()
    // A new record each time, so the server sees a fresh insert and can tell the partner.
    st.moods = st.moods.filter((m) => !(m.createdBy === st.me && m.date === d))
    st.moods.unshift({ ...base(st.me), date: d, value })
  })
  haptic('select')
}

/* ---------- pieces ---------- */
function MascotView({ big, onTap }: { big?: boolean; onTap?: () => void }) {
  const s = useApp()
  const t = useT()
  const { stage, mood } = useGame()
  const voice = useVoice()
  const { act, play } = useAlive(mood !== 'sleeping')
  const [hearts, setHearts] = useState(0)
  // It laughs for a moment after being petted.
  const [joy, setJoy] = useState(false)
  const calm = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(calm.current), [])
  // Petted it answers; left alone it says how it is.
  const line = !big || !voice ? null : hearts > 0 ? voice.say('tap', hearts) : mood === 'happy' ? voice.say('glad', new Date().getDate()) : voice.say(mood)
  const REPLY: Act[] = ['jump', 'wiggle', 'spin']
  const st = MASCOT_STAGES[stage]
  // Grows with the couple, but always fits its room together with a tall hat.
  const size = big ? Math.min(128, 104 + (st.size - 64) * 0.3) : Math.min(76, st.size * 0.85)
  return (<>
    {line && <span className="say mascot-say" key={line}>{line}</span>}
    <button className={`mascot-view mascot-${mood}`} style={{ '--mascot': `${size}px` } as CSSProperties}
      onClick={() => { onTap?.(); setHearts((n) => n + 1); setJoy(true); clearTimeout(calm.current); calm.current = setTimeout(() => setJoy(false), 1800); play(REPLY[hearts % 3]); haptic(hearts % 5 === 4 ? 'reward' : 'tap') }} aria-label={mascotName(s, t)}>
      <span className={'mascot-body act-' + act}><Critter kind={ITEMS[activeMascot(s)].key} hat={ITEMS[activeHat(s)]?.key} mood={mood} glad={joy} /></span>
      {hearts > 0 && <span key={hearts} className="mascot-hearts">💗💕💗</span>}
    </button>
  </>)
}

function Flame() {
  const t = useT()
  const { p, pause } = useGame()
  return (
    <span className={'flame-chip' + (p.todayFed ? ' on' : '')}>
      {pause ? '🏖️' : <FlameGlyph />} {t('us.days', { n: p.streak })}
    </span>
  )
}

function XpBar({ compact }: { compact?: boolean }) {
  const t = useT()
  const nav = useNav()
  const { p } = useGame()
  const pct = p.max ? 100 : ((p.xp - p.from) / Math.max(1, p.to - p.from)) * 100
  return (
    <button className="xp" onClick={() => nav.settings('progress')}>
      <div className="xp-top"><b>{t('us.level', { n: p.level })}{!compact && <> · «{t(`title.${titleOf(p.level)}` as TKey)}»</>}</b><span>{p.max ? '♾️' : t('us.toNext', { n: p.level + 1, x: p.to - p.xp })}</span></div>
      <div className="progress"><i style={{ width: `${pct}%`, '--c': 'var(--orange)' } as CSSProperties} /></div>
      {!compact && <div className="xp-day">{p.dayRaw >= DAY_CAP ? t('pg.capped') : t('pg.today', { x: p.dayXp, cap: DAY_CAP })}</div>}
    </button>
  )
}

export function MoodRow() {
  const s = useApp()
  const t = useT()
  const mine = moodOf(s.moods, s.me)
  const theirs = moodOf(s.moods, other(s.me))
  return (
    <div className="mood-box">
      <div className="mood-row">
        {MOODS.map((m) => (
          <button key={m.value} className={'mood-btn' + (mine?.value === m.value ? ' on' : '')} onClick={() => setMood(m.value)}>
            <span>{m.emoji}</span><small>{t(`mood.${m.value}` as TKey)}</small>
          </button>
        ))}
      </div>
      <div className="mood-partner">
        {t('us.partnerMood', { name: s.users[other(s.me)].name })}: {theirs ? `${moodEmoji(theirs.value)} ${t(`mood.${theirs.value}` as TKey)}` : t('us.noMood')}
      </div>
    </div>
  )
}

/** Compact card on Today: mascot, flame, level and today's quests at a glance. */
export function RitualCard() {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const { g, p, marks, quests, mood } = useGame()
  const voice = useVoice()
  if (!g.enabled || (!g.mascot && !g.quests)) return null
  const said = voice && (mood === 'happy' ? voice.say('glad', new Date().getDate()) : voice.say(mood))
  const done = quests.filter((q) => marks.has(q.id)).length
  return (
    <div className="section">
      <div className="list ritual-card" role="button" onClick={() => nav.open('us')}>
        <div className="rc-visual">{g.mascot ? <MascotView onTap={() => nav.open('us')} /> : <span className="rc-flame"><G e="🔥" /></span>}</div>
        <div className="rc-info">
          <div className="rc-line"><b>{g.mascot ? mascotName(s, t) : t('us.tab.ritual')}</b><Flame /></div>
          {said ? <span className="rc-say">«{said}»</span> : <span className="rc-sub">{p.todayFed ? t('us.fedToday') : t('us.notYet')}</span>}
          <XpBar compact />
          {g.quests && <span className="rc-sub"><Icon name="check" className="pic" /> {t('us.quests')}: {done}/{quests.length}</span>}
          {notesOf(s).unread.length > 0 && <span className="rc-sub rc-note"><G e="💌" /> {t('note.newFrom', { name: s.users[notesOf(s).unread[0].createdBy].name })}</span>}
        </div>
      </div>
    </div>
  )
}

/* ---------- the screen ---------- */
/** What is open under the tiles; one thing at a time, so the screen never shows everything at once. */
type Shelf = 'quests' | 'rewards' | 'flame'
const SHELF_KEY = 'familyhub:us-tab'
const readShelf = (): Shelf => { try { const v = localStorage.getItem(SHELF_KEY); return v === 'rewards' || v === 'flame' ? v : 'quests' } catch { return 'quests' } }

/** Warm things we do for each other: notes, blind dates, the weekly talk, an evening. */
function ForUs() {
  const s = useApp()
  const n = notesOf(s)
  return (
    <>
      <Tiles kind="together" />
      {n.unread.length + n.pending.length + n.history.length > 0 && <LoveNotesSection />}
      <BlindSection />
      <CheckinSection />
    </>
  )
}

/** The mascot's room: it lives here, answers when petted and shows how the day is going. */
function Room() {
  const s = useApp()
  const t = useT()
  const { g, p, stage, taps, mood } = useGame()
  const scene = activeScene(s)
  const mine = taps[s.me], partner = other(s.me)
  const pet = () => (document.querySelector('.room .mascot-view') as HTMLElement | null)?.click()
  return (
    <div className="section">
      <div className="list room">
        <SceneView id={scene} className={'mascot-scene' + (scene === 'scene:none' ? ' home' : '')}>
          {scene === 'scene:none' && <><i className="room-window" aria-hidden /><i className="room-floor" aria-hidden /><i className="room-rug" aria-hidden /><span className="room-plant" aria-hidden><Art g="🪴" /></span><span className="room-lamp" aria-hidden><Art g="lamp" /></span></>}
          <MascotView big onTap={g.taps ? tap : undefined} />
        </SceneView>
        <div className="room-info">
          <div className="room-line"><b>{mascotName(s, t)}</b><Flame /></div>
          <span>{MASCOT_STAGES[stage].badge} {t(`mstage.${stage}` as TKey)} · {t(`mascot.${mood}` as TKey)}</span>
          <XpBar />
          {g.taps && <div className="step-btns">
            <button className="step-btn go" onClick={pet}><G e="💗" /> {t('us.pet')}</button>
            <span className="room-taps">{mine >= TAP_GOAL && taps[partner] >= TAP_GOAL ? t('us.tapsDone') : t('us.tapsNow', { a: mine, b: taps[partner], n: TAP_GOAL, name: s.users[partner].name })}</span>
          </div>}
          {p.streak === 0 && !g.taps && <span>{t('us.notYet')}</span>}
        </div>
      </div>
    </div>
  )
}

export default function Us({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const { g, p, quests, marks, pause } = useGame()
  const [how, setHow] = useState(false)
  const [shelf, setShelf] = useState<Shelf>(() => { const v = readShelf(); return v === 'quests' && !g.quests ? 'flame' : v })
  const pick = (x: Shelf) => { haptic('select'); setShelf(x); try { localStorage.setItem(SHELF_KEY, x) } catch { /* ignore */ } }
  const d = today()

  // With the ritual switched off the warm things stay: notes, blind dates, the weekly talk.
  if (!g.enabled) {
    return (
      <Screen title={t('mod.us')} accent="us" back={back}>
        <Section header={t('us.mood')}><MoodRow /></Section>
        <ForUs />
        <Section footer={t('us.off')}><Row icon="⚙️" title={t('us.settings')} chevron onClick={() => nav.settings('game')} /></Section>
      </Screen>
    )
  }

  const toggleQuest = (id: string) => update((st) => {
    const ref = `${d}:${id}`
    if (st.acts.some((a) => a.id === `act:quest:${ref}`)) unaward(st, 'quest', ref); else award(st, 'quest', ref)
  })
  const days = Array.from({ length: 14 }, (_, i) => addDays(d, i - 13))
  const done = quests.filter((q) => marks.has(q.id)).length
  const tile = (id: Shelf, emoji: string, title: string, sub: string) => (
    <button className={'us-tile' + (shelf === id ? ' on' : '')} aria-pressed={shelf === id} onClick={() => pick(id)}><span><G e={emoji} /></span><b>{title}</b><small>{sub}</small></button>
  )

  return (
    <Screen title={g.mascot ? t('us.home', { name: mascotName(s, t) }) : t('mod.us')} accent="us" back={back}>
      {g.mascot ? <Room /> : <div className="us-card"><div className="room-line"><b>{t('us.tab.ritual')}</b><Flame /></div><XpBar /></div>}
      <Section header={t('us.mood')}><MoodRow /></Section>
      <FirstSteps />

      <div className="us-tiles">
        {g.quests && tile('quests', '🎯', t('us.quests'), t('us.ofN', { n: done, all: quests.length }))}
        <button className="us-tile" onClick={() => openCollection(nav, 'look')}><span><G e="🎩" /></span><b>{t('us.wardrobe')}</b><small>{t('us.wardrobeSub')}</small></button>
        {tile('rewards', '🏆', t('us.tab.rewards'), t('us.level', { n: p.level }))}
        {tile('flame', '🔥', t('us.flameTile'), t('us.days', { n: p.streak }))}
      </div>

      {shelf === 'quests' && g.quests && <>
        <Section header={t('us.quests')} footer={t('us.questsHint')}
          action={<button onClick={() => { haptic('select'); update((st) => { const n = st.game.shuffle?.date === d ? st.game.shuffle.n : 0; st.game.shuffle = { date: d, n: n + 1 } }) }}>↻ {t('us.another')}</button>}>
          {quests.map((q) => {
            const m = marks.get(q.id)
            return <Row key={q.id} left={<Check on={!!m} onChange={() => toggleQuest(q.id)} color="var(--orange)" />}
              title={<><span className="quest-kind">{QUEST_ICON[q.mode]}</span>{questText(q, s.lang)}</>} dim={!!m} sub={m ? `${s.users[m.createdBy].emoji} ${s.users[m.createdBy].name} · +5 XP` : undefined}
              onClick={() => toggleQuest(q.id)} />
          })}
        </Section>
        <MarathonCard />
      </>}

      {shelf === 'rewards' && <>
        <RewardTrack />
        <Tiles kind="rewards" />
        <Section header={t('us.stats')}>
          <div className="hero-row us-stats">
            <div><div className="hero-num">{p.actions}</div><div className="hero-lbl">{t('us.actions')}</div></div>
            <div><div className="hero-num">{p.fed.size}</div><div className="hero-lbl">{t('us.fedDays')}</div></div>
            <div><div className="hero-num">{p.best}</div><div className="hero-lbl">{t('us.bestFlame')}</div></div>
          </div>
        </Section>
      </>}

      {shelf === 'flame' && <>
        <Section header={t('us.week')} footer={`${t('us.legend')} · ${t('us.freezes', { n: p.freezesLeft, m: FREEZES_PER_MONTH })}`}>
          <div className="week-strip">
            {days.map((x) => (
              <div key={x} className={'ws-day' + (x === d ? ' today' : '')}>
                <span>{p.fed.has(x) ? '🔥' : p.frozen.has(x) ? '❄️' : p.paused.has(x) ? '🏖️' : '·'}</span>
                <small>{fmtDate(x, s.lang, { weekday: 'narrow' })}</small>
              </div>
            ))}
          </div>
          {pause && <Row icon="🏖️" title={t('us.pausedTill', { date: fmtDate(pause.to, s.lang) })} />}
          <Row icon="💗" title={p.todayFed ? t('us.fedToday') : t('us.notYet')} />
          <Row icon="🏅" title={t('us.best', { n: p.best })} />
        </Section>
      </>}

      <ForUs />

      <Section>
        <Row icon="❓" title={t('us.how')} chevron onClick={() => setHow(true)} />
        <Row icon="⚙️" title={t('set.game')} chevron onClick={() => nav.settings('game')} />
      </Section>

      {how && (
        <Sheet title={t('us.how')} onClose={() => setHow(false)}>
          <Section>
            <Row icon="🔥" title={<span style={{ fontWeight: 400 }}>{t('us.how1')}</span>} />
            <Row icon="❄️" title={<span style={{ fontWeight: 400 }}>{t('us.how2', { n: FREEZES_PER_MONTH })}</span>} />
            <Row icon="⭐" title={<span style={{ fontWeight: 400 }}>{t('us.how3')}</span>} />
            <Row icon="💗" title={<span style={{ fontWeight: 400 }}>{t('us.how4')}</span>} />
          </Section>
          <Section footer={t('us.howFeed')}><Row icon="💗" title={t('us.fedToday')} /></Section>
        </Sheet>
      )}
    </Screen>
  )
}

/** A small celebration when the couple reaches a new level, and a big one at 7 / 30 / 100 / 365 days of flame
 *  (per device, so each phone shows it once; a fresh install starts quietly from where the couple is). */
export function useLevelUp() {
  const t = useT()
  const s = useApp()
  const { p, g } = useGame()
  const [milestone, setMilestone] = useState(0)
  useEffect(() => {
    if (!g.enabled) return
    const key = 'familyhub:flame'
    const reached = FLAME_MILESTONES.filter((m) => p.streak >= m).pop() ?? 0
    let seen: number | null = null
    try { const v = localStorage.getItem(key); seen = v == null ? null : Number(v) } catch { /* ignore */ }
    if (seen != null && reached > seen) { setMilestone(reached); haptic('reward') }
    if (seen == null || reached > seen) { try { localStorage.setItem(key, String(reached)) } catch { /* ignore */ } }
  }, [p.streak, g.enabled]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!g.enabled) return
    const key = 'familyhub:level'
    let seen = 0
    try { seen = Number(localStorage.getItem(key) ?? 0) } catch { /* ignore */ }
    if (seen && p.level > seen) {
      const stageUp = mascotStage(p.level) > mascotStage(seen) && g.mascot
      toast(stageUp ? `${ITEMS[activeMascot(s)].emoji} ${t('us.stageUp', { stage: t(`mstage.${mascotStage(p.level)}` as TKey) })}` : `🎉 ${t('us.levelUp', { n: p.level })}`)
      haptic()
    }
    try { localStorage.setItem(key, String(p.level)) } catch { /* ignore */ }
  }, [p.level, g.enabled]) // eslint-disable-line react-hooks/exhaustive-deps
  return { milestone, dismiss: () => setMilestone(0) }
}

/** Confetti and a big flame for 7 / 30 / 100 / 365 days in a row. */
export function Celebration({ n, onClose }: { n: number; onClose: () => void }) {
  const t = useT()
  const bits = ['🎉', '✨', '🔥', '💛', '🎊', '💞']
  return createPortal(
    <div className="celebrate" onClick={onClose}>
      <div className="ambient" aria-hidden>
        {Array.from({ length: 26 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, fontSize: 16 + (i % 4) * 6,
            '--anim': 'amb-fall', '--dur': `${3 + (i % 5) * 0.7}s`, '--delay': `${-(i % 7) * 0.45}s`, '--dx': `${((i % 9) - 4) * 14}px` } as CSSProperties}>{bits[i % bits.length]}</i>
        ))}
      </div>
      <div className="celebrate-card" onClick={(e) => e.stopPropagation()}>
        <div className="celebrate-flame"><G e="🔥" /><b>{n}</b></div>
        <h2>{t('us.milestone', { n })}</h2>
        <p>{t(`us.milestone${n}` as TKey)}</p>
        <button className="glass-btn lg tint" onClick={onClose}>{t('us.hooray')}</button>
      </div>
    </div>,
    document.body,
  )
}