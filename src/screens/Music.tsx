import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { G } from '../icons'
import { safeUrl } from '../lib/link'
import { base, getState, other, update, useApp, visible } from '../store'
import { moduleLabel, useT, type TKey } from '../i18n'
import { Avatar, Empty, Icon, Row, Screen, Section, Sheet, Swipe, TextRow, VisibilityFields, haptic, toast } from '../ui'
import type { Track, TrackMoment, UserId } from '../types'
import { API_BASE } from '../lib/widget'
import { CoverBox, CoverPicker, useCoverUrl } from '../cover'

/* ---------- Apple's public iTunes Search API: covers + 30-second previews, no key needed ---------- */
export interface ItunesSong { trackId: number; trackName: string; artistName: string; collectionName?: string; artworkUrl100?: string; previewUrl?: string; trackViewUrl?: string }

export async function searchSongs(q: string): Promise<ItunesSong[]> {
  const country = getState().country === 'ES' ? 'es' : 'pl'
  const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=15&country=${country}`)
  if (!r.ok) return []
  return (await r.json()).results ?? []
}
const bigArt = (url?: string) => url?.replace(/\d+x\d+bb/, '600x600bb')

export function fromItunes(me: UserId, x: ItunesSong): Track {
  return { ...base(me), title: x.trackName, artist: x.artistName, album: x.collectionName, artwork: bigArt(x.artworkUrl100), preview: x.previewUrl, url: x.trackViewUrl, likes: [], service: 'apple' }
}

/** Title, artist, cover and player for a pasted Spotify / YouTube link (via our API). */
export async function fromLink(me: UserId, url: string): Promise<Track | null> {
  const m = await fetch(`${API_BASE}/meta?url=${encodeURIComponent(url)}`).then((r) => r.json()).catch(() => null)
  if (!m || m.error || !m.title) return null
  return { ...base(me), title: m.title, artist: m.artist ?? '', artwork: m.artwork ?? '', url: m.url, embed: m.embed, service: m.service, likes: [] }
}

export const isMusicLink = (v: string) => /^https?:\/\/(open\.spotify\.com|(www\.|m\.|music\.)?youtube\.com|youtu\.be)\//.test(v)

/* ---------- Tiny global player for previews ---------- */
type PlayerState = { track?: Track; playing: boolean; progress: number }
let ps: PlayerState = { playing: false, progress: 0 }
const audio = typeof Audio !== 'undefined' ? new Audio() : undefined
const pl = new Set<() => void>()
const setPs = (p: Partial<PlayerState>) => { ps = { ...ps, ...p }; pl.forEach((l) => l()) }
audio?.addEventListener('timeupdate', () => setPs({ progress: audio.duration ? audio.currentTime / audio.duration : 0 }))
/** What plays after the current song («one after another»). */
let queue: Track[] = []
audio?.addEventListener('ended', () => {
  const next = queue.shift()
  if (next) player.start(next); else setPs({ playing: false, progress: 0 })
})
audio?.addEventListener('pause', () => setPs({ playing: false }))
audio?.addEventListener('play', () => setPs({ playing: true }))
export const player = {
  toggle(t: Track) {
    if (!audio || !t.preview) return
    if (ps.track?.id === t.id) { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); return }
    queue = []
    player.start(t)
  },
  start(t: Track) {
    if (!audio || !t.preview) return
    audio.src = t.preview
    setPs({ track: t, progress: 0 })
    audio.play().catch(() => {})
  },
  /** Everything that has a preview, one after another. */
  all(list: Track[]) {
    const l = list.filter((x) => x.preview)
    if (!l.length) return 0
    queue = l.slice(1)
    player.start(l[0])
    return l.length
  },
  next() { const n = queue.shift(); if (n) player.start(n) },
  left: () => queue.length,
  stop() { queue = []; audio?.pause(); setPs({ track: undefined, playing: false, progress: 0 }) },
}
export const usePlayer = () => useSyncExternalStore((l) => { pl.add(l); return () => { pl.delete(l) } }, () => ps)

/* ---------- Pieces ---------- */
export function Cover({ track, size, radius }: { track: Track; size?: number; radius?: number }) {
  const art = useCoverUrl(track.artwork)
  const style = { width: size, height: size, borderRadius: radius ?? (size && size < 60 ? 12 : 18) } as CSSProperties
  // Fallback art: a gradient seeded from the title.
  const hue = [...track.title].reduce((a, c) => a + c.charCodeAt(0), 0) % 360
  return art
    ? <img className="cover" src={art} alt="" style={style} loading="lazy" />
    : <div className="cover" style={{ ...style, background: `linear-gradient(135deg, hsl(${hue} 80% 60%), hsl(${(hue + 60) % 360} 80% 45%))` }}><G e="🎵" /></div>
}

function PlayButton({ track, big }: { track: Track; big?: boolean }) {
  const p = usePlayer()
  if (!track.preview) return null
  const on = p.track?.id === track.id && p.playing
  return (
    <button className={'play-btn lg on-accent' + (big ? ' big' : '')} onClick={(e) => { e.stopPropagation(); player.toggle(track) }} aria-label="Play">
      <span>{on ? '❚❚' : '▶︎'}</span>
    </button>
  )
}

export function MiniPlayer() {
  const p = usePlayer(), shown = !!p.track
  // Told by a variable, not by «:has»: that one makes the phone look through the page again after every change on it.
  useEffect(() => {
    if (!shown) return
    document.documentElement.style.setProperty('--player-h', '70px')
    return () => { document.documentElement.style.removeProperty('--player-h') }
  }, [shown])
  if (!p.track) return null
  return (
    <div className="mini-player lg">
      <Cover track={p.track} size={40} radius={10} />
      <div className="mp-text">
        <b>{p.track.title}</b>
        <span>{p.track.artist}</span>
      </div>
      <button className="mp-btn" onClick={() => player.toggle(p.track!)}>{p.playing ? '❚❚' : '▶︎'}</button>
      {player.left() > 0 && <button className="mp-btn" aria-label="Next" onClick={() => player.next()}>⏭</button>}
      <button className="mp-btn" onClick={() => player.stop()}><Icon name="close" /></button>
      <i className="mp-progress" style={{ transform: `scaleX(${p.progress})` }} />
    </div>
  )
}

/* ---------- Songs we send each other ---------- */
export const MOMENTS: [TrackMoment, string][] = [['now', '▶️'], ['morning', '🌅'], ['road', '🚗'], ['evening', '🌙'], ['think', '💭']]
const sentAt = (x: Track) => x.sentAt ?? x.createdAt
const senderOf = (x: Track) => x.sentBy ?? x.createdBy
const same = (x: Track) => `${x.title}|${x.artist}`.toLowerCase()
/** The song on top: the newest one the partner sent; until there is one, the newest I sent. */
export function songForMe(list: Track[], me: UserId): Track | undefined {
  const l = [...list].sort((a, b) => sentAt(b).localeCompare(sentAt(a)))
  return l.find((x) => senderOf(x) !== me) ?? l.find((x) => x.sentAt) ?? l[0]
}
/** Our playlist: every song once, however many times it was sent; the hearts of its copies add up. */
export function playlistOf(list: Track[]): Track[] {
  const m = new Map<string, Track>()
  for (const x of [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    const y = m.get(same(x))
    m.set(same(x), y ? { ...y, likes: [...new Set([...y.likes, ...x.likes])], artwork: y.artwork || x.artwork, preview: y.preview || x.preview } : x)
  }
  return [...m.values()]
}
/** A heart goes to every copy of the song. */
const toggleLike = (track: Track) => { haptic('select'); update((st) => {
  const l = st.music.filter((x) => same(x) === same(track)), on = l.some((x) => x.likes.includes(st.me))
  for (const x of l) x.likes = on ? x.likes.filter((u) => u !== st.me) : [...new Set([...x.likes, st.me])]
}) }

/** Send a song to the partner: which one, when to listen, and a few words. */
export function SendSheet({ replyTo, start, ask, onClose }: { replyTo?: Track; start?: Track; /** What to look for right away. */ ask?: string; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [track, setTrack] = useState<Track | undefined>(start)
  const [q, setQ] = useState('')
  const [found, setFound] = useState<Track[]>([])
  const [busy, setBusy] = useState(false)
  const [moment, setMoment] = useState<TrackMoment>('now')
  const [note, setNote] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { if (ask) look(ask) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const partner = s.users[other(s.me)].name
  const ours = playlistOf(visible(s.music, s.me)).filter((x) => !q.trim() || `${x.title} ${x.artist}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8)
  const look = (v: string) => {
    setQ(v)
    clearTimeout(timer.current)
    if (!v.trim()) { setFound([]); return }
    timer.current = setTimeout(async () => {
      setBusy(true)
      if (isMusicLink(v.trim())) { const x = await fromLink(s.me, v.trim()); if (x) setTrack(x) } else setFound((await searchSongs(v.trim()).catch(() => [])).slice(0, 8).map((x) => fromItunes(s.me, x)))
      setBusy(false)
    }, 350)
  }
  const send = () => {
    if (!track) return
    const x: Track = { ...track, ...base(s.me), likes: track.likes ?? [], note: note.trim() || undefined, moment, sentAt: new Date().toISOString(), sentBy: s.me, replyTo: replyTo?.id, surpriseFor: undefined, privateTo: undefined }
    update((st) => { st.music.unshift(x) })
    haptic('reward')
    toast(t('mu.sent', { name: partner }), { label: t('undo'), onClick: () => update((st) => { st.music = st.music.filter((y) => y.id !== x.id) }) }, 4500)
  }
  const pick = (x: Track) => <Row key={x.id} left={<Cover track={x} size={44} radius={10} />} title={x.title} sub={x.artist} chevron onClick={() => { haptic('select'); setTrack(x) }} />
  return (
    <Sheet title={replyTo ? t('mu.reply') : t('mu.send', { name: partner })} onClose={onClose} onDone={send} doneDisabled={!track}>
      {track ? <>
        <Section><Row left={<Cover track={track} size={56} radius={12} />} title={track.title} sub={track.artist} right={<button className="chip" onClick={() => setTrack(undefined)}>{t('mu.change')}</button>} /></Section>
        <div className="section-header" style={{ padding: '0 30px 8px' }}>{t('mu.when')}</div>
        <div className="chips-wrap" style={{ margin: '0 0 14px' }}>{MOMENTS.map(([m, e]) => <button key={m} className={'chip' + (moment === m ? ' on' : '')} aria-pressed={moment === m} onClick={() => { haptic('select'); setMoment(m) }}>{e} {t(`mu.m.${m}` as TKey)}</button>)}</div>
        <Section><TextRow value={note} onChange={setNote} placeholder={t('mu.words')} multiline /></Section>
        <div className="wide-btn"><button onClick={() => { send(); onClose() }}><G e="🎧" /> {t('mu.send', { name: partner })}</button></div>
      </> : <>
        <Section><TextRow value={q} onChange={look} placeholder={`🔎 ${t('music.search')}`} autoFocus /></Section>
        {ours.length > 0 && <Section header={t('mu.ours')}>{ours.map(pick)}</Section>}
        {(found.length > 0 || busy) && <Section header={busy ? '…' : t('results')}>{found.map(pick)}</Section>}
      </>}
    </Sheet>
  )
}

/* ---------- Screen ---------- */
export default function Music({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const [q, setQ] = useState('')
  const [results, setResults] = useState<ItunesSong[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState<'all' | 'fav' | UserId>('all')
  const [open, setOpen] = useState<Track | null>(null)
  const [manual, setManual] = useState<Track | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const [send, setSend] = useState<{ replyTo?: Track; start?: Track } | null>(null)
  const all = visible(s.music, s.me)
  const playlist = playlistOf(all)
  const list = playlist.filter((x) => filter === 'all' || (filter === 'fav' ? x.likes.includes(s.me) : x.createdBy === filter))
  const featured = songForMe(all, s.me)
  const mine = !!featured && senderOf(featured) === s.me
  const partner = s.users[other(s.me)]
  const playing = usePlayer()
  const featuredArt = useCoverUrl(featured?.artwork)

  // Fill in covers for tracks added by hand (once per track).
  useEffect(() => {
    const missing = all.filter((x) => x.artwork === undefined).slice(0, 6)
    missing.forEach(async (x) => {
      const r = await searchSongs(`${x.artist} ${x.title}`).catch(() => [])
      const hit = r[0]
      update((st) => {
        const tr = st.music.find((m) => m.id === x.id)
        if (!tr) return
        tr.artwork = bigArt(hit?.artworkUrl100) ?? ''
        if (hit && !tr.preview) tr.preview = hit.previewUrl
        if (hit && !tr.url) tr.url = hit.trackViewUrl
      })
    })
  }, [all.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const onQuery = (v: string) => {
    setQ(v)
    clearTimeout(timer.current)
    if (!v.trim() || /^https?:\/\//.test(v.trim())) { setResults(null); return }
    timer.current = setTimeout(async () => {
      setBusy(true)
      setResults(await searchSongs(v.trim()).catch(() => []))
      setBusy(false)
    }, 350)
  }
  const submit = async (raw = q) => {
    const v = raw.trim()
    if (!/^https?:\/\//.test(v)) return
    setQ('')
    // Spotify / YouTube links become a full card right away; anything else opens the manual form.
    const tr = isMusicLink(v) ? await fromLink(s.me, v) : null
    if (tr) { update((st) => { st.music.unshift(tr) }); toast(`🎧 ${tr.title} ✓`) }
    else setManual({ ...base(s.me), title: '', artist: '', url: v, likes: [] })
  }
  const share = (x: ItunesSong) => {
    update((st) => { st.music.unshift(fromItunes(st.me, x)) })
    toast(`🎧 ${x.trackName} ✓`)
    setQ('')
    setResults(null)
  }

  const counts = { a: playlist.filter((x) => x.createdBy === 'a').length, j: playlist.filter((x) => x.createdBy === 'j').length }

  return (
    <Screen title={moduleLabel(s, 'music').title} accent="music" back={back} auraImage={featuredArt}
      hero={featured && (
        <div className="song-card">
          <button className="song-main" onClick={() => setOpen(featured)}>
            <Cover track={featured} size={112} />
            <span className="song-text">
              <small>{mine ? t('mu.fromMe', { name: partner.name }) : t('mu.forYou', { name: s.users[senderOf(featured)].name })}</small>
              <b>{featured.title}</b>
              <span>{featured.artist}</span>
              {featured.moment && <em>{MOMENTS.find((m) => m[0] === featured.moment)?.[1]} {t(`mu.m.${featured.moment}` as TKey)}</em>}
            </span>
          </button>
          {featured.note && <p className="song-note">{featured.note}</p>}
          <div className="step-btns">
            {featured.preview
              ? <button className="step-btn go" onClick={() => player.toggle(featured)}>{playing.playing && playing.track?.id === featured.id ? `❚❚ ${t('mu.pause')}` : `▶︎ ${t('mu.listen')}`}</button>
              : <button className="step-btn go" onClick={() => setOpen(featured)}>▶︎ {t('mu.listen')}</button>}
            <button className={'step-btn round' + (featured.likes.includes(s.me) ? ' on' : '')} aria-label={t('favorites')} aria-pressed={featured.likes.includes(s.me)} onClick={() => toggleLike(featured)}>{featured.likes.includes(s.me) ? '❤️' : '🤍'}</button>
            <button className="step-btn" onClick={() => setSend(mine ? {} : { replyTo: featured })}><G e="🎧" /> {mine ? t('mu.sendMore') : t('mu.reply')}</button>
          </div>
        </div>
      )}
      head={<>
        <div className="quick lg">
          <span style={{ position: 'relative', zIndex: 2 }}><G e="🔎" /></span>
          <input value={q} placeholder={t('music.search')} onChange={(e) => onQuery(e.target.value)} enterKeyHint="search"
            onKeyDown={(e) => { if (e.key === 'Enter') submit() }}
            onPaste={(e) => { const v = e.clipboardData.getData('text').trim(); if (isMusicLink(v)) { e.preventDefault(); submit(v) } }} />
          {q && <button className="plus" onClick={() => { setQ(''); setResults(null) }} aria-label="Clear"><Icon name="close" /></button>}
        </div>
        {!results && (
          <div className="chips">
            <button className={'chip' + (filter === 'all' ? ' on' : '')} onClick={() => setFilter('all')}>{t('all')} · {all.length}</button>
            <button className={'chip' + (filter === 'fav' ? ' on' : '')} onClick={() => setFilter('fav')}><G e="❤️" /> {t('favorites')}</button>
            {(['a', 'j'] as UserId[]).map((u) => (
              <button key={u} className={'chip' + (filter === u ? ' on' : '')} onClick={() => setFilter(u)}>{s.users[u].emoji} {s.users[u].name} · {counts[u]}</button>
            ))}
          </div>
        )}
      </>}>

      {results && (
        <Section big header={busy ? '…' : t('results')}>
          {results.length === 0 && !busy && <Row title={<span style={{ color: 'var(--label2)' }}>{t('noResults')}</span>} />}
          {results.map((x) => {
            const tr = fromItunes(s.me, x)
            return (
              <Row key={x.trackId} left={<Cover track={tr} size={48} radius={10} />} title={x.trackName} sub={x.artistName}
                right={<div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {x.previewUrl && <button className="chip" style={{ background: 'var(--fill)', boxShadow: 'none' }} onClick={() => player.toggle({ ...tr, id: 'preview-' + x.trackId })}>▶︎</button>}
                  <button className="chip on" onClick={() => share(x)}>{t('share')}</button>
                </div>} />
            )
          })}
        </Section>
      )}

      {!results && !playlist.length && <><Empty emoji="🎧" text={t('mu.empty', { name: partner.name })} /><div className="wide-btn"><button onClick={() => setSend({})}><G e="🎧" /> {t('mu.send', { name: partner.name })}</button></div></>}
      {!results && playlist.length > 0 && !list.length && <Empty emoji="🎧" text={t('empty')} />}
      {!results && list.length > 0 && (
        <Section big header={`${t('mu.playlist')} · ${list.length}`} action={list.some((x) => x.preview) ? <button onClick={() => { haptic('tap'); player.all(list) }}>▶︎ {t('mu.playAll')}</button> : undefined} className="playlist">
          {list.map((x) => (
            <Swipe key={x.id} onDelete={() => update((st) => { st.music = st.music.filter((m) => same(m) !== same(x)) })}>
              <Row left={<div className="pl-cover"><Cover track={x} size={48} radius={10} />{x.preview && <button aria-label={`${t('mu.listen')}: ${x.title}`} onClick={(e) => { e.stopPropagation(); player.toggle(x) }}>{playing.playing && playing.track?.id === x.id ? '❚❚' : '▶︎'}</button>}</div>}
                title={x.title} sub={<><Avatar who={x.createdBy} /><span>{x.artist}</span></>}
                right={<button className="hearts" aria-label={`${t('favorites')}: ${x.title}`} aria-pressed={x.likes.includes(s.me)} onClick={(e) => { e.stopPropagation(); toggleLike(x) }}>
                  {x.likes.includes(other(s.me)) && <span title={partner.name}><G e="❤️" /></span>}<span>{x.likes.includes(s.me) ? '❤️' : '🤍'}</span>
                </button>}
                onClick={() => setOpen(x)} />
            </Swipe>
          ))}
        </Section>
      )}

      {open && <TrackSheet track={open} onClose={() => setOpen(null)} onSend={(x) => { setOpen(null); setSend({ start: x }) }} />}
      {send && <SendSheet {...send} onClose={() => setSend(null)} />}
      {manual && <ManualSheet track={manual} onClose={() => setManual(null)} />}
    </Screen>
  )
}

function LikeButton({ track }: { track: Track }) {
  const s = useApp()
  const live = s.music.find((m) => m.id === track.id) ?? track
  const on = live.likes.includes(s.me)
  return (
    <button className={'play-btn lg on-accent like' + (on ? ' on' : '')} aria-label="Like"
      onClick={(e) => { e.stopPropagation(); toggleLike(live) }}>
      <span>{on ? '❤️' : '🤍'}</span>
    </button>
  )
}

export function TrackSheet({ track, onClose, onSend }: { track: Track; onClose: () => void; onSend: (x: Track) => void }) {
  const s = useApp()
  const t = useT()
  const live = s.music.find((m) => m.id === track.id) ?? track
  const [note, setNote] = useState(live.note ?? '')
  const q = encodeURIComponent(`${live.artist} ${live.title}`)
  const partner = s.users[other(live.createdBy)]
  // Spotify first — that's what we use; YouTube second, Apple Music last.
  const links = [
    { name: 'Spotify', icon: '🟢', url: live.url?.includes('spotify.com') ? live.url : `https://open.spotify.com/search/${q}` },
    { name: 'YouTube', icon: '▶️', url: live.url?.includes('youtube.com') || live.url?.includes('youtu.be') ? live.url : `https://www.youtube.com/results?search_query=${q}` },
    { name: 'Apple Music', icon: '🍎', url: live.url?.includes('apple.com') ? live.url : `https://music.apple.com/search?term=${q}` },
  ]
  return (
    <Sheet title={t('nowPlaying')} onClose={onClose}
      onDone={() => update((st) => { const m = st.music.find((x) => x.id === live.id); if (m) m.note = note || undefined })}>
      <div className="track-sheet-head">
        {live.artwork && <CoverBox className="ts-bg" src={live.artwork} />}
        <Cover track={live} size={220} radius={24} />
        <div className="ts-title">{live.title}</div>
        <div className="ts-artist">{live.artist}{live.album ? ` · ${live.album}` : ''}</div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 14 }}>
          <PlayButton track={live} big />
          <LikeButton track={live} />
        </div>
      </div>
      {live.embed && (
        // The service's own player: Spotify plays a preview (or the full song when signed in), YouTube the video.
        <div className={'embed ' + (live.service === 'youtube' ? 'embed-video' : 'embed-spotify')}>
          <iframe src={live.embed + (live.service === 'spotify' ? '?theme=0' : '')} title={live.title} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" />
        </div>
      )}
      {live.url && live.service !== 'apple' && (
        <div style={{ margin: '0 14px 16px' }}>
          <a className={`svc-btn ${live.service === 'youtube' ? 'youtube' : 'spotify'}`} href={safeUrl(live.url)} target="_blank" rel="noreferrer" style={{ width: '100%' }}>
            ▶︎ {live.service === 'youtube' ? 'YouTube' : 'Spotify'}
          </a>
        </div>
      )}
      <div className="wide-btn soft"><button onClick={() => onSend(live)}><G e="🎧" /> {t('mu.send', { name: s.users[other(s.me)].name })}</button></div>
      <CoverPicker compact auto={false} id={live.id} url={live.url} cover={live.artwork} title={live.title}
        onChange={(p) => { if ('cover' in p) update((st) => { const m = st.music.find((x) => x.id === live.id); if (m) m.artwork = p.cover ?? '' }) }} />
      <Section header={t('listenOn')}>
        {links.map((l) => (
          <a key={l.name} className="row tap with-icon" href={l.url} target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>
            <div className="row-icon">{l.icon}</div>
            <div className="row-main"><div className="row-title">{l.name}</div></div>
            <Icon name="link" style={{ width: 18, height: 18, color: 'var(--label3)' }} />
          </a>
        ))}
      </Section>
      <Section header={t('comment')} footer={`${s.users[live.createdBy].emoji} ${t('fromName', { name: s.users[live.createdBy].name })}${live.likes.includes(other(live.createdBy)) ? ` · ❤️ ${partner.name}` : ''}`}>
        <TextRow value={note} onChange={setNote} placeholder={t('comment')} multiline />
      </Section>
      {(
        <Section>
          <button className="row tap destructive" onClick={() => { update((st) => { st.music = st.music.filter((m) => m.id !== live.id) }); onClose() }}>{t('delete')}</button>
        </Section>
      )}
    </Sheet>
  )
}

export function ManualSheet({ track, onClose }: { track: Track; onClose: () => void }) {
  const t = useT()
  const [v, setV] = useState(track)
  return (
    <Sheet title={t('addManually')} onClose={onClose} doneDisabled={!v.title.trim()}
      onDone={() => update((st) => { st.music.unshift({ ...v, title: v.title.trim(), artist: v.artist.trim() }) })}>
      <Section>
        <TextRow value={v.title} onChange={(title) => setV({ ...v, title })} placeholder={t('title')} autoFocus />
        <TextRow value={v.artist} onChange={(artist) => setV({ ...v, artist })} placeholder={t('artist')} />
        <TextRow value={v.url ?? ''} onChange={(url) => setV({ ...v, url: url || undefined })} placeholder={`🔗 ${t('link')}`} />
        <TextRow value={v.note ?? ''} onChange={(note) => setV({ ...v, note })} placeholder={t('comment')} multiline />
      </Section>
      <CoverPicker id={v.id} url={v.url} cover={v.artwork || undefined} title={v.title} emoji="🎵"
        onChange={(p) => setV((x) => ({ ...x, ...('cover' in p ? { artwork: p.cover ?? '' } : {}), ...(p.title && !x.title.trim() ? { title: p.title } : {}) }))} />
      <VisibilityFields value={v} onChange={setV} />
    </Sheet>
  )
}
