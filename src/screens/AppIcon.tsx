import { Fragment, useState } from 'react'
import { update, useApp } from '../store'
import { useT } from '../i18n'
import { Icon } from '../icons'
import { Section, Sheet, haptic, toast } from '../ui'
import type { Skin } from '../types'
import { askedLook, deviceOf, iconOf, iconThumb, iconUrl, installed, safariUrl } from '../lib/appicon'
import { CLAY_ICONS, CRAFT_ICONS, LOOK_ICONS, PET_ICONS, type IconId } from '../lib/iconlist'
import { ITEMS, itemName } from '../lib/catalog'
import { inTelegram } from '../lib/telegram'

const GROUPS: { id: 'pets' | 'clay' | 'craft' | 'look'; icons: readonly IconId[] }[] = [
  { id: 'pets', icons: PET_ICONS }, { id: 'clay', icons: CLAY_ICONS }, { id: 'craft', icons: CRAFT_ICONS }, { id: 'look', icons: LOOK_ICONS },
]
type Named = (typeof CLAY_ICONS)[number] | (typeof CRAFT_ICONS)[number]
const isLook = (x: IconId): x is Skin => (LOOK_ICONS as readonly IconId[]).includes(x)

/** Settings → Look: the app's icon, the choice of another one, and how to get it onto this very device. */
export function IconCard() {
  const s = useApp()
  const t = useT()
  const [open, setOpen] = useState<'pick' | 'set' | null>(null)
  if (inTelegram()) return null
  const icon = iconOf(s.design)
  const dev = deviceOf(), url = safariUrl(icon), app = installed()
  const name = (x: IconId) => (isLook(x) ? t(`lk.${x}`) : ITEMS[`mascot:${x}`] ? itemName(ITEMS[`mascot:${x}`], s.lang) : t(`ai.n.${x as Named}`))
  const set = (x: IconId) => { haptic('select'); update((st) => { st.design = { ...st.design, icon: x } }) }
  const copy = async () => { try { await navigator.clipboard.writeText(url); toast(t('copied')) } catch { toast(url) } }
  const steps = [...(app ? [t('ai.s1')] : []), t('ai.s2'), t('ai.s3'), t('ai.s4')]
  const tile = (x: IconId) => (
    <button key={x} role="radio" aria-checked={x === icon} className={'ai-tile' + (x === icon ? ' on' : '')} onClick={() => set(x)}>
      <img src={iconThumb(x)} alt="" /><small>{name(x)}</small>
    </button>
  )
  return (
    <>
      <div className="ai-card" key={icon}>
        <img src={iconThumb(icon)} alt="" />
        <div><b>{t('ai.title')}</b><small>{name(icon)}. {t('ai.ownNote')}</small>
          <button className="chip on" onClick={() => { haptic('select'); setOpen('pick') }}>{t('ai.pick')}</button>
        </div>
      </div>
      {open === 'pick' && (
        <Sheet title={t('ai.title')} onClose={() => setOpen(null)}>
          <figure className="ai-now" key={icon}><img src={iconUrl(icon, 512)} style={{ backgroundImage: `url(${iconThumb(icon)})` }} alt="" /><figcaption>Family Hub</figcaption></figure>
          <p className="ai-note" role="status">{t('ai.ownNote')} {t(`ai.${dev}`)}</p>
          <div role="radiogroup" aria-label={t('ai.title')}>
            {GROUPS.map((g) => (
              <Fragment key={g.id}><h3 className="ai-h">{t(`ai.g.${g.id}`)}</h3><div className="ai-grid">{g.icons.map(tile)}</div></Fragment>
            ))}
          </div>
          {dev === 'ios' && <button className="chip on ai-put" onClick={() => { haptic('select'); setOpen('set') }}>{t('ai.set')}</button>}
        </Sheet>
      )}
      {open === 'set' && (
        <Sheet title={t('ai.set')} onClose={() => setOpen(null)}>
          <img className="ai-big" src={iconUrl(icon, 512)} alt="" />
          <ol className="ai-steps">{steps.map((x) => <li key={x}>{x}</li>)}</ol>
          {app && <Section>
            <a className="row tap accent" href={'x-safari-' + url}>{t('ai.open')}</a>
            <button className="row tap accent" onClick={copy}>{t('ai.copy')}</button>
          </Section>}
        </Sheet>
      )}
    </>
  )
}

/** Over the page opened in Safari for a new icon: what to press there. */
export function IconHint() {
  const t = useT()
  const [icon, setIcon] = useState(askedLook)
  if (!icon || installed() || inTelegram()) return null
  const close = () => {
    const q = new URLSearchParams(location.search); q.delete('look')
    history.replaceState(history.state, '', location.pathname + (q.toString() ? `?${q}` : ''))
    setIcon(null)
  }
  return (
    <div className="ai-hint" role="dialog" aria-label={t('ai.title')}>
      <img src={iconUrl(icon)} alt="" />
      <div><b>{t('ai.ready')}</b><small>{t(deviceOf() === 'ios' ? 'ai.s2' : 'ai.other')}</small></div>
      <button aria-label={t('ai.close')} onClick={close}><Icon name="close" /></button>
    </div>
  )
}
