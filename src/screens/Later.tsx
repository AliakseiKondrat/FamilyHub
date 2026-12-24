import { useState } from 'react'
import { safeUrl } from '../lib/link'
import { base, getState, update, useApp, visible } from '../store'
import { moduleLabel, useT } from '../i18n'
import { useAdd } from '../nav'
import {
  Empty, GlassButton, Marks, QuickAdd, Row, Screen, Section, Segmented, Sheet, Swipe, TextRow, VisibilityFields, toast, Em, EmojiField,
} from '../ui'
import { recordEmoji } from '../lib/emoji'
import { diffDays, fmtDate, today } from '../lib/date'
import { useView } from '../lib/views'
import type { Note, State } from '../types'
import { newGrocery } from './Groceries'
import { newTask } from './Tasks'
import { SortDeck } from './Sort'
import { CoverBox, CoverPicker, Thumb, fromPreview, hostOf, relink, useAutoCovers } from '../cover'

/** Things put off: caught in a second, sorted when there is a quiet minute. Notes from the old Home and Archive live here too. */
export const isLater = (n: Note) => n.module === 'inbox' || n.module === 'home' || n.module === 'archive'
export const laterNotes = (s: State) => visible(s.notes, s.me).filter((n) => isLater(n) && !n.done)

const TARGETS = ['tasks', 'groceries', 'wishlist', 'dates', 'watch', 'recipes', 'lists'] as const
type Target = (typeof TARGETS)[number]

/** Put a note where it belongs. Returns the way back. */
function moveNote(n: Note, target: Target): () => void {
  const b = { ...base(getState().me), createdBy: n.createdBy, createdAt: n.createdAt, surpriseFor: n.surpriseFor, revealAt: n.revealAt, privateTo: n.privateTo, emoji: n.emoji }
  update((st) => {
    st.notes = st.notes.filter((k) => k.id !== n.id)
    switch (target) {
      case 'tasks': st.tasks.unshift({ ...newTask(st.me), ...b, title: n.title, due: n.due, notes: [n.notes, n.url].filter(Boolean).join('\n') || undefined }); break
      case 'groceries': st.groceries.unshift({ ...newGrocery(st, n.title), ...b, emoji: undefined }); break
      case 'wishlist': st.wishes.unshift({ ...b, title: n.title, url: n.url, cover: n.cover, site: n.site, notes: n.notes, owner: st.me, kind: 'gift', priority: 1 }); break
      case 'watch': st.watch.unshift({ ...b, title: n.title, kind: 'movie', status: 'want', url: n.url, poster: n.cover, notes: n.notes }); break
      case 'recipes': st.recipes.unshift({ ...b, title: n.title, url: n.url, image: n.cover, notes: n.notes, tags: [], ingredients: [], someday: true, cooked: 0 }); break
      default: st.notes.unshift({ ...n, ...b, module: target, ...(target === 'lists' ? { items: [], notes: undefined } : {}), notes: target === 'lists' ? undefined : n.notes })
    }
  })
  return () => update((st) => {
    for (const k of ['tasks', 'groceries', 'wishes', 'watch', 'recipes', 'notes'] as const) (st[k] as { id: string }[]) = (st[k] as { id: string }[]).filter((x) => x.id !== b.id)
    if (!st.notes.some((x) => x.id === n.id)) st.notes.unshift(n)
  })
}

export default function Later({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const [edit, setEdit] = useState<Note | null>(null)
  const [view, setView] = useView('later', ['list', 'sort'])
  const list = laterNotes(s)
  const d = today()
  const blank = (): Note => ({ ...base(s.me), module: 'inbox', title: '' })
  useAdd('inbox', () => setEdit(blank()))
  useAutoCovers(list, (id, p) => update((st) => { const x = st.notes.find((k) => k.id === id); if (x) Object.assign(x, fromPreview(x, p)) }))

  const age = (n: Note) => { const k = diffDays(d, n.createdAt.slice(0, 10)); return k <= 0 ? t('today') : k === 1 ? t('yesterday') : t('daysAgo', { n: k }) }
  const row = (n: Note) => (
    <Swipe key={n.id} onDelete={() => update((st) => { st.notes = st.notes.filter((k) => k.id !== n.id) })}>
      <Row left={n.cover ? <Thumb src={n.cover} /> : undefined}
        icon={n.cover ? undefined : (s.prefs.groceryEmoji && recordEmoji(n)) || (n.url ? '🔗' : '💡')}
        title={<>{n.cover && <Em x={n} />}{n.title} <Marks x={n} /></>}
        sub={<><span>{age(n)}</span>{n.url && <span>{n.site || hostOf(n.url)}</span>}{n.due && <span>{fmtDate(n.due, s.lang)}</span>}{n.notes && <span className="one-line">{n.notes}</span>}</>}
        chevron onClick={() => setEdit(n)} />
    </Swipe>
  )

  const add = (title: string) => update((st) => {
    const url = title.match(/https?:\/\/\S+/)?.[0]
    st.notes.unshift({ ...base(st.me), module: 'inbox', title: url ? title.replace(url, '').trim() || url : title, url })
  })
  return (
    <Screen title={moduleLabel(s, 'inbox').title} back={back} accent="inbox" subtitle={list.length ? t('later.n', { n: list.length }) : undefined}
      right={<GlassButton icon="plus" label={t('add')} onClick={() => setEdit(blank())} />}
      head={<>
        <Segmented value={view} onChange={setView} options={[{ value: 'list', label: `📋 ${t('later.list')}` }, { value: 'sort', label: `🧹 ${t('later.sort')}` }]} />
        {view === 'list' && <div style={{ marginTop: 12 }}><QuickAdd placeholder={t('later.placeholder')} onAdd={add} /></div>}
      </>}>
      {view === 'sort' ? (
        <SortDeck items={[...list].reverse()} empty={t('later.empty')}
          card={(n) => (
            <button className="sorter-main" onClick={() => setEdit(n)}>
              {n.cover ? <CoverBox className="sorter-pic" src={n.cover} fallback="🔗" /> : <span className="sorter-emoji">{recordEmoji(n) ?? (n.url ? '🔗' : '💡')}</span>}
              <b>{n.title} <Marks x={n} /></b>
              <small>{[s.users[n.createdBy].name, age(n), n.url && (n.site || hostOf(n.url))].filter(Boolean).join(' · ')}</small>
              {n.notes && <p>{n.notes}</p>}
            </button>
          )}
          verdicts={(n) => [
            ...TARGETS.map((m, i) => { const l = moduleLabel(s, m); return { key: m, emoji: l.emoji, label: l.title, main: i === 0, run: () => moveNote(n, m) } }),
            { key: 'skip', emoji: '🕓', label: t('later.skip'), run: () => {} },
            { key: 'drop', emoji: '🗑️', label: t('later.drop'), run: () => {
              update((st) => { st.notes = st.notes.filter((k) => k.id !== n.id) })
              return () => update((st) => { if (!st.notes.some((k) => k.id === n.id)) st.notes.unshift(n) })
            } },
          ]} />
      ) : list.length ? <Section footer={t('later.hint')}>{list.map(row)}</Section> : <Empty emoji="🌿" text={t('later.empty')} />}
      {edit && <LaterEditor note={edit} onClose={() => setEdit(null)} />}
    </Screen>
  )
}

function LaterEditor({ note, onClose }: { note: Note; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [v, setV] = useState(note)
  const isNew = !s.notes.some((n) => n.id === note.id)
  const save = () => update((st) => {
    if (isNew) st.notes.unshift(v)
    else st.notes = st.notes.map((n) => (n.id === v.id ? v : n))
  })
  return (
    <Sheet title={isNew ? moduleLabel(s, 'inbox').title : v.title} onClose={onClose} onDone={save} doneDisabled={!v.title.trim()}>
      <Section>
        <TextRow value={v.title} onChange={(title) => setV({ ...v, title })} placeholder={v.url ? t('caption') : t('title')} autoFocus={isNew} />
        <TextRow value={v.url ?? ''} onChange={(url) => setV({ ...v, url: url || undefined, ...relink(v, url) })} placeholder={`🔗 ${t('link')}`} />
        <TextRow value={v.notes ?? ''} onChange={(notes) => setV({ ...v, notes })} placeholder={t('notes')} multiline />
      </Section>
      {(v.url || v.cover) && <CoverPicker id={v.id} url={v.url} cover={v.cover} title={v.title} emoji="💡" onChange={(p) => setV((x) => ({ ...x, ...p }))} />}
      {v.url && <Section><a className="row tap accent" href={safeUrl(v.url)} target="_blank" rel="noreferrer">🔗 {t('open_link')}</a></Section>}
      {!isNew && (
        <Section header={t('moveTo')}>
          {TARGETS.map((m) => {
            const l = moduleLabel(s, m)
            return <Row key={m} icon={l.emoji} title={l.title} chevron onClick={() => {
              const undo = moveNote(v, m)
              toast(`${l.emoji} ${l.title} ✓`, { label: t('undo'), onClick: undo }, 4500)
              onClose()
            }} />
          })}
        </Section>
      )}
      {!v.cover && <EmojiField value={v} onChange={setV} />}
      <VisibilityFields value={v} onChange={setV} allowPrivate />
      {!isNew && (
        <Section>
          <button className="row tap destructive" onClick={() => { update((st) => { st.notes = st.notes.filter((n) => n.id !== v.id) }); onClose() }}>{t('delete')}</button>
        </Section>
      )}
    </Sheet>
  )
}
