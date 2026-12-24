import { useState } from 'react'
import { useApp } from '../store'
import { moduleLabel, useT, type TKey } from '../i18n'
import { useNav } from '../nav'
import { GlassButton, Sheet, haptic } from '../ui'
import type { ModuleId } from '../types'
import { NoteComposer } from './LoveNotes'

/** Everything that can be added from anywhere. The section opens with its «new» form already up. */
const THINGS: ModuleId[] = ['tasks', 'calendar', 'groceries', 'inbox', 'budget', 'wishlist', 'dates', 'watch', 'recipes', 'music', 'travel', 'lists', 'pet']

/** The + of screens that are not about one kind of thing: Today, More, Us, our page and the search. */
export function AddButton() {
  const t = useT()
  const [open, setOpen] = useState(false)
  return <><GlassButton icon="plus" label={t('add')} onClick={() => { haptic('tap'); setOpen(true) }} />{open && <AddMenu onClose={() => setOpen(false)} />}</>
}

export function AddMenu({ onClose }: { onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const [note, setNote] = useState(false)
  if (note) return <NoteComposer onClose={onClose} />
  return (
    <Sheet title={t('addm.title')} onClose={onClose}>
      <div className="pick-grid">
        {THINGS.filter((m) => !s.modules[m]?.hidden).map((m) => (
          <button key={m} className="pick-tile" onClick={() => { haptic('select'); onClose(); nav.add(m) }}><b>{moduleLabel(s, m).emoji}</b><span>{t(`addm.${m}` as TKey)}</span></button>
        ))}
        <button className="pick-tile" onClick={() => { haptic('select'); setNote(true) }}><b>💌</b><span>{t('addm.note')}</span></button>
      </div>
    </Sheet>
  )
}
