import { useState } from 'react'
import { useApp } from '../store'
import { useT } from '../i18n'
import { Screen, Section } from '../ui'
import { useNav } from '../nav'
import { AddButton } from './AddMenu'
import { Coming, CoupleCard, ImportantDates, OnThisDay, Savings, Thought, YearRow, yearSeason } from './UsHub'
import { NoteView, notesOf } from './LoveNotes'
import { MemoryCard } from './Photos'

/** Our page: the two of us, how long we are together, the last kind words, a memory and what's ahead. */
export default function Couple({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const nav = useNav()
  const [note, setNote] = useState<string | null>(null)
  const { unread, history } = notesOf(s)
  // The newest words written to me; a closed envelope until it is opened.
  const last = unread[0] ?? history.find((n) => n.to === s.me)
  return (
    <Screen title={t('cp.title', { a: s.users.a.name, b: s.users.j.name })} accent="couple" back={back} right={<AddButton />} hero={<div className="us-hero"><CoupleCard big /></div>}>
      <YearRow banner />
      {last && (
        <div className="section">
          <button className="list cp-note" onClick={() => setNote(last.id)}>
            <span className="cp-from">{s.users[last.createdBy].emoji}</span>
            <span className="cp-bubble">{last.seenAt ? last.text : `💌 ${t('note.newFrom', { name: s.users[last.createdBy].name })}`}</span>
          </button>
        </div>
      )}
      <MemoryCard onAll={() => nav.open('dates')} />
      <Coming />
      <ImportantDates />
      <Savings />
      <OnThisDay />
      <Thought />
      {!yearSeason() && <Section><YearRow /></Section>}
      {note && <NoteView id={note} onClose={() => setNote(null)} />}
    </Screen>
  )
}
