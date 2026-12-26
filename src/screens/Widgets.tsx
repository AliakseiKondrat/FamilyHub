import { useState, type CSSProperties } from 'react'
import { G } from '../icons'
import { uid, update, useApp } from '../store'
import { useT, type TKey } from '../i18n'
import { Order, Row, Section, Segmented, Switch, TextRow, ToggleRow, ask, haptic, move, toast } from '../ui'
import { PRESETS, accentColors } from '../theme'
import { readable } from '../lib/contrast'
import { previewWidget, widgetScript } from '../lib/widget'
import { BIG, MAX_WIDGETS, PAD, ROW, TITLE, cleanWidgets, newWidget, type WidgetBlock, type WidgetCfg, type WidgetItem, type WidgetModel } from '../../supabase/functions/api/widget'

const BLOCK: Record<WidgetBlock, { emoji: string; key: TKey }> = {
  tasks: { emoji: '✅', key: 'wg.b.tasks' }, events: { emoji: '📅', key: 'wg.b.events' }, groceries: { emoji: '🛒', key: 'wg.b.groceries' },
  trip: { emoji: '✈️', key: 'wg.b.trip' }, goal: { emoji: '🎯', key: 'wg.b.goal' }, status: { emoji: '💬', key: 'wg.b.status' }, thought: { emoji: '💗', key: 'wg.b.thought' },
}
type Shown = 'small' | 'medium' | 'large'
const BOX: Record<Shown, [number, number]> = { small: [158, 158], medium: [338, 158], large: [338, 354] }

/** The preview: the same rows and sizes as in the Scriptable script, on a widget of a usual iPhone. */
export function WidgetView({ m, size }: { m: WidgetModel; size: Shown }) {
  const [width, height] = BOX[size]
  const clamp = (n: number): CSSProperties => ({ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: n, overflow: 'hidden' })
  const item = (x: WidgetItem, i: number) => {
    switch (x.k) {
      case 'gap': return <span key={i} style={{ flex: '1 1 0' }} />
      case 'title': return <b key={i} className="wg-title" style={{ height: TITLE }}>{x.text}</b>
      case 'big': return <b key={i} className="wg-big" style={{ height: BIG }}>{x.text}</b>
      case 'text': return <span key={i} className="wg-text" style={{ ...clamp(x.lines), fontSize: x.size, fontWeight: x.bold ? 600 : 400, opacity: x.bold ? 1 : 0.85 }}>{x.text}</span>
      case 'bar': return <span key={i} className="wg-bar"><i style={{ width: `${Math.max(3, x.value * 100)}%` }} /></span>
      case 'line': return (
        <span key={i} className="wg-line" style={{ minHeight: ROW }}>
          <i>{x.icon}</i><span style={clamp(x.lines)}>{x.text}</span>{x.detail && <small>{x.detail}</small>}
        </span>
      )
    }
  }
  return (
    <div className={'wg' + (m.bg ? '' : ' auto')} style={{ width, height, padding: PAD, background: m.bg ? `linear-gradient(135deg, ${m.bg[0]}, ${m.bg[1]})` : undefined }}>
      {m.items.map(item)}
    </div>
  )
}

/** White text has to be read on any of them, so the bright ones are taken a little darker. */
const deep = ([a, b]: [string, string]): [string, string] => [readable(a, '#ffffff', 4.5), readable(b, '#ffffff', 4.5)]

export function WidgetBuilder() {
  const s = useApp()
  const t = useT()
  const list = cleanWidgets(s.prefs.widgets, s.lang)
  const [at, setAt] = useState(list[0].id)
  const [size, setSize] = useState<Shown>('medium')
  const cur = list.find((w) => w.id === at) ?? list[0]
  const save = (widgets: WidgetCfg[]) => update((st) => { st.prefs = { ...st.prefs, widgets } })
  const set = (patch: Partial<WidgetCfg>) => save(list.map((w) => (w.id === cur.id ? { ...w, ...patch } : w)))
  const taken = (name: string, but?: string) => list.some((w) => w.id !== but && w.name.trim().toLowerCase() === name.trim().toLowerCase())
  const add = () => {
    let n = list.length + 1
    while (taken(`${t('wg.one')} ${n}`)) n++
    const w = newWidget(uid(), `${t('wg.one')} ${n}`, ['trip', 'thought'], deep(PRESETS.sky))
    save([...list, w]); setAt(w.id); haptic('done')
  }
  const remove = async () => {
    if (!(await ask(t('wg.deleteAsk', { name: cur.name }), { ok: t('delete'), danger: true }))) return
    save(list.filter((w) => w.id !== cur.id)); setAt(list.find((w) => w.id !== cur.id)!.id)
  }
  const colors = [accentColors('today', s), ...Object.values(PRESETS)].map(deep).filter((c, i, all) => all.findIndex((x) => x.join() === c.join()) === i)
  const own = cur.bg && !colors.some((c) => c.join().toLowerCase() === cur.bg!.join().toLowerCase()) ? [cur.bg] : []
  const first = cur.id === list[0].id
  const bad = !cur.name.trim() ? t('wg.noName') : taken(cur.name, cur.id) ? t('wg.sameName') : ''

  return (
    <>
      <div className="chips wg-tabs" role="tablist">
        {list.map((w) => <button key={w.id} role="tab" aria-selected={w.id === cur.id} className={'chip' + (w.id === cur.id ? ' on' : '')} onClick={() => { haptic('select'); setAt(w.id) }}>{w.name.trim() || '…'}</button>)}
        {list.length < MAX_WIDGETS && <button className="chip" onClick={add}>＋ {t('wg.add')}</button>}
      </div>
      <div style={{ margin: '0 14px 12px' }}>
        <Segmented inSheet value={size} onChange={setSize} options={[{ value: 'small', label: t('wg.small') }, { value: 'medium', label: t('wg.medium') }, { value: 'large', label: t('wg.large') }]} />
      </div>
      <div className="wg-stage"><WidgetView m={previewWidget(s, cur, size)} size={size} /></div>
      <Section header={t('wg.show')} footer={t('wg.showHint')} className="compact">
        {cur.blocks.map((b, i) => (
          <Row key={b.id} icon={BLOCK[b.id].emoji} title={t(BLOCK[b.id].key)} dim={!b.on}
            right={<div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Order i={i} n={cur.blocks.length} onMove={(d) => set({ blocks: move(cur.blocks, i, d) })} />
              <Switch on={b.on} onChange={(on) => set({ blocks: cur.blocks.map((x) => (x.id === b.id ? { ...x, on } : x)) })} />
            </div>} />
        ))}
      </Section>
      <Section header={t('color')} footer={cur.bg ? undefined : t('wg.autoHint')}>
        <div className="preset-grid">
          <button className={'preset wg-auto' + (cur.bg ? '' : ' on')} onClick={() => { haptic('select'); set({ bg: null }) }} aria-label={t('wg.auto')} aria-pressed={!cur.bg} />
          {[...own, ...colors].map((c, i) => (
            <button key={c.join()} className={'preset' + (cur.bg?.join().toLowerCase() === c.join().toLowerCase() ? ' on' : '')} style={{ background: `linear-gradient(135deg, ${c[0]}, ${c[1]})` }}
              onClick={() => { haptic('select'); set({ bg: c }) }} aria-label={`${t('color')} ${i + 1}`} aria-pressed={cur.bg?.join() === c.join()} />
          ))}
        </div>
      </Section>
      <Section header={t('wg.name')} footer={bad ? `⚠︎ ${bad}` : first ? t('wg.paramFirst') : t('wg.param', { name: cur.name.trim() })}>
        <TextRow value={cur.name} onChange={(name) => set({ name: name.slice(0, 40) })} placeholder={t('wg.one')} />
        <ToggleRow label={t('wg.title')} on={cur.title} onChange={(title) => set({ title })} />
        {!first && !bad && <button className="row tap accent" onClick={() => navigator.clipboard.writeText(cur.name.trim()).then(() => toast(t('copied')))}><G e="📋" /> {t('wg.copyName')}</button>}
        {list.length > 1 && <button className="row tap destructive" onClick={remove}>{t('wg.delete')}</button>}
      </Section>
    </>
  )
}

/** How to put it on the Home Screen; the script is the same for all widgets and is pasted once. */
export function WidgetInstall({ apiKey }: { apiKey: string | null }) {
  const t = useT()
  return (
    <Section header={t('wg.install')} footer={t('wg.once')}>
      {(['w1', 'w2', 'w3', 'w4', 'w5'] as const).map((k, i) => <Row key={k} className="wg-step" icon={<b>{i + 1}</b>} title={<span style={{ fontWeight: 400 }}>{t(k)}</span>} />)}
      <button className="row tap accent" disabled={!apiKey} style={{ opacity: apiKey ? 1 : 0.4 }}
        onClick={() => apiKey && navigator.clipboard.writeText(widgetScript(apiKey, { offline: t('wg.offline'), badKey: t('wg.badKey') })).then(() => toast(t('copied')))}><G e="📋" /> {apiKey ? t('copyScript') : t('needKey')}</button>
    </Section>
  )
}
