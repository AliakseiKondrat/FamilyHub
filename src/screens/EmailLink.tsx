import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { G } from '../icons'
import { Row, Section, Sheet, toast } from '../ui'
import { attachEmail, useSync } from '../sync'
import { telegramLinkCode, telegramOnly, telegramStatus } from '../lib/telegram'
import { errKey } from './Login'

/** Settings, for people who came through Telegram only: add an email, so the same couple opens on the site too. */
export function EmailLinkSection() {
  const t = useT()
  const sync = useSync()
  const [open, setOpen] = useState(false)
  // The sheet stays until it closes itself: the address changes the moment the server is done.
  if (!telegramOnly(sync.email) && !open) return null
  return <>
    <Section className="compact" footer={t('em.hint')}>
      <Row icon="📧" title={t('em.link')} chevron onClick={() => setOpen(true)} />
    </Section>
    {open && <EmailLinkSheet onClose={() => setOpen(false)} />}
  </>
}

/**
 * «Link Telegram»: a real link to the bot with a one-time code, fetched before the tap — Safari blocks a window opened
 * after a request. Codes live 15 minutes, so a page left open gets a new one.
 */
export function TelegramLinkButton() {
  const t = useT()
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let gone = false
    const load = () => telegramLinkCode().then((r) => { if (!gone) { setUrl(r.url ?? null); setError(r.url ? '' : r.error ?? 'Telegram') } })
    load()
    const every = setInterval(load, 10 * 60000)
    return () => { gone = true; clearInterval(every) }
  }, [])
  if (url) return <a className="row tap accent" href={url} target="_blank" rel="noreferrer"><G e="✈️" /> {t('tgc.link')}</a>
  return <button className="row tap accent" disabled={!error} onClick={() => toast(error === 'not configured' ? t('tgc.noBot') : '⚠︎ ' + error)}><G e="✈️" /> {t('tgc.link')}</button>
}

/** Settings, for people with an email: link Telegram here too, next to the invites (it also lives in Notifications). */
export function TelegramLinkSection() {
  const t = useT()
  const sync = useSync()
  const byEmail = !!sync.email && !telegramOnly(sync.email)
  const [st, setSt] = useState<{ linked?: boolean; bot?: string | null; error?: string } | null>(null)
  useEffect(() => {
    if (!byEmail) return
    const refresh = () => { if (document.visibilityState === 'visible') telegramStatus().then(setSt) }
    refresh()
    // Back from the bot: check again.
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [byEmail])
  if (!byEmail || !st || st.error) return null
  return (
    <Section className="compact" footer={st.linked ? undefined : t('em.tgHint')}>
      {st.linked
        ? <Row icon="✈️" title="Telegram" sub={`✓ ${t('tgc.linked')}${st.bot ? ` · @${st.bot}` : ''}`} />
        : <TelegramLinkButton />}
    </Section>
  )
}

function EmailLinkSheet({ onClose }: { onClose: () => void }) {
  const t = useT()
  const sync = useSync()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null)
  const ready = /\S+@\S+\.\S+/.test(email) && password.length >= 6 && !busy
  const go = async () => {
    // Edits that haven't reached the server yet belong to the old sign-in: let them through first.
    if (!sync.online || sync.pending) { setMsg({ text: t(sync.online ? 'em.wait' : 'login.err.net') }); return }
    setBusy(true); setMsg(null)
    const r = await attachEmail(email.trim().toLowerCase(), password).catch((e) => ({ error: String(e) } as { ok?: true; confirm?: true; error?: string }))
    setBusy(false)
    if (r.ok) { toast(t('em.done')); onClose(); return }
    if (r.confirm) { setMsg({ text: t('em.confirm', { email: email.trim() }), ok: true }); return }
    const e = r.error ?? '?'
    const k = e === 'both in couples' ? 'em.both' as const : /invalid login credentials/i.test(e) ? 'em.wrong' as const : errKey(e)
    setMsg({ text: k ? t(k) : t('dev.err', { msg: e }) })
  }
  return (
    <Sheet title={`📧 ${t('em.link')}`} onClose={onClose}>
      <Section footer={t('em.text')}>
        <div className="row"><input type="email" autoComplete="email" inputMode="email" placeholder={t('email')} value={email} onChange={(e) => setEmail(e.target.value)} data-autofocus /></div>
        <div className="row"><input type="password" autoComplete="new-password" placeholder={t('password')} value={password}
          onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && ready) go() }} /></div>
      </Section>
      {msg && <div className="section-footer" role="status" style={{ margin: '0 16px 14px', fontSize: 15, color: msg.ok ? 'var(--label)' : 'var(--red, #ff453a)' }}>{msg.ok ? '✉️ ' : '⚠︎ '}{msg.text}</div>}
      <Section><button className="row tap accent" disabled={!ready} style={{ opacity: ready ? 1 : 0.45 }} onClick={go}>{busy ? '…' : t('em.go')}</button></Section>
    </Sheet>
  )
}
