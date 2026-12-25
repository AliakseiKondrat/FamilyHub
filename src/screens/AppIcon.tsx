import { useState } from 'react'
import { useApp } from '../store'
import { useT } from '../i18n'
import { Icon } from '../icons'
import { Section, Sheet, haptic, toast } from '../ui'
import { askedLook, deviceOf, iconUrl, installed, safariUrl } from '../lib/appicon'
import { inTelegram } from '../lib/telegram'

/** Settings → Look: the icon that goes with the chosen look, and how to get it onto this very device. */
export function IconCard() {
  const s = useApp()
  const t = useT()
  const [open, setOpen] = useState(false)
  if (inTelegram()) return null
  const skin = s.design.skin ?? 'glass', dev = deviceOf(), url = safariUrl(skin), app = installed()
  const copy = async () => { try { await navigator.clipboard.writeText(url); toast(t('copied')) } catch { toast(url) } }
  const steps = [...(app ? [t('ai.s1')] : []), t('ai.s2'), t('ai.s3'), t('ai.s4')]
  return (
    <>
      <div className="ai-card" key={skin}>
        <img src={iconUrl(skin)} alt="" />
        <div><b>{t('ai.title')}</b><small>{t(`ai.${dev}`)}</small>
          {dev === 'ios' && <button className="chip on" onClick={() => { haptic('select'); setOpen(true) }}>{t('ai.set')}</button>}
        </div>
      </div>
      {open && (
        <Sheet title={t('ai.set')} onClose={() => setOpen(false)}>
          <img className="ai-big" src={iconUrl(skin, 512)} alt="" />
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
  const [skin, setSkin] = useState(askedLook)
  if (!skin || installed() || inTelegram()) return null
  const close = () => {
    const q = new URLSearchParams(location.search); q.delete('look')
    history.replaceState(history.state, '', location.pathname + (q.toString() ? `?${q}` : ''))
    setSkin(null)
  }
  return (
    <div className="ai-hint" role="dialog" aria-label={t('ai.title')}>
      <img src={iconUrl(skin)} alt="" />
      <div><b>{t('ai.ready')}</b><small>{t(deviceOf() === 'ios' ? 'ai.s2' : 'ai.other')}</small></div>
      <button aria-label={t('ai.close')} onClick={close}><Icon name="close" /></button>
    </div>
  )
}
