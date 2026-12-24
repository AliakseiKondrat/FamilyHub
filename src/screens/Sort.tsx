import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useT } from '../i18n'
import { Empty, haptic } from '../ui'
import { ms } from '../lib/feel'

/** One answer to «what about this one?»; `run` does it and returns the way back. */
export interface Verdict { key: string; emoji: string; label: string; main?: boolean; run: () => (() => void) | void }

/**
 * Going through a pile one thing at a time: a big card and a few clear answers under it. The order is fixed when
 * the pile is opened, so nothing jumps around while you decide; a step back takes the last answer back.
 */
export function SortDeck<T extends { id: string }>({ items, card, verdicts, empty }: {
  items: T[]; card: (x: T) => ReactNode; verdicts: (x: T) => Verdict[]; empty: ReactNode
}) {
  const t = useT()
  const order = useRef<string[]>()
  const [handled, setHandled] = useState<{ id: string; back?: () => void }[]>([])
  const [leaving, setLeaving] = useState(false)
  // Whatever appears later joins the end of the pile.
  const pile = useMemo(() => {
    const known = order.current ?? []
    return order.current = [...known, ...items.map((x) => x.id).filter((id) => !known.includes(id))]
  }, [items])
  const waiting = pile.filter((id) => !handled.some((h) => h.id === id)).flatMap((id) => items.filter((x) => x.id === id))
  const cur = waiting[0]
  const total = handled.length + waiting.length
  const answer = (v: Verdict, x: T) => {
    if (leaving) return
    haptic(v.main ? 'done' : 'select')
    setLeaving(true)
    setTimeout(() => { const back = v.run() ?? undefined; setHandled((h) => [...h, { id: x.id, back }]); setLeaving(false) }, ms(170))
  }
  const undo = () => { const last = handled[handled.length - 1]; if (!last || leaving) return; haptic('tap'); last.back?.(); setHandled((h) => h.slice(0, -1)) }
  return (
    <div className="sorter">
      <div className="sorter-top">
        <b role="status">{cur ? t('sort.n', { n: handled.length + 1, all: total }) : handled.length ? t('sort.done', { n: handled.length }) : ''}</b>
        {handled.length > 0 && <button className="link-btn" onClick={undo}>↩︎ {t('sort.back')}</button>}
      </div>
      {total > 0 && <span className="progress"><i style={{ width: `${(handled.length / total) * 100}%` }} /></span>}
      {cur ? (
        <>
          <div className={'sorter-card' + (leaving ? ' out' : '')} key={cur.id}>{card(cur)}</div>
          <div className="sorter-btns">
            {verdicts(cur).map((v) => (
              <button key={v.key} className={'sorter-btn' + (v.main ? ' go' : '')} onClick={() => answer(v, cur)}><span>{v.emoji}</span>{v.label}</button>
            ))}
          </div>
        </>
      ) : <Empty emoji="🎉" text={empty} />}
    </div>
  )
}
