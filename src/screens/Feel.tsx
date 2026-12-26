import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { G, Icon, ModIcon } from '../icons'
import { useApp } from '../store'
import { moduleLabel, useT } from '../i18n'
import { Check, Section, Sheet, Swipe, celebrate, haptic } from '../ui'
import { ms } from '../lib/feel'
import type { Character, ModuleId } from '../types'
import { MascotFace } from './Voice'
import { activeHat, activeMascot } from '../lib/unlocks'

/*
 * Settings → Look: characters one can touch. Every card shows its character in a small loop, and the ground below
 * is made of the app's own parts (rows, checks, a screen, a window), so it moves and buzzes exactly like the app does.
 */

/** The mascot whole, tall hat and wide tail included: its picture is framed by what is really drawn on it. */
function PeekPet() {
  const s = useApp()
  const el = useRef<HTMLSpanElement>(null)
  const who = `${activeMascot(s)} ${activeHat(s)}`
  useLayoutEffect(() => {
    const svg = el.current?.querySelector('svg'), b = svg?.getBBox?.()
    if (svg && b?.width) svg.setAttribute('viewBox', `${b.x - 3} ${b.y - 3} ${b.width + 6} ${b.height + 6}`)
  }, [who])
  return <span className="md-pet" ref={el}><MascotFace key={who} size={38} /></span>
}

/** A task being ticked off over and over, the way this character does it. */
export function MoodDemo({ id }: { id: Character }) {
  return (
    <span className={`md md-${id}`} aria-hidden>
      <i className="md-check"><Icon name="check" />{id === 'lively' && Array.from({ length: 8 }, (_, i) => <i key={i} className={'md-spark s' + ((i % 3) + 1)} style={{ rotate: `${i * 45}deg` }}><i /></i>)}</i>
      <i className="md-line" />
      {id === 'cozy' && <PeekPet />}
    </span>
  )
}

const ROOMS: ModuleId[] = ['groceries', 'tasks', 'travel']
const EMPTY = [false, false, false]

export function Playground() {
  const s = useApp()
  const t = useT()
  const mood = s.design.mood ?? 'now'
  const [done, setDone] = useState(EMPTY)
  const [gone, setGone] = useState<number | null>(null)
  const [page, setPage] = useState<{ m: ModuleId; out?: boolean } | null>(null)
  const [win, setWin] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const later = useRef<ReturnType<typeof setTimeout>[]>([])
  const after = (f: () => void, n: number) => { later.current.push(setTimeout(f, n)) }
  useEffect(() => () => later.current.forEach(clearTimeout), [])

  const tick = (i: number) => {
    const next = done.map((v, j) => (j === i ? !v : v))
    setDone(next)
    // All three: the way a finished day feels. Then the list is ready to be played with again.
    if (next.every(Boolean)) {
      after(() => { celebrate(box.current, 'reward') }, ms(650))
      after(() => setDone(EMPTY), 2600)
    }
  }
  const drop = (i: number) => { setGone(i); after(() => setGone(null), 1800) }
  const goBack = () => { haptic('tap'); setPage((p) => p && { ...p, out: true }); after(() => setPage(null), ms(330)) }

  return (
    <div className="pg" ref={box}>
      <div className="pg-top"><b>{t('pg.title', { name: t(`lk.m.${mood}`) })}</b>{s.design.reduceMotion && <small>{t('pg.still')}</small>}</div>

      <div className="pg-b">
      <div className="list pg-list">
        {EMPTY.map((_, i) => gone === i ? null : (
          <Swipe key={i} play onDelete={() => drop(i)} onComplete={() => { if (!done[i]) tick(i) }}>
            <div className="row with-check">
              <Check on={done[i]} onChange={() => tick(i)} label={t(`pg.t${i + 1}` as 'pg.t1')} />
              <span className={'label' + (done[i] ? ' pg-done' : '')}>{t(`pg.t${i + 1}` as 'pg.t1')}</span>
            </div>
          </Swipe>
        ))}
      </div>
      <small className="pg-note">{t('pg.swipe')}</small>
      </div>

      <div className="pg-b">
      <div className="list pg-phone">
        <div className={'pg-home' + (page && !page.out ? ' under' : '')} {...(page ? { inert: '' } : {})}>
          {ROOMS.map((m) => (
            <button key={m} className="pg-row" onClick={() => { haptic('tap'); setPage({ m }) }}>
              <span className="row-icon"><ModIcon id={m} /></span><b>{moduleLabel(s, m).title}</b><i>›</i>
            </button>
          ))}
        </div>
        {page && (
          <div className={'pg-page' + (page.out ? ' out' : '')}>
            <button className="pg-back" onClick={goBack} aria-label={t('pg.back')}><Icon name="back" /><b>{moduleLabel(s, page.m).title}</b></button>
            <span className="pg-tile" /><span className="pg-tile" /><span className="pg-tile" />
          </div>
        )}
      </div>
      <small className="pg-note">{t('pg.page')}</small>
      </div>

      <div className="pg-b pg-all">
      <div className="pg-btns">
        <button className="card" onClick={() => haptic('tap')}><G e="👆" />{t('pg.press')}</button>
        <button className="card" onClick={() => { haptic('tap'); setWin(true) }}><G e="🪟" />{t('pg.window')}</button>
        <button className="card" onClick={(e) => celebrate(e.currentTarget, 'reward')}><G e="🏆" />{t('pg.reward')}</button>
      </div>
      <small className="pg-note">{t('pg.touch')}</small>
      </div>

      {win && (
        <Sheet title={t(`lk.m.${mood}`)} onClose={() => setWin(false)}>
          <Section footer={t('pg.windowText')}><div className="row"><span className="label">{t(`lk.m.${mood}Sub`)}</span></div></Section>
        </Sheet>
      )}
    </div>
  )
}
