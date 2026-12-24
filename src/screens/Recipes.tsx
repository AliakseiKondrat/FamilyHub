import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { G } from '../icons'
import { safeUrl } from '../lib/link'
import { createPortal } from 'react-dom'
import { base, getState, update, useApp, visible } from '../store'
import { moduleLabel, useT } from '../i18n'
import { Check, DateRow, Empty, Icon, Marks, Row, Screen, Section, Segmented, Sheet, Stars, Swipe, TextRow, ToggleRow, VisibilityFields, haptic, toast } from '../ui'
import { addDays, fmtDate, fromISO, today } from '../lib/date'
import type { TKey } from '../i18n'
import { atHome, coreOf, hasAt, isIngredient, needOf, putHome, usedUp, weekNeeds, type Need } from '../lib/pantry'
import { StockSheet, stockItem } from './Stock'
import { useView } from '../lib/views'
import { addItems } from './Groceries'
import { supabase } from '../lib/supabase'
import { API_BASE } from '../lib/widget'
import type { Cook, Meal, Recipe } from '../types'

const MEALS = ['breakfast', 'lunch', 'dinner', 'dessert', 'snack'] as const
const MEAL_EMOJI: Record<(typeof MEALS)[number], string> = { breakfast: '🥞', lunch: '🍲', dinner: '🍝', dessert: '🍰', snack: '🥪' }
const rating = (r: Recipe) => { const x = (r.cooks ?? []).filter((c) => c.rating).map((c) => c.rating!); return x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0 }
const lastCook = (r: Recipe) => [...(r.cooks ?? [])].sort((a, b) => b.date.localeCompare(a.date))[0]
import { CoverBox, CoverPicker, fetchPreview, isFleeting, ownCopy, relink, useAutoCovers, type LinkPreview } from '../cover'
import { dishEmoji, dishHue, isPlaceholder } from '../lib/dish'
import { isPost, readCaption } from '../../supabase/functions/api/caption'

/** Title, photo, ingredients and steps from a recipe page (schema.org data, read on our server). */
async function importRecipe(url: string): Promise<(Partial<Recipe> & { sure?: boolean }) | null> {
  if (/youtu\.?be/i.test(url)) return fetchPreview(url)
  const token = (await supabase?.auth.getSession())?.data.session?.access_token
  if (!token) return null
  const r = await fetch(`${API_BASE}/recipe?url=${encodeURIComponent(url)}`, { headers: { Authorization: `Bearer ${token}` } }).then((x) => x.json()).catch(() => null)
  // A post comes as one long name: the dish, what goes into it and the steps are inside.
  if (r?.title && isPost(r.title)) { const c = readCaption(r.title); Object.assign(r, { title: c.title ?? '', sure: c.sure }, !r.ingredients?.length && { ingredients: c.ingredients }, !r.steps?.length && { steps: c.steps }) }
  if (!r || r.error || (!r.title && !r.image && !r.ingredients?.length)) return null
  return { title: r.title, image: r.image, ingredients: r.ingredients ?? [], steps: r.steps ?? [], minutes: r.minutes, servings: r.servings, sure: r.sure }
}

/** A whole post that got into the name is put right at once, without the network. Runs with the app: names are shown in search, on Today and in the week menu too. */
export function cleanRecipeNames() {
  const s = getState()
  const bad = visible(s.recipes, s.me).filter((r) => isPost(r.title))
  if (!bad.length) return
  update((st) => { for (const b of bad) { const r = st.recipes.find((x) => x.id === b.id); if (r) fill(r, { ...readCaption(r.title) }) } })
}

/** Pictures for recipes saved by a link; with them come a name in place of a whole post, and the ingredients nobody typed in. */
function useRecipeLinks(all: Recipe[]) {
  useAutoCovers(all.map((r) => ({ id: r.id, url: r.url, cover: r.image })), (id, p) => update((st) => {
    const r = st.recipes.find((x) => x.id === id)
    if (r) { fill(r, p); r.image = p.image ?? (p.title ? '' : r.image) }
  }), importRecipe)
}
function fill(r: Recipe, p: LinkPreview & Partial<Recipe>) {
  if (isPost(r.title)) r.title = p.title || readCaption(r.title).title || r.title.slice(0, 60)
  else if (isPlaceholder(r.title) && p.title && (p.sure || /youtu/i.test(r.url ?? ''))) r.title = p.title.slice(0, 90)
  if (!r.ingredients.length && (p.ingredients?.length ?? 0) > 1) r.ingredients = p.ingredients!
  if (!r.steps?.length && (p.steps?.length ?? 0) > 1) r.steps = p.steps
}
/** The picture of a recipe, or the dish itself on a colour of its own. */
const Dish = ({ r, className, children }: { r: Recipe; className: string; children?: ReactNode }) => (
  <CoverBox className={className + ' dish'} src={r.image} style={{ '--h': dishHue(r.id) } as CSSProperties} fallback={<span>{dishEmoji(r)}</span>}>{children}</CoverBox>
)

export default function Recipes({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const [tag, setTag] = useState<string | null>(null)
  const [edit, setEdit] = useState<Recipe | null>(null)
  const [cook, setCook] = useState<Recipe | null>(null)
  const [roulette, setRoulette] = useState(false)
  const [view, setView] = useView('recipes', ['all', 'home', 'week'])
  const all = visible(s.recipes, s.me)
  useRecipeLinks(all)
  const tags = [...new Set(all.flatMap((r) => r.tags))].sort()
  const meals = MEALS.filter((m) => all.some((r) => r.meal === m))
  const list = all.filter((r) => (tag === '__someday' ? r.someday : tag === '__fav' ? r.favorite : tag?.startsWith('__meal:') ? r.meal === tag.slice(7) : !tag || r.tags.includes(tag)))
  const regular = list.filter((r) => !r.someday || tag === '__someday')
  const someday = tag === '__someday' ? [] : list.filter((r) => r.someday)

  const card = (r: Recipe) => (
    <button key={r.id} className="recipe-card" onClick={() => setEdit(r)}>
      <Dish className="rc-img" r={r}>
        {r.cooked > 0 && <span className="rc-badge"><G e="👩‍🍳" /> {r.cooked}{rating(r) ? ` · ★ ${rating(r).toFixed(1)}` : ''}</span>}
        {r.favorite && <span className="rc-fav"><G e="⭐" /></span>}
      </Dish>
      <div className="rc-title">{r.title} <Marks x={r} /></div>
      <div className="rc-sub">{[r.meal && MEAL_EMOJI[r.meal], r.minutes && t('minutesN', { n: r.minutes }), r.difficulty && '🔪'.repeat(r.difficulty), ...r.tags.slice(0, 2).map((x) => '#' + x)].filter(Boolean).join(' · ')}</div>
    </button>
  )

  return (
    <Screen title={moduleLabel(s, 'recipes').title} back={back} accent="recipes"
      actions={all.length > 1 ? [{ icon: '🎲', label: t('rc.roulette'), onClick: () => setRoulette(true) }] : undefined}
      head={<>
        <Segmented value={view} onChange={setView} options={[{ value: 'all', label: `📖 ${t('rc.v.all')}` }, { value: 'home', label: `🥕 ${t('rc.v.home')}` }, { value: 'week', label: `🗓️ ${t('rc.v.week')}` }]} />
        {view === 'all' && <div className="chips">
        <button className={'chip' + (!tag ? ' on' : '')} onClick={() => setTag(null)}>{t('all')}</button>
        {all.some((r) => r.favorite) && <button className={'chip' + (tag === '__fav' ? ' on' : '')} onClick={() => setTag('__fav')}><G e="⭐" /> {t('rc.fav')}</button>}
        {meals.map((m) => <button key={m} className={'chip' + (tag === '__meal:' + m ? ' on' : '')} onClick={() => setTag('__meal:' + m)}>{MEAL_EMOJI[m]} {t(`rc.meal.${m}` as TKey)}</button>)}
        <button className={'chip' + (tag === '__someday' ? ' on' : '')} onClick={() => setTag('__someday')}><G e="🕸️" /> {t('someday')}</button>
        {tags.map((x) => <button key={x} className={'chip' + (tag === x ? ' on' : '')} onClick={() => setTag(x)}>#{x}</button>)}
        </div>}
      </>}>
      {view === 'home' && <FromHome recipes={all} onOpen={setEdit} />}
      {view === 'week' && <WeekMenu recipes={all} onOpen={setEdit} />}
      {view === 'all' && list.length === 0 && <Empty emoji="🍳" text={t('empty')} />}
      {view === 'all' && regular.length > 0 && <div className="recipe-grid">{regular.map(card)}</div>}
      {view === 'all' && someday.length > 0 && <>
        <div className="section-header" style={{ padding: '6px 30px 8px' }}><span><G e="🕸️" /> {t('someday')}</span></div>
        <div className="recipe-grid">{someday.map(card)}</div>
      </>}
      {edit && <RecipeEditor recipe={edit} onClose={() => setEdit(null)} onCook={(r) => { setEdit(null); setCook(r) }} />}
      {cook && <CookMode recipe={cook} onClose={() => setCook(null)} />}
      {roulette && <RouletteSheet recipes={all} onOpen={(r) => { setRoulette(false); setEdit(r) }} onClose={() => setRoulette(false)} />}
    </Screen>
  )
}

/** Put things on the shopping list and offer the way back. */
function buy(titles: string[], t: ReturnType<typeof useT>) {
  if (!titles.length) return
  const was = getState().groceries
  update((st) => addItems(st, titles.map((x) => x.replace(/[,;]/g, ' ')).join(','), undefined))
  haptic('done')
  toast(t('rc.toList', { n: titles.length }), { label: t('undo'), onClick: () => update((st) => { st.groceries = was }) }, 4500)
}

/** What can be cooked from what is at home: everything is there, one thing is missing, or a few. */
function FromHome({ recipes, onOpen }: { recipes: Recipe[]; onOpen: (r: Recipe) => void }) {
  const s = useApp()
  const t = useT()
  const [check, setCheck] = useState<Recipe | null>(null)
  const [stock, setStock] = useState(false)
  const groceries = visible(s.groceries, s.me)
  const home = atHome(s, groceries)
  const needs = recipes.filter((r) => r.ingredients.length > 0).map((r) => needOf(s, groceries, r)).sort((a, b) => (a.missing.length + a.list.length) - (b.missing.length + b.list.length) || (b.recipe.favorite ? 1 : 0) - (a.recipe.favorite ? 1 : 0))
  const lack = (n: Need) => n.missing.length + n.list.length
  const groups = [
    { key: 'rc.h.all', items: needs.filter((n) => lack(n) === 0) }, { key: 'rc.h.one', items: needs.filter((n) => lack(n) === 1) },
    { key: 'rc.h.few', items: needs.filter((n) => lack(n) > 1 && n.home.length > 0) },
  ] as const
  const bare = recipes.filter((r) => !r.ingredients.length).length
  return (
    <>
      <Section>
        <Row icon="🧺" title={t('rc.h.stock')} sub={home.length ? home.slice(0, 6).map((g) => g.title).join(', ') + (home.length > 6 ? '…' : '') : t('rc.h.stockNone')} detail={String(home.length)} chevron onClick={() => setStock(true)} />
      </Section>
      {groups.every((g) => !g.items.length) && <Empty emoji="🥕" text={t('rc.h.empty')} />}
      {groups.map((g) => g.items.length > 0 && (
        <Section key={g.key} big header={t(g.key)}>
          {g.items.slice(0, 12).map((n) => (
            <Row key={n.recipe.id} left={<Dish className="rc-mini" r={n.recipe} />} title={<>{n.recipe.title} <Marks x={n.recipe} /></>}
              sub={<>
                {n.missing.length > 0 && <span>{t('rc.h.no', { x: n.missing.slice(0, 3).join(', ') + (n.missing.length > 3 ? '…' : '') })}</span>}
                {n.list.length > 0 && <span><G e="🛒" /> {n.list.slice(0, 2).join(', ')}</span>}
                {!lack(n) && n.recipe.minutes && <span>{t('minutesN', { n: n.recipe.minutes })}</span>}
              </>}
              right={n.missing.length > 0 ? <button className="chip" aria-label={`${t('rc.h.add')}: ${n.recipe.title}`} onClick={(e) => { e.stopPropagation(); buy(n.missing, t) }}>+ 🛒</button> : undefined}
              chevron={!n.missing.length} onClick={() => setCheck(n.recipe)} />
          ))}
        </Section>
      ))}
      {bare > 0 && <div className="section-footer" style={{ margin: '0 24px 16px' }}>{t('rc.h.bare', { n: bare })}</div>}
      {stock && <StockSheet onClose={() => setStock(false)} />}
      {check && <IngredientsSheet recipe={check} onOpen={() => { const r = check; setCheck(null); onOpen(r) }} onClose={() => setCheck(null)} />}
    </>
  )
}

/** The ingredients of one recipe with what we have; a wrong guess is put right with a tap. */
function IngredientsSheet({ recipe, onOpen, onClose }: { recipe: Recipe; onOpen: () => void; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const groceries = visible(s.groceries, s.me)
  const rows = recipe.ingredients.map((x) => ({ x, has: hasAt(s, groceries, x) }))
  const missing = rows.filter((r) => r.has === 'no').map((r) => r.x)
  const flip = (x: string, home: boolean) => { haptic('select'); update((st) => {
    if (!home) { putHome(st, stockItem(st, coreOf(st, x))); return }
    for (const h of atHome(st, visible(st.groceries, st.me), visible(st.stock, st.me))) if (isIngredient(st.terms, x, h.title)) usedUp(st, h, stockItem(st, h.title))
  }) }
  return (
    <Sheet title={recipe.title} onClose={onClose}>
      <Section footer={t('rc.h.fix')}>
        {rows.map((r, i) => <Row key={i} left={<Check on={r.has === 'home'} onChange={() => flip(r.x, r.has === 'home')} color="var(--green)" />} title={r.x} detail={r.has === 'list' ? t('rc.h.onList') : undefined} />)}
      </Section>
      <Section>
        {missing.length > 0 && <button className="row tap accent" onClick={() => { buy(missing, t); onClose() }}><G e="🛒" /> {t('rc.h.add')} · {missing.length}</button>}
        <button className="row tap accent" onClick={onOpen}><G e="📖" /> {t('rc.open')}</button>
      </Section>
    </Sheet>
  )
}

/** Dinners from Monday to Sunday: a recipe or just words, and the shopping for all of them in one tap. */
function WeekMenu({ recipes, onOpen }: { recipes: Recipe[]; onOpen: (r: Recipe) => void }) {
  const s = useApp()
  const t = useT()
  const [shift, setShift] = useState(0)
  const [pick, setPick] = useState<string | null>(null)
  const d = today()
  const monday = addDays(d, -((fromISO(d).getDay() - s.prefs.weekStart + 7) % 7) + shift * 7)
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const meals = visible(s.meals, s.me).filter((m) => m.date >= days[0] && m.date <= days[6])
  const needs = weekNeeds(s, visible(s.groceries, s.me), recipes, meals.filter((m) => m.date >= d))
  const free = days.filter((x) => x >= d && !meals.some((m) => m.date === x))
  const fmt = (x: string) => fmtDate(x, s.lang, { day: 'numeric', month: 'long' })
  const suggest = () => {
    const used = new Set(meals.map((m) => m.recipeId))
    const pool = recipes.filter((r) => !r.someday && !used.has(r.id) && (!r.meal || r.meal === 'dinner' || r.meal === 'lunch') && lastCook(r)?.again !== false).sort(() => Math.random() - 0.5)
    if (!pool.length) { toast(t('rc.w.noPool')); return }
    const added: Meal[] = free.slice(0, pool.length).map((date, i) => ({ ...base(s.me), date, title: pool[i].title, recipeId: pool[i].id }))
    update((st) => { st.meals.push(...added) })
    haptic('done')
    toast(t('rc.w.filled', { n: added.length }), { label: t('undo'), onClick: () => update((st) => { st.meals = st.meals.filter((m) => !added.some((a) => a.id === m.id)) }) }, 4500)
  }
  return (
    <>
      <div className="duo-head">
        <button className="duo-nav" aria-label={t('cal.prevWeek')} onClick={() => { haptic('select'); setShift(shift - 1) }}><Icon name="back" /></button>
        <b>{shift === 0 ? t('rc.w.this') : `${fmt(days[0])} – ${fmt(days[6])}`}</b>
        <button className="duo-nav" aria-label={t('cal.nextWeek')} onClick={() => { haptic('select'); setShift(shift + 1) }}><Icon name="fwd" /></button>
      </div>
      <div className="menu-week">
        {days.map((x) => {
          const list = meals.filter((m) => m.date === x)
          return (
            <div key={x} className={'menu-day' + (x === d ? ' now' : '') + (x < d ? ' past' : '')}>
              <div className="menu-date"><b className="cap">{fmtDate(x, s.lang, { weekday: 'short' })}</b><span>{fromISO(x).getDate()}</span></div>
              <div className="menu-meals">
                {list.map((m) => {
                  const r = recipes.find((y) => y.id === m.recipeId)
                  return (
                    <Swipe key={m.id} onDelete={() => update((st) => { st.meals = st.meals.filter((y) => y.id !== m.id) })}>
                      <Row left={r ? <Dish className="rc-mini" r={r} /> : undefined} icon={r ? undefined : '🍽️'} title={<>{r?.title ?? m.title} <Marks x={m} /></>} chevron onClick={() => (r ? onOpen(r) : setPick(x))} />
                    </Swipe>
                  )
                })}
                <button className="menu-add" aria-label={`${t('rc.w.pick')}, ${fmt(x)}`} onClick={() => setPick(x)}>{list.length ? '+' : `+ ${t('rc.w.pick')}`}</button>
              </div>
            </div>
          )
        })}
      </div>
      <Section footer={t('rc.w.hint')}>
        {needs.length > 0
          ? <button className="row tap accent" onClick={() => buy(needs, t)}><G e="🛒" /> {t('rc.w.buy')} · {needs.length}</button>
          : meals.some((m) => m.recipeId) && <Row icon="✅" title={t('rc.w.ready')} />}
        {free.length > 0 && recipes.length > 0 && <button className="row tap accent" onClick={suggest}><G e="🎲" /> {t('rc.w.fill')}</button>}
      </Section>
      {pick && <MealSheet date={pick} recipes={recipes} onClose={() => setPick(null)} />}
    </>
  )
}

function MealSheet({ date, recipes, onClose }: { date: string; recipes: Recipe[]; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [q, setQ] = useState('')
  const now = s.meals.filter((m) => m.date === date && visible([m], s.me).length)
  const list = recipes.filter((r) => r.title.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite) || a.title.localeCompare(b.title, s.lang))
  const put = (title: string, recipeId?: string) => { haptic('done'); update((st) => { st.meals.push({ ...base(st.me), date, title, recipeId }) }); onClose() }
  return (
    <Sheet title={fmtDate(date, s.lang, { weekday: 'long', day: 'numeric', month: 'long' })} onClose={onClose}>
      <Section>
        <TextRow value={q} onChange={setQ} placeholder={t('rc.w.search')} />
        {q.trim() && <button className="row tap accent" onClick={() => put(q.trim())}>+ «{q.trim()}»</button>}
      </Section>
      {now.length > 0 && <Section header={t('rc.w.now')}>{now.map((m) => <Row key={m.id} title={m.title} right={<button className="chip" aria-label={`${t('delete')}: ${m.title}`} onClick={() => update((st) => { st.meals = st.meals.filter((x) => x.id !== m.id) })}>✕</button>} />)}</Section>}
      {list.length > 0 && <Section header={moduleLabel(s, 'recipes').title}>
        {list.map((r) => <Row key={r.id} left={<Dish className="rc-mini" r={r} />} title={r.title} sub={[r.favorite && '⭐', r.minutes && t('minutesN', { n: r.minutes })].filter(Boolean).join(' ') || undefined} onClick={() => put(r.title, r.id)} />)}
      </Section>}
    </Sheet>
  )
}

export function RecipeEditor({ recipe, onClose, onCook }: { recipe: Recipe; onClose: () => void; onCook: (r: Recipe) => void }) {
  const s = useApp()
  const t = useT()
  const [v, setV] = useState(recipe)
  const [ingredients, setIngredients] = useState(recipe.ingredients.join('\n'))
  const [steps, setSteps] = useState((recipe.steps ?? []).join('\n'))
  const [tags, setTags] = useState(recipe.tags.join(', '))
  const [busy, setBusy] = useState(false)
  const [cooked, setCooked] = useState(false)
  const isNew = !s.recipes.some((r) => r.id === recipe.id)
  const live = s.recipes.find((r) => r.id === recipe.id)
  const cooks = [...(live?.cooks ?? [])].sort((a, b) => b.date.localeCompare(a.date))
  const last = live && lastCook(live)
  const collect = (): Recipe => ({
    ...v,
    ingredients: ingredients.split('\n').map((x) => x.trim()).filter(Boolean),
    steps: steps.split('\n').map((x) => x.trim()).filter(Boolean),
    tags: tags.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean),
  })
  const save = () => update((st) => {
    const x = collect()
    if (isNew) st.recipes.unshift(x)
    // Cooking history is written straight to the store: keep it.
    else st.recipes = st.recipes.map((r) => (r.id === x.id ? { ...x, cooks: r.cooks, cooked: r.cooked, someday: r.cooked > recipe.cooked ? false : x.someday } : r))
  })
  const doImport = async () => {
    if (!v.url) return
    setBusy(true)
    const r = await importRecipe(v.url)
    if (r && isFleeting(r.image)) r.image = await ownCopy(v.id, r.image!)
    setBusy(false)
    if (!r) { toast(t('importFail')); return }
    setV({ ...v, title: v.title && !isPost(v.title) && !isPlaceholder(v.title) ? v.title : r.title || v.title, image: r.image ?? v.image, minutes: r.minutes ?? v.minutes, servings: r.servings ?? v.servings })
    if (r.ingredients?.length) setIngredients(r.ingredients.join('\n'))
    if (r.steps?.length) setSteps(r.steps.join('\n'))
    haptic()
  }
  const toGroceries = () => buy(collect().ingredients.filter((x) => hasAt(s, visible(s.groceries, s.me), x) !== 'list'), t)
  const hasSteps = steps.trim().length > 0
  return (
    <Sheet title={isNew ? t('add') : v.title} onClose={onClose} onDone={save} doneDisabled={!v.title.trim()}>
      {(!isNew || v.url || v.image) && <CoverPicker id={v.id} url={v.url} cover={v.image} title={v.title} emoji={v.title.trim() ? dishEmoji(v) : '🍳'} tall
        onChange={(p) => setV((x) => ({ ...x, ...('cover' in p ? { image: p.cover } : {}), ...(p.title ? { title: p.title } : {}) }))} />}
      <Section>
        <TextRow value={v.url ?? ''} onChange={(url) => setV({ ...v, url: url || undefined, ...('cover' in relink({ url: v.url, cover: v.image }, url) ? { image: undefined } : {}) })} placeholder={`🔗 ${t('link')}`} autoFocus={isNew} />
        {v.url && /^https?:\/\//.test(v.url) && (
          <button className="row tap accent" onClick={doImport} disabled={busy}>{busy ? '…' : `✨ ${t('importRecipe')}`}</button>
        )}
      </Section>
      <Section>
        <TextRow value={v.title} onChange={(title) => setV({ ...v, title })} placeholder={v.url ? t('caption') : t('title')} />
        <TextRow value={tags} onChange={setTags} placeholder={`# ${t('tags')}`} />
        <div className="row"><span className="label"><G e="⏱️" /> {t('minutesN', { n: '' }).trim()}</span>
          <input className="pill-input" inputMode="numeric" value={v.minutes ?? ''} style={{ maxWidth: 90 }}
            onChange={(e) => setV({ ...v, minutes: Number(e.target.value.replace(/\D/g, '')) || undefined })} />
        </div>
      </Section>
      {!isNew && (
        <Section>
          {hasSteps && <button className="row tap accent" onClick={() => { save(); onCook(collect()) }}><G e="👩‍🍳" /> {t('cookMode')}</button>}
          <button className="row tap accent" disabled={!ingredients.trim()} onClick={toGroceries}><G e="🛒" /> {t('toGroceries')}</button>
          <button className="row tap accent" onClick={() => setCooked(true)}>
            <G e="✅" /> {t('rc.cooked')} {(live?.cooked ?? 0) > 0 && <span style={{ color: 'var(--label2)', marginLeft: 'auto' }}>{t('cooked', { n: live!.cooked })}</span>}
          </button>
          {v.url && <a className="row tap accent" href={safeUrl(v.url)} target="_blank" rel="noreferrer"><G e="🔗" /> {t('open_link')}</a>}
        </Section>
      )}
      {last?.note && <Section header={`📝 ${t('rc.lastTime')}`}><div className="row thought">{last.note}</div></Section>}
      <Section>
        <ToggleRow icon="⭐" label={t('rc.fav')} on={!!v.favorite} onChange={(favorite) => setV((x) => ({ ...x, favorite: favorite || undefined }))} />
        <ToggleRow icon="🕸️" label={t('someday')} on={v.someday} onChange={(someday) => setV({ ...v, someday })} />
      </Section>
      <div style={{ margin: '0 14px 6px' }}>
        <div className="section-header" style={{ padding: '6px 16px 8px' }}>{t('rc.meal')}</div>
        <Segmented inSheet value={v.meal ?? 'none'} onChange={(m) => setV((x) => ({ ...x, meal: m === 'none' ? undefined : (m as Recipe['meal']) }))}
          options={[{ value: 'none', label: '—' }, ...MEALS.map((m) => ({ value: m, label: MEAL_EMOJI[m] }))]} />
        <div className="section-header" style={{ padding: '12px 16px 8px' }}>{t('rc.diff')}</div>
        <Segmented inSheet value={String(v.difficulty ?? 0)} onChange={(d) => setV((x) => ({ ...x, difficulty: d === '0' ? undefined : (Number(d) as Recipe['difficulty']) }))}
          options={[{ value: '0', label: '—' }, ...[1, 2, 3].map((d) => ({ value: String(d), label: t(`rc.diff${d}` as TKey) }))]} />
      </div>
      <div style={{ height: 12 }} />
      <Section header={`${t('ingredients')}${v.servings ? ` · ${t('servingsN', { n: v.servings })}` : ''}`} footer={t('ingredientsHint')}>
        <div className="row"><textarea value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder={t('ingredients')} /></div>
      </Section>
      <Section header={t('steps')} footer={t('stepsHint')}>
        <div className="row"><textarea value={steps} onChange={(e) => setSteps(e.target.value)} placeholder={t('steps')} style={{ minHeight: 140 }} /></div>
      </Section>
      <Section>
        <TextRow value={v.notes ?? ''} onChange={(notes) => setV({ ...v, notes })} placeholder={t('notes')} multiline />
      </Section>
      {cooks.length > 0 && (
        <Section header={`👩‍🍳 ${t('rc.history')}`}>
          {cooks.slice(0, 6).map((c) => <Row key={c.id} icon={c.again === false ? '🙅' : c.again ? '🔁' : '🍽️'} title={`${fmtDate(c.date, s.lang)}${c.rating ? ' · ' + '⭐'.repeat(c.rating) : ''}`} sub={c.note} />)}
        </Section>
      )}
      <VisibilityFields value={v} onChange={setV} />
      {cooked && <CookedSheet id={recipe.id} onClose={() => setCooked(false)} />}
      {!isNew && (
        <Section>
          <button className="row tap destructive" onClick={() => { update((st) => { st.recipes = st.recipes.filter((r) => r.id !== v.id) }); onClose() }}>{t('delete')}</button>
        </Section>
      )}
    </Sheet>
  )
}

/** Full-screen cooking: one big step at a time, ingredients to tick off, and the screen stays on. */
export function CookMode({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const t = useT()
  const steps = recipe.steps ?? []
  const [i, setI] = useState(-1) // -1 = ingredients
  const [got, setGot] = useState<Set<number>>(new Set())
  useEffect(() => {
    let lock: { release: () => Promise<void> } | undefined
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock?.request('screen').then((l) => { lock = l }).catch(() => {})
    return () => { lock?.release().catch(() => {}) }
  }, [])
  const done = i >= steps.length
  const go = (d: number) => { haptic('select'); setI((x) => Math.max(-1, Math.min(steps.length, x + d))) }
  return createPortal(
    <div className="cook">
      <div className="cook-top">
        <button className="glass-btn lg on-accent" onClick={onClose}><Icon name="close" /></button>
        <div className="cook-title">{recipe.title}</div>
        <div style={{ width: 40 }} />
      </div>
      <div className="cook-progress"><i style={{ width: `${((i + 1) / (steps.length + 1)) * 100}%` }} /></div>
      <div className="cook-body" key={i}>
        {i === -1 && (
          <>
            <div className="cook-label">{t('ingredients')}{recipe.servings ? ` · ${t('servingsN', { n: recipe.servings })}` : ''}</div>
            {recipe.ingredients.map((x, k) => (
              <div key={k} className="cook-ing" onClick={() => setGot((g) => { const n = new Set(g); if (n.has(k)) n.delete(k); else n.add(k); return n })}>
                <Check on={got.has(k)} onChange={() => {}} color="var(--green)" /><span className={got.has(k) ? 'dim' : ''}>{x}</span>
              </div>
            ))}
          </>
        )}
        {i >= 0 && !done && (
          <>
            <div className="cook-label">{t('stepN', { n: i + 1, m: steps.length })}</div>
            <div className="cook-step">{steps[i]}</div>
          </>
        )}
        {done && <div className="cook-step" style={{ textAlign: 'center' }}>{t('bonAppetit')}</div>}
      </div>
      <div className="cook-nav">
        <button className="glass-btn lg on-accent" onClick={() => go(-1)} disabled={i === -1}>← {t('prev')}</button>
        {done
          ? <button className="glass-btn lg tint" onClick={() => { update((st) => { const r = st.recipes.find((x) => x.id === recipe.id); if (r) { r.cooked += 1; r.someday = false; r.cooks = [...(r.cooks ?? []), { id: base(st.me).id, date: today(), by: st.me }] } }); onClose() }}><G e="✅" /> {t('markCooked')}</button>
          : <button className="glass-btn lg tint" onClick={() => go(1)}>{t('next')} →</button>}
      </div>
    </div>,
    document.body,
  )
}

/** «We cooked it!»: stars, what to change next time, cook it again? */
function CookedSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [c, setC] = useState<Cook>({ id: base(s.me).id, date: today(), by: s.me })
  const save = () => {
    update((st) => {
      const r = st.recipes.find((x) => x.id === id)
      if (!r) return
      r.cooks = [...(r.cooks ?? []), { ...c, note: c.note?.trim() || undefined }]
      r.cooked += 1
      r.someday = false
    })
    toast(t('rc.saved'))
  }
  return (
    <Sheet title={`✅ ${t('rc.cooked')}`} onClose={onClose} onDone={save}>
      <Section><DateRow label={`📅 ${t('date')}`} value={c.date} onChange={(date) => setC((x) => ({ ...x, date: date ?? today() }))} clearable={false} /></Section>
      <Section header={t('rc.cookedTitle')}>
        <div className="row" style={{ justifyContent: 'center' }}><Stars value={c.rating} onChange={(rating) => setC((x) => ({ ...x, rating: rating || undefined }))} /></div>
      </Section>
      <Section header={t('rc.nextTime')}>
        <TextRow value={c.note ?? ''} onChange={(note) => setC((x) => ({ ...x, note }))} placeholder={t('rc.nextTimePlaceholder')} multiline />
      </Section>
      <div style={{ margin: '0 14px 16px' }}>
        <div className="section-header" style={{ padding: '6px 16px 8px' }}>{t('rc.again')}</div>
        <Segmented inSheet value={c.again === undefined ? 'maybe' : c.again ? 'yes' : 'no'} onChange={(a) => setC((x) => ({ ...x, again: a === 'maybe' ? undefined : a === 'yes' }))}
          options={[{ value: 'yes', label: `🔁 ${t('rc.againYes')}` }, { value: 'maybe', label: '🤔' }, { value: 'no', label: `🙅 ${t('rc.againNo')}` }]} />
      </div>
    </Sheet>
  )
}

/** «What shall we cook?»: a random recipe by meal, time and favourites. */
function RouletteSheet({ recipes, onOpen, onClose }: { recipes: Recipe[]; onOpen: (r: Recipe) => void; onClose: () => void }) {
  const t = useT()
  const [meal, setMeal] = useState<string | null>(null)
  const [max, setMax] = useState(0)
  const [fav, setFav] = useState(false)
  const [shown, setShown] = useState<Recipe | null>(null)
  const [spinning, setSpinning] = useState(false)
  const pool = recipes.filter((r) => !r.someday && (!meal || r.meal === meal) && (!max || (r.minutes ?? 999) <= max) && (!fav || r.favorite)
    && lastCook(r)?.again !== false)
  const spin = () => {
    if (!pool.length) return
    setSpinning(true)
    let k = 0
    const tick = () => {
      setShown(pool[Math.floor(Math.random() * pool.length)])
      haptic('select')
      if (++k < 14) setTimeout(tick, 70 + k * 8)
      else setSpinning(false)
    }
    tick()
  }
  return (
    <Sheet title={`🎲 ${t('rc.roulette')}`} onClose={onClose}>
      <div className={'pl-wheel rc-wheel' + (spinning ? ' spinning' : '')}>
        <div className="pl-wheel-emoji">{spinning ? '🎲' : shown ? (shown.meal ? MEAL_EMOJI[shown.meal] : '🍳') : '🍳'}</div>
        <b>{shown ? shown.title : t('rc.rouletteHint')}</b>
        {shown && !spinning && <span>{[shown.minutes && t('minutesN', { n: shown.minutes }), shown.difficulty && t(`rc.diff${shown.difficulty}` as TKey), shown.favorite && '⭐'].filter(Boolean).join(' · ')}</span>}
      </div>
      <div className="chips pl-filters" style={{ margin: '0 16px 10px' }}>
        {MEALS.map((m) => <button key={m} className={'chip' + (meal === m ? ' on' : '')} onClick={() => setMeal(meal === m ? null : m)}>{MEAL_EMOJI[m]} {t(`rc.meal.${m}` as TKey)}</button>)}
      </div>
      <div className="chips pl-filters" style={{ margin: '0 16px 10px' }}>
        {[0, 15, 30, 60].map((m) => <button key={m} className={'chip' + (max === m ? ' on' : '')} onClick={() => setMax(m)}><G e="⏱️" /> {m ? `≤ ${m}` : t('rc.any')}</button>)}
      </div>
      <Section footer={t('rc.poolN', { n: pool.length })}><ToggleRow icon="⭐" label={t('rc.onlyFav')} on={fav} onChange={setFav} /></Section>
      <Section>
        <button className="row tap accent" disabled={!pool.length || spinning} style={!pool.length ? { opacity: 0.4 } : undefined} onClick={spin}><G e="🎲" /> {shown ? t('rc.spinAgain') : t('rc.spin')}</button>
        {shown && !spinning && <button className="row tap accent" onClick={() => onOpen(shown)}><G e="🍳" /> {t('rc.open')}</button>}
      </Section>
    </Sheet>
  )
}
