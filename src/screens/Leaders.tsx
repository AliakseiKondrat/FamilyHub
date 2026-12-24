import { useEffect, useState } from 'react'
import { G } from '../icons'
import { useApp } from '../store'
import { useT } from '../i18n'
import { Row, Screen, Section, Segmented, TextRow, haptic, toast } from '../ui'
import { supabase } from '../lib/supabase'
import { SYNC_ENABLED } from '../config'
import { fmtDate, fromISO, today } from '../lib/date'
import { seasonOf } from '../lib/game'
import { progressionOf } from '../lib/progression'

/*
 * Leaderboard, opt-in, by seasons: every month all couples start from zero, so a couple that has played for years has no
 * head start. Only the nickname, emoji, this month's XP and active days are shown. XP is counted by the server from the
 * shared record with the same daily cap, so nobody can inflate it. «Friends» = couples linked to us by invitations.
 */

interface Entry { season: string; place: number; nickname: string; emoji: string; xp: number; days: number; mine: boolean }

const MEDAL = ['🥇', '🥈', '🥉']
/** Days left in the season, today included. */
export const seasonLeft = (d: string) => { const x = fromISO(d); return new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate() - x.getDate() + 1 }

export default function LeadersPage() {
  const s = useApp()
  const t = useT()
  const r = progressionOf(s)
  const [scope, setScope] = useState<'all' | 'friends'>('all')
  const [list, setList] = useState<Entry[] | null>(null)
  const [nick, setNick] = useState(`${s.users.a.name} & ${s.users.j.name}`)
  const [busy, setBusy] = useState(false)
  const d = today()
  // The server decides which month it is; without anybody in the table it is ours.
  const season = list?.[0]?.season ?? d.slice(0, 7)
  const now = list?.filter((e) => e.season === season) ?? []
  const past = [...new Set(list?.map((e) => e.season))].filter((x) => x !== season)
  const monthName = (x: string) => { const n = fmtDate(x + '-01', s.lang, { month: 'long', year: x.slice(0, 4) === d.slice(0, 4) ? undefined : 'numeric' }); return n[0].toUpperCase() + n.slice(1) }
  const me = now.find((e) => e.mine)

  const load = async () => {
    if (!supabase) { setList([]); return }
    const { data, error } = await supabase.rpc('leaderboard_seasons', { p_friends: scope === 'friends' })
    // A server that does not know seasons yet: our own month is counted here, without a place.
    if (error?.code === 'PGRST202') {
      const old = await supabase.rpc('leaderboard_list', { p_friends: scope === 'friends' })
      const us = (old.data as { nickname: string; emoji: string; mine: boolean }[] | null)?.find((e) => e.mine)
      setList(us ? [{ ...seasonOf(s.acts, d.slice(0, 7)), season: d.slice(0, 7), place: 0, nickname: us.nickname, emoji: us.emoji, mine: true }] : [])
      return
    }
    if (error) { toast('⚠︎ ' + error.message); setList([]); return }
    setList(data as Entry[])
  }
  useEffect(() => { load() }, [scope]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (me) setNick(me.nickname) }, [me?.nickname])

  const join = async () => {
    setBusy(true)
    const { error } = await supabase!.rpc('leaderboard_join', { p_nickname: nick.trim(), p_emoji: s.users.a.emoji + s.users.j.emoji, p_flame: r.p.best, p_stamps: r.m.stamps.length })
    setBusy(false)
    if (error) { toast('⚠︎ ' + error.message); return }
    haptic('reward'); toast(t('lb.joined')); load()
  }
  const leave = async () => {
    setBusy(true)
    await supabase!.rpc('leaderboard_leave')
    setBusy(false); load()
  }

  if (!SYNC_ENABLED) return <Screen title={t('lb.title')} back accent="us"><Section footer={t('lb.offline')}><Row icon="🏆" title={t('lb.title')} /></Section></Screen>
  return (
    <Screen title={t('lb.title')} back accent="us" subtitle={t('lb.sub')}>
      <Segmented value={scope} onChange={setScope} options={[{ value: 'all', label: t('lb.all') }, { value: 'friends', label: t('lb.friends') }]} />
      <div className="lb-season">
        <div><b>{t('lb.season', { m: monthName(season) })}</b><span>{t('lb.left', { n: seasonLeft(d) })}</span></div>
        <span className="col-bar"><i style={{ width: `${100 - ((seasonLeft(d) - 1) / 31) * 100}%` }} /></span>
        <small>{t('lb.fair')}</small>
      </div>
      <Section footer={scope === 'friends' ? t('lb.friendsHint') : t('lb.hint')}>
        {list === null ? <Row title="…" />
          : now.length === 0 ? <Row icon="🏆" title={t('lb.empty')} />
          : now.map((e) => <Place key={e.place + e.nickname} e={e} />)}
      </Section>
      {past.map((x) => (
        <Section key={x} header={`🏆 ${monthName(x)}`}>
          {list!.filter((e) => e.season === x).map((e) => <Place key={e.place + e.nickname} e={e} />)}
        </Section>
      ))}
      <Section header={t('lb.us')} footer={t('lb.privacy')}>
        <TextRow placeholder={t('lb.nick')} value={nick} onChange={setNick} />
        {me
          ? <>
              <button className="row tap accent" disabled={busy || !nick.trim()} onClick={join}><G e="💾" /> {t('lb.save')}</button>
              <button className="row tap destructive" disabled={busy} onClick={leave}>{t('lb.leave')}</button>
            </>
          : <button className="row tap accent" disabled={busy || !nick.trim()} onClick={join}><G e="🏆" /> {t('lb.join')}</button>}
      </Section>
    </Screen>
  )
}

function Place({ e }: { e: Entry }) {
  const t = useT()
  return <Row icon={<span className="lb-rank">{e.place ? MEDAL[e.place - 1] ?? e.place : '⭐'}</span>}
    title={<span className={e.mine ? 'lb-me' : undefined}>{e.emoji} {e.nickname}</span>}
    sub={t('lb.days', { n: e.days })} detail={`${e.xp} XP`} />
}
