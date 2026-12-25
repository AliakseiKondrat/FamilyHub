import { useState } from 'react'
import { G } from '../icons'
import { update, useApp } from '../store'
import { useT, type TKey } from '../i18n'
import { Check, Section, celebrate, haptic } from '../ui'
import { ms } from '../lib/feel'
import { Icon } from '../icons'
import type { Character, Skin } from '../types'
import { IconCard } from './AppIcon'

/*
 * Settings → Look and character. The look (material, shapes, type) and the character (movement, vibration)
 * are picked separately, so any pair works; a tiny drawn phone shows each look in the colours it brings.
 */
export const SKINS: Skin[] = ['glass', 'paper', 'magazine', 'midnight', 'clay', 'nordic']
export const CHARACTERS: { id: Character; emoji: string }[] = [
  { id: 'now', emoji: '🙂' }, { id: 'calm', emoji: '🌿' }, { id: 'lively', emoji: '⚡️' }, { id: 'cozy', emoji: '🧸' },
]

/** A drawn phone: header, title, two cards and the bar, painted by .lk-<skin> in moods.css. */
function Mini({ skin }: { skin: Skin }) {
  return (
    <span className={`lk lk-${skin}`} aria-hidden>
      <i className="lk-top" /><b>Аа</b>
      <span className="lk-card"><i /><i /></span><span className="lk-card"><i /><i /></span>
      <span className="lk-bar"><i /><i /><i /><i /></span>
    </span>
  )
}

/** Signs of the interface: one line like in the bottom bar, or emoji. Both are shown as they will look. */
export function IconsPicker() {
  const s = useApp()
  const t = useT()
  const now = s.design.icons ?? 'line'
  const set = (icons: 'line' | 'emoji') => { haptic('select'); update((st) => { st.design = { ...st.design, icons } }) }
  return (
    <div className="lk-moods two" role="radiogroup" aria-label={t('lk.icons')}>
      <button role="radio" aria-checked={now === 'line'} className={'lk-mood' + (now === 'line' ? ' on' : '')} onClick={() => set('line')}>
        <span className="ic-demo"><Icon name="cart" /><Icon name="wallet" /><Icon name="pot" /><Icon name="gift" /></span><strong>{t('lk.i.line')}</strong><small>{t('lk.i.lineSub')}</small>
      </button>
      <button role="radio" aria-checked={now === 'emoji'} className={'lk-mood' + (now === 'emoji' ? ' on' : '')} onClick={() => set('emoji')}>
        <span className="ic-demo">🛒💰🍳🎁</span><strong>{t('lk.i.emoji')}</strong><small>{t('lk.i.emojiSub')}</small>
      </button>
    </div>
  )
}

export function LookPicker() {
  const s = useApp()
  const t = useT()
  const skin = s.design.skin ?? 'glass'
  const mood = s.design.mood ?? 'now'
  const [demo, setDemo] = useState(false)
  const setSkin = (v: Skin) => { haptic('select'); update((st) => { st.design = { ...st.design, skin: v } }) }
  const setMood = (v: Character, el: HTMLElement) => {
    update((st) => { st.design = { ...st.design, mood: v } })
    // Let the new character introduce itself right away.
    setTimeout(() => celebrate(el), ms(120))
  }
  return (
    <>
      <div className="set-sub"><G e="🪞" /> {t('lk.skin')}</div>
      <div className="lk-row" role="radiogroup" aria-label={t('lk.skin')}>
        {SKINS.map((x) => (
          <button key={x} role="radio" aria-checked={x === skin} className={'lk-pick' + (x === skin ? ' on' : '')} onClick={() => setSkin(x)}>
            <Mini skin={x} />
            <strong>{t(`lk.${x}` as TKey)}</strong>
            <small>{t(`lk.${x}Sub` as TKey)}</small>
          </button>
        ))}
      </div>
      <div className="section-footer lk-note">{t('lk.themeNote')}</div>
      <IconCard />
      <div className="set-sub"><G e="🎭" /> {t('lk.mood')}</div>
      <div className="lk-moods" role="radiogroup" aria-label={t('lk.mood')}>
        {CHARACTERS.map((x) => (
          <button key={x.id} role="radio" aria-checked={x.id === mood} className={'lk-mood' + (x.id === mood ? ' on' : '')} onClick={(e) => setMood(x.id, e.currentTarget)}>
            <span>{x.emoji}</span>
            <strong>{t(`lk.m.${x.id}` as TKey)}</strong>
            <small>{t(`lk.m.${x.id}Sub` as TKey)}</small>
          </button>
        ))}
      </div>
      <Section className="compact" footer={t('lk.tryHint')}>
        <div className="row with-check">
          <Check on={demo} onChange={() => setDemo(!demo)} />
          <span className="label">{t('lk.try')}</span>
        </div>
      </Section>
    </>
  )
}
