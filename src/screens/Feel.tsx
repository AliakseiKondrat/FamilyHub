import { useEffect, useRef, useState } from 'react'
import { G, Icon, ModIcon } from '../icons'
import { useApp } from '../store'
import { moduleLabel, useT } from '../i18n'
import { Check, Section, Sheet, Swipe, celebrate, haptic } from '../ui'
import { PATTERNS, ms, type Feel } from '../lib/feel'
import type { Character, ModuleId } from '../types'
import { MascotFace } from './Voice'

/*
 * Settings → Look: characters one can touch. Every card shows its character in a small loop, and the ground below
 * is made of the app's own parts (rows, checks, a screen, a window), so it moves and buzzes exactly like the app does.
 */

/** A task being ticked off over and over, the way this character does it. */
export function MoodDemo({ id }: { id: Character }) {
  return (
    <span className={`md md-${id}`} aria-hidden>
      <i className="md-check"><Icon name="check" />{id === 'lively' && Array.from({ length: 8 }, (_, i) => <i key={i} className="md-spark" style={{ rotate: `${i * 45}deg` }}><i /></i>)}</i>
      <i className="md-line" />
      {id === 'cozy' && <span className="md-pet"><MascotFace size={38} /></span>}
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
  const [feel, setFeel] = useState<{ k: Feel; n: number }>({ k: 'done', n: 0 })
  const box = useRef<HTMLDivElement>(null)
  const later = useRef<ReturnType<typeof setTimeout>[]>([])
  const after = (f: () => void, n: number) => { later.current.push(setTimeout(f, n)) }
  useEffect(() => () => later.current.forEach(clearTimeout), [])
  const felt = (k: Feel) => setFeel((x) => ({ k, n: x.n + 1 }))

  const tick = (i: number) => {
    const next = done.map((v, j) => (j === i ? !v : v))
    setDone(next)
    felt(next[i] ? 'done' : 'select')
    // All three: the way a finished day feels. Then the list is ready to be played with again.
    if (next.every(Boolean)) {
      after(() => { celebrate(box.current, 'reward'); felt('reward') }, ms(650))
      after(() => setDone(EMPTY), 2600)
    }
  }
  const drop = (i: number) => { felt('delete'); setGone(i); after(() => setGone(null), 1800) }
  const goBack = () => { haptic('tap'); felt('tap'); setPage((p) => p && { ...p, out: true }); after(() => setPage(null), ms(330)) }

  const beat = s.design.haptics ? PATTERNS[mood][feel.k] : []
  return (
    <div className="pg" ref={box}>
      <div className="pg-top"><b>{t('pg.title', { name: t(`lk.m.${mood}`) })}</b><small>{t(`pg.${mood}`)}</small></div>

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
            <button key={m} className="pg-row" onClick={() => { haptic('tap'); felt('tap'); setPage({ m }) }}>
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
      <small className="pg-note">{t('pg.touch')}</small>
      <div className="pg-btns">
        <button className="card" onClick={() => { haptic('tap'); felt('tap') }}><G e="👆" />{t('pg.press')}</button>
        <button className="card" onClick={() => { haptic('tap'); felt('tap'); setWin(true) }}><G e="🪟" />{t('pg.window')}</button>
        <button className="card" onClick={(e) => { celebrate(e.currentTarget, 'reward'); felt('reward') }}><G e="🏆" />{t('pg.reward')}</button>
      </div>
      </div>

      <div className="pg-vib" role="status">
        <span>{t('pg.vib')} · {t(`pg.f.${feel.k}`)}</span>
        {beat.length
          ? <span className="pg-wave" key={feel.n}>{beat.map((v, i) => <i key={i} className={i % 2 ? 'gap' : ''} style={{ width: i % 2 ? 4 + v / 6 : 6 + v, animationDelay: `${beat.slice(0, i).reduce((a, b) => a + b, 0) * 1.6}ms` }} />)}</span>
          : <em>{t(s.design.haptics ? 'pg.silent' : 'pg.off')}</em>}
      </div>
      {s.design.reduceMotion && <small className="pg-note">{t('pg.still')}</small>}

      {win && (
        <Sheet title={t(`lk.m.${mood}`)} onClose={() => setWin(false)}>
          <Section footer={t('pg.windowText')}><div className="row"><span className="label">{t(`lk.m.${mood}Sub`)}</span></div></Section>
        </Sheet>
      )}
    </div>
  )
}
