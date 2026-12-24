import { useState } from 'react'
import { base, getState, update, useApp, visible } from '../store'
import { useT } from '../i18n'
import { Check, QuickAdd, Row, Section, Segmented, Sheet, TextRow, ToggleRow, haptic, toast } from '../ui'
import { atHome, pantryOf, putHome, usedUp, type AtHome } from '../lib/pantry'
import { shelfOf } from '../lib/terms'
import { catTitle } from '../lib/cats'
import { fmtDate } from '../lib/date'
import type { State, StockItem } from '../types'
import { addItems } from './Groceries'
import { CatIcon } from '../icons'

/*
 * What is in our kitchen. Its own list: adding here buys nothing, taking away here changes nothing in the shopping.
 * Purchases may walk in by themselves; that is a switch, with the number of days they stay.
 */
export const stockItem = (st: State, title: string): StockItem => ({ ...base(st.me), title: title[0].toUpperCase() + title.slice(1), category: shelfOf(st, title) })

export function StockSheet({ onClose }: { onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [edit, setEdit] = useState<AtHome | null>(null)
  const list = atHome(s, visible(s.groceries, s.me), visible(s.stock, s.me))
  const cfg = pantryOf(s)
  const shelves = [...s.groceryCats.filter((c) => !c.hidden).map((c) => c.id), 'other'].filter((c, i, a) => a.indexOf(c) === i)
  const shelf = (x: AtHome) => (shelves.includes(x.category) ? x.category : 'other')
  const add = (text: string) => { haptic('select'); update((st) => { for (const x of text.split(/[,;\n]/).map((y) => y.trim()).filter(Boolean)) putHome(st, stockItem(st, x)) }) }
  const take = (x: AtHome, buy: boolean) => {
    const was = getState()
    haptic('done')
    update((st) => { usedUp(st, x, stockItem(st, x.title)); if (buy) addItems(st, x.title.replace(/[,;]/g, ' '), x.category) })
    toast(t(buy ? 'st.toBuy' : 'st.gone', { x: x.title }), { label: t('undo'), onClick: () => update((st) => { st.stock = was.stock; if (buy) st.groceries = was.groceries }) }, 4500)
  }
  return (
    <Sheet title={t('rc.h.stock')} onClose={onClose}>
      <QuickAdd placeholder={t('rc.h.stockAdd')} onAdd={add} />
      <div style={{ height: 14 }} />
      {!list.length && <Section><Row title={<span style={{ color: 'var(--label2)' }}>{t('rc.h.stockNone')}</span>} /></Section>}
      {shelves.map((c) => { const items = list.filter((x) => shelf(x) === c); return items.length > 0 && (
        <Section key={c} header={<><CatIcon kind="grocery" id={c} /> {catTitle(s, 'grocery', c)}</>}>
          {items.map((x) => (
            <Row key={x.id} left={<Check on onChange={() => take(x, false)} color="var(--green)" label={t('st.usedUp', { x: x.title })} />} title={x.title}
              sub={x.bought ? t('st.bought', { d: fmtDate(x.bought, s.lang, { day: 'numeric', month: 'short' }) }) : undefined} onClick={() => setEdit(x)}
              right={<button className="chip" aria-label={`${t('st.again')}: ${x.title}`} onClick={(e) => { e.stopPropagation(); take(x, true) }}>{t('st.again')}</button>} />
          ))}
        </Section>) })}
      <Section footer={t('st.hint')}>
        <ToggleRow icon="🛒" label={t('st.auto')} on={cfg.auto} onChange={(auto) => update((st) => { st.pantry = { ...pantryOf(st), auto } })} />
      </Section>
      {cfg.auto && <div style={{ margin: '0 14px 16px' }}>
        <div className="section-header" style={{ padding: '0 16px 8px' }}>{t('st.days')}</div>
        <Segmented inSheet value={String(cfg.days)} onChange={(d) => update((st) => { st.pantry = { ...pantryOf(st), days: Number(d) } })} options={[7, 14, 30].map((n) => ({ value: String(n), label: t('st.daysN', { n }) }))} />
      </div>}
      {edit && <EditSheet item={edit} onClose={() => setEdit(null)} />}
    </Sheet>
  )
}

function EditSheet({ item, onClose }: { item: AtHome; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [title, setTitle] = useState(item.title)
  const [category, setCategory] = useState(item.category)
  const save = () => update((st) => {
    const old = st.stock.find((x) => x.id === item.id)
    const next: StockItem = { ...(old ?? stockItem(st, title.trim())), title: title.trim(), category }
    // A purchase that got its own name lives in the kitchen by itself from now on.
    usedUp(st, item, stockItem(st, item.title))
    st.stock = [...st.stock, next]
  })
  return (
    <Sheet title={t('edit')} onClose={onClose} onDone={save} doneDisabled={!title.trim()}>
      <Section><TextRow value={title} onChange={setTitle} placeholder={t('title')} autoFocus /></Section>
      <div className="cat-grid">
        {s.groceryCats.filter((c) => !c.hidden).map((c) => (
          <button key={c.id} className={'cat-btn' + (category === c.id ? ' on' : '')} onClick={() => setCategory(c.id)}><span className="ce"><CatIcon kind="grocery" id={c.id} /></span>{catTitle(s, 'grocery', c.id)}</button>
        ))}
      </div>
    </Sheet>
  )
}
