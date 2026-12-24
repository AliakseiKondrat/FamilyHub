import { useEffect, useRef, useState } from 'react'
import { G } from '../icons'
import { createPortal } from 'react-dom'
import { base, other, update, useApp, visible } from '../store'
import { useT } from '../i18n'
import { useNav } from '../nav'
import { Empty, Icon, haptic } from '../ui'
import { compress, deleteBlob, getBlob, putBlob } from '../lib/photos'
import { ALBUMS } from '../lib/categories'
import { fmtDate, today } from '../lib/date'
import type { Photo, State } from '../types'
import { NoteComposer } from './LoveNotes'

/** Object URL for a stored blob, revoked on unmount. */
export function useBlobUrl(key: string) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    let u: string | undefined
    let alive = true
    getBlob(key).then((b) => { if (b && alive) { u = URL.createObjectURL(b); setUrl(u) } }).catch(() => {})
    return () => { alive = false; if (u) URL.revokeObjectURL(u) }
  }, [key])
  return url
}

export function PhotoThumb({ photo, onClick }: { photo: Photo; onClick: () => void }) {
  const url = useBlobUrl(photo.id + ':thumb')
  return <button className="photo" onClick={onClick}>{url && <img src={url} alt={photo.caption ?? ''} loading="lazy" />}</button>
}

/** Hidden file field and the upload itself; `pick` opens the phone's own photo picker. */
export function useUpload(album: string) {
  const s = useApp()
  const [busy, setBusy] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  // The iOS picker hands over already-converted JPEGs; we keep a 2048px copy and a 400px thumbnail.
  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const list = [...files]
    setBusy(list.length)
    for (const f of list) {
      try {
        const meta = { ...base(s.me), album: album === 'all' ? 'us' : album }
        const full = await compress(f, 2048)
        const thumb = await compress(f, 400, 0.75)
        await putBlob(meta.id + ':full', full.blob)
        await putBlob(meta.id + ':thumb', thumb.blob)
        update((st) => { st.photos.push({ ...meta, width: full.width, height: full.height }) })
      } catch { /* unreadable file: skip it */ }
      setBusy((n) => n - 1)
    }
    if (input.current) input.current.value = ''
  }
  return { busy, pick: () => input.current?.click(), field: <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} /> }
}

/** The photo of the day: this very day of an earlier year, else one of the older ones, the same until midnight. */
export function memoryOf(s: State, d = today()): { photo: Photo; years: number } | undefined {
  const all = visible(s.photos, s.me)
  const same = all.filter((p) => p.createdAt.slice(5, 10) === d.slice(5) && p.createdAt.slice(0, 4) < d.slice(0, 4)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const n = Math.floor(Date.parse(d + 'T12:00:00Z') / 86400000)
  if (same.length) return { photo: same[n % same.length], years: +d.slice(0, 4) - +same[0].createdAt.slice(0, 4) }
  const old = all.filter((p) => p.createdAt.slice(0, 10) < d).sort((a, b) => a.id.localeCompare(b.id))
  return old.length ? { photo: old[(n * 7) % old.length], years: 0 } : undefined
}

/** One photo, large, with where it comes from and a way to send it to the partner. */
export function MemoryCard({ compact, onAll }: { compact?: boolean; onAll?: () => void }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const m = memoryOf(s)
  const [open, setOpen] = useState(false)
  const [send, setSend] = useState(false)
  if (!m) return null
  const same = m.photo.createdAt.slice(5, 10) === today().slice(5)
  const years = +today().slice(0, 4) - +m.photo.createdAt.slice(0, 4)
  // On Today only a real anniversary is worth a block; the daily pick lives in Dates.
  if (compact && !same) return null
  return (
    <div className="section">
      <div className="list memory">
        <button className="memory-pic" onClick={() => setOpen(true)} aria-label={t('ph.open')}><BigPhoto id={m.photo.id} /></button>
        <div className="memory-cap">
          <b>{same ? years === 1 ? t('ph.yearAgo') : t('ph.yearsAgo', { n: years }) : t('ph.fromPast')}</b>
          <span>{fmtDate(m.photo.createdAt.slice(0, 10), s.lang, { day: 'numeric', month: 'long', year: 'numeric' })}{m.photo.caption ? ` · ${m.photo.caption}` : ''}</span>
        </div>
        <div className="step-btns">
          <button className="step-btn go" onClick={() => { haptic('tap'); setSend(true) }}><G e="💌" /> {t('ph.send', { name: s.users[other(s.me)].name })}</button>
          <button className="step-btn" onClick={onAll ?? (() => nav.open('dates'))}>{t('ph.all')}</button>
        </div>
      </div>
      {open && <Viewer photos={[m.photo]} index={0} onIndex={() => {}} onClose={() => setOpen(false)} />}
      {send && <NoteComposer photo={m.photo.id} onClose={() => setSend(false)} />}
    </div>
  )
}

/** The full copy if this device has it, else the thumbnail, else a quiet placeholder while it loads. */
export function BigPhoto({ id }: { id: string }) {
  const full = useBlobUrl(id + ':full'), thumb = useBlobUrl(id + ':thumb')
  const url = full ?? thumb
  return url ? <img src={url} alt="" /> : <span className="memory-wait"><G e="📷" /></span>
}

/** All our photos by album. */
export function Album({ album, setAlbum, onPick }: { album: string; setAlbum: (a: string) => void; onPick: () => void }) {
  const s = useApp()
  const t = useT()
  const [open, setOpen] = useState<number | null>(null)
  const photos = visible(s.photos, s.me).filter((p) => album === 'all' || p.album === album).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <>
      <div className="chips album-chips">
        <button className={'chip' + (album === 'all' ? ' on' : '')} onClick={() => setAlbum('all')}>{t('all')}</button>
        {ALBUMS.map((a) => <button key={a} className={'chip' + (album === a ? ' on' : '')} onClick={() => setAlbum(a)}>{t(`alb.${a}`)}</button>)}
      </div>
      {photos.length === 0
        ? <button style={{ border: 0, background: 'none', width: '100%' }} onClick={onPick}><Empty emoji="📸" text={t('noPhotos')} /></button>
        : <div className="photos">{photos.map((p, i) => <PhotoThumb key={p.id} photo={p} onClick={() => setOpen(i)} />)}</div>}
      <div className="section-footer" style={{ textAlign: 'center' }}>{t('photoHint')}</div>
      {open != null && photos[open] && <Viewer photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}

function Viewer({ photos, index, onIndex, onClose }: { photos: Photo[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const p = photos[index]
  const url = useBlobUrl(p.id + ':full')
  const startX = useRef<number | null>(null)
  const go = (d: number) => { const n = index + d; if (n >= 0 && n < photos.length) onIndex(n) }
  return createPortal(
    <div className="viewer"
      onPointerDown={(e) => { startX.current = e.clientX }}
      onPointerUp={(e) => { if (startX.current != null) { const dx = e.clientX - startX.current; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1) } startX.current = null }}>
      <div className="viewer-bar">
        <button className="glass-btn lg on-accent" onClick={onClose}><Icon name="close" /></button>
        <select className="glass-btn lg on-accent" value={p.album} onChange={(e) => update((st) => { st.photos.find((x) => x.id === p.id)!.album = e.target.value })}>
          {ALBUMS.map((a) => <option key={a} value={a}>{t(`alb.${a}`)}</option>)}
        </select>
      </div>
      {url && <img src={url} alt="" />}
      <div className="viewer-bar bottom">
        <span style={{ fontSize: 15 }}>{s.users[p.createdBy].emoji} {fmtDate(p.createdAt.slice(0, 10), s.lang, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
        <button className="glass-btn lg on-accent" aria-label={t('delete')} onClick={() => {
          update((st) => { st.photos = st.photos.filter((x) => x.id !== p.id) })
          deleteBlob(p.id + ':full'); deleteBlob(p.id + ':thumb')
          if (photos.length <= 1) onClose(); else if (index >= photos.length - 1) onIndex(index - 1)
        }}><Icon name="trash" /></button>
      </div>
    </div>,
    document.body,
  )
}
