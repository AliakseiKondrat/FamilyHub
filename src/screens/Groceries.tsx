import { useRef, useState } from 'react'
import { base, getState, update, useApp, visible } from '../store'
import { moduleLabel, useT } from '../i18n'
import { useAdd } from '../nav'
import { EmojiField, GlassButton, Icon, QuickAdd, Row, Screen, Section, Sheet, Swipe, TextRow, VisibilityFields, haptic, offerUndo, toast } from '../ui'
import { catEmoji, catTitle } from '../lib/cats'
import { groceryEmoji } from '../lib/categories'
import { today } from '../lib/date'
import { sameThing, shelfOf, termOf } from '../lib/terms'
import { useView } from '../lib/views'
import { ShopView } from './Views'
import type { Grocery, State, Term } from '../types'

const cap = (x: string) => x[0].toUpperCase() + x.slice(1)

/** A thing to buy on the right shelf, with our own dictionary in mind. */
export const newGrocery = (st: State, title: string, category?: string): Grocery =>
  ({ ...base(st.me), title: cap(title.trim()), category: category ?? shelfOf(st, title), done: false })

/** Add items (comma-separated) to the list; a known item, also under our own name for it, is just un-ticked. */
export function addItems(st: State, text: string, category?: string) {
  for (const title of text.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean)) {
    const existing = st.groceries.find((g) => sameThing(st.terms, g.title, title))
    if (existing) { existing.done = false; existing.doneAt = undefined; if (category) existing.category = category; continue }
    st.groceries.unshift(newGrocery(st, title, category))
  }
}

export default function Groceries({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const [edit, setEdit] = useState<Grocery | null>(null)
  const [words, setWords] = useState(false)
  const [fold, setFold] = useView('groceries-add', ['closed', 'open'])
  const box = useRef<HTMLDivElement>(null)
  const list = visible(s.groceries, s.me)
  const todo = list.filter((g) => !g.done)
  const bought = list.filter((g) => g.done)
  const cats = s.groceryCats.filter((c) => !c.hidden)
  const hideBought = s.prefs.groceryHideBought
  // Items whose shelf was hidden or deleted still show up, under "other"; what nobody could place is looked up in our dictionary.
  const catOf = (g: Grocery) => (g.category !== 'other' && cats.some((c) => c.id === g.category) ? g.category : g.category === 'other' ? termOf(s.terms, g.title) ? shelfOf(s, g.title) : 'other' : 'other')

  // Items bought most often that aren't on the list right now.
  const counts = new Map<string, number>()
  for (const g of list) counts.set(g.title, (counts.get(g.title) ?? 0) + (g.done ? 2 : 1))
  const frequent = [...counts.entries()].filter(([title]) => !todo.some((g) => g.title === title))
    .sort((a, b) => b[1] - a[1]).slice(0, 8).map(([title]) => title)

  const toggle = (id: string) => update((st) => {
    const g = st.groceries.find((x) => x.id === id)!
    g.done = !g.done
    g.doneAt = g.done ? today() : undefined
  })
  const remove = (id: string) => update((st) => { st.groceries = st.groceries.filter((x) => x.id !== id) })
  const add = (text: string) => { haptic('select'); update((st) => addItems(st, text)) }
  const openAdd = () => { setFold('open'); setTimeout(() => box.current?.querySelector('input')?.focus({ preventScroll: true }), 60) }
  useAdd('groceries', openAdd)

  const { title } = moduleLabel(s, 'groceries')
  const open = fold === 'open'
  return (
    <Screen title={title} back={back} accent="groceries" subtitle={todo.length ? `${todo.length} ${t('groceriesLeft')}` : undefined}
      right={<GlassButton icon="plus" label={t('add')} onClick={openAdd} />}
      head={
        <div className={'fold' + (open ? ' open' : '')}>
          <button className="fold-head lg" aria-expanded={open} onClick={() => { haptic('select'); setFold(open ? 'closed' : 'open') }}>
            <span>✍️</span><b>{t('gro.quick')}</b><Icon name="fwd" />
          </button>
          <div className="fold-body" {...(open ? {} : { inert: '' })}>
            <div ref={box}>
              <QuickAdd placeholder={t('gro.placeholder')} onAdd={add} />
              {s.prefs.groceryQuickChips && frequent.length > 0 && (
                <div className="chips">
                  {frequent.map((f) => <button key={f} className="chip" onClick={() => add(f)}>+ {f}</button>)}
                </div>
              )}
              <div className="chips">
                <button className="chip" onClick={() => setWords(true)}>📖 {t('term.title')}{s.terms.length ? ` · ${s.terms.length}` : ''}</button>
                {bought.length > 0 && <>
                  <button className="chip" onClick={() => update((st) => { st.prefs.groceryHideBought = !st.prefs.groceryHideBought })}>
                    {hideBought ? `👁️ ${t('showBought')}` : `🙈 ${t('hideBought')}`} · {bought.length}
                  </button>
                  <button className="chip" onClick={() => { const prev = s; haptic('delete'); update((st) => { st.groceries = st.groceries.filter((g) => !g.done || !visible([g], st.me).length) }); offerUndo(prev) }}>🧹 {t('clearBought')}</button>
                </>}
              </div>
            </div>
          </div>
        </div>
      }>

      <ShopView todo={todo} bought={bought} catOf={catOf} toggle={toggle} remove={remove} onEdit={setEdit} />

      {edit && <GroceryEditor item={edit} onClose={() => setEdit(null)} />}
      {words && <TermsSheet onClose={() => setWords(false)} />}
    </Screen>
  )
}

/* ---------- our own words ---------- */
export function TermsSheet({ onClose, start }: { onClose: () => void; start?: Partial<Term> }) {
  const s = useApp()
  const t = useT()
  const [edit, setEdit] = useState<Term | null>(start ? { ...base(s.me), word: '', meaning: '', ...start } : null)
  const list = visible(s.terms, s.me).sort((a, b) => a.word.localeCompare(b.word, s.lang))
  return (
    <Sheet title={`📖 ${t('term.title')}`} onClose={onClose}>
      <Section footer={t('term.hint')}>
        {list.map((x) => (
          <Swipe key={x.id} onDelete={() => update((st) => { st.terms = st.terms.filter((k) => k.id !== x.id) })}>
            <Row icon={groceryEmoji(x.meaning) ?? catEmoji(s, 'grocery', x.category ?? 'other')} title={x.word} sub={`= ${x.meaning}`} chevron onClick={() => setEdit(x)} />
          </Swipe>
        ))}
        <button className="row tap accent" onClick={() => setEdit({ ...base(s.me), word: '', meaning: '' })}>+ {t('term.add')}</button>
      </Section>
      {edit && <TermEditor key={edit.id} term={edit} onClose={() => setEdit(null)} />}
    </Sheet>
  )
}

function TermEditor({ term, onClose }: { term: Term; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [v, setV] = useState(term)
  const isNew = !s.terms.some((x) => x.id === term.id)
  const guess = shelfOf({ terms: [], groceryCats: s.groceryCats }, v.meaning)
  const shelf = v.category ?? guess
  const save = () => update((st) => {
    const x = { ...v, word: v.word.trim().toLowerCase(), meaning: v.meaning.trim(), category: shelf }
    // The same word twice makes no sense: the later explanation wins.
    const same = st.terms.find((k) => k.id !== x.id && k.word.toLowerCase() === x.word)
    st.terms = [x, ...st.terms.filter((k) => k.id !== x.id && k !== same)]
    // What is already on the list moves to its proper shelf.
    for (const g of st.groceries) if (termOf([x], g.title)) g.category = shelf
  })
  return (
    <Sheet title={isNew ? t('term.add') : v.word} onClose={onClose} onDone={() => { save(); toast(t('term.saved', { x: v.word.trim() })) }} doneDisabled={!v.word.trim() || !v.meaning.trim()}>
      <Section header={t('term.word')}><TextRow value={v.word} onChange={(word) => setV({ ...v, word })} placeholder={t('term.wordPh')} autoFocus={!term.word} /></Section>
      <Section header={t('term.means')}><TextRow value={v.meaning} onChange={(meaning) => setV({ ...v, meaning })} placeholder={t('term.meansPh')} autoFocus={!!term.word && !term.meaning} /></Section>
      <div className="section-header" style={{ padding: '0 30px 8px' }}>{t('term.shelf')}</div>
      <ShelfPicker value={shelf} onChange={(category) => setV({ ...v, category })} />
      {!isNew && <Section><button className="row tap destructive" onClick={() => { update((st) => { st.terms = st.terms.filter((x) => x.id !== v.id) }); onClose() }}>{t('delete')}</button></Section>}
    </Sheet>
  )
}

function ShelfPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const s = useApp()
  return (
    <div className="cat-grid">
      {s.groceryCats.filter((c) => !c.hidden).map((c) => (
        <button key={c.id} className={'cat-btn' + (value === c.id ? ' on' : '')} aria-pressed={value === c.id} onClick={() => { haptic('select'); onChange(c.id) }}>
          <span className="ce">{c.emoji}</span>{catTitle(s, 'grocery', c.id)}
        </button>
      ))}
    </div>
  )
}

const GROCERY_PICKS = ['🍎', '🍌', '🍊', '🍋', '🍇', '🍓', '🍒', '🍑', '🍍', '🥭', '🍉', '🥝', '🥑', '🍅', '🥒', '🫑', '🌽', '🥕', '🥔', '🧅', '🧄', '🥦', '🥬', '🍄', '🌿',
  '🥛', '🧀', '🧈', '🥚', '🍞', '🥐', '🥖', '🥞', '🍰', '🍪', '🍫', '🍬', '🍯', '🥜', '🍿', '🥩', '🍗', '🥓', '🍖', '🌭', '🐟', '🦐', '🦑',
  '🍚', '🍝', '🍜', '🥣', '🥫', '🫗', '🫒', '🧂', '☕️', '🍵', '🧃', '🥤', '💧', '🍺', '🍷', '🍾', '🥃', '🧊', '🍦', '🥟', '🍕',
  '🧻', '🧼', '🧴', '🫧', '🧽', '🪥', '🛍️', '🔋', '💡', '💊', '👶', '🦴', '💐']

function GroceryEditor({ item, onClose }: { item: Grocery; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [v, setV] = useState(item)
  const [word, setWord] = useState(false)
  const term = termOf(s.terms, v.title)
  return (
    <Sheet title={item.title} onClose={onClose} doneDisabled={!v.title.trim()}
      onDone={() => update((st) => { st.groceries = st.groceries.map((g) => (g.id === v.id ? v : g)) })}>
      <Section><TextRow value={v.title} onChange={(title) => setV({ ...v, title })} placeholder={t('title')} /></Section>
      <Section footer={term ? undefined : t('term.ask')}>
        <Row icon="📖" title={term ? `${term.word} = ${term.meaning}` : t('term.explain')} chevron onClick={() => setWord(true)} />
      </Section>
      <div className="section-header" style={{ padding: '0 30px 8px' }}>{t('category')}</div>
      <ShelfPicker value={v.category} onChange={(category) => setV({ ...v, category })} />
      <EmojiField value={v} onChange={setV} extra={GROCERY_PICKS} />
      <VisibilityFields value={v} onChange={setV} />
      <Section>
        <button className="row tap destructive" onClick={() => { update((st) => { st.groceries = st.groceries.filter((g) => g.id !== v.id) }); onClose() }}>{t('delete')}</button>
      </Section>
      {word && <TermEditor term={term ?? { ...base(s.me), word: v.title.toLowerCase(), meaning: '' }} onClose={() => {
        setWord(false)
        // The explanation may have moved this very thing to another shelf.
        setV((x) => ({ ...x, category: getStateShelf(x) }))
      }} />}
    </Sheet>
  )
}
/** The shelf of an item as saved right now (a term just written can have moved it). */
const getStateShelf = (g: Grocery) => getState().groceries.find((x) => x.id === g.id)?.category ?? g.category
