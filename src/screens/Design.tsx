import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Icon, ModIcon, G, lead } from '../icons'
import { update, useApp } from '../store'
import { moduleLabel, useT } from '../i18n'
import { Screen, Section, Sheet, ask, haptic } from '../ui'
import { ALL_MODULES, defaultDesign } from '../defaults'
import { DEFAULT_ACCENT, PRESETS, accentColors, type Accent } from '../theme'
import { activeLook, lookOf } from '../lib/unlocks'
import { detectDevice } from '../lib/platform'
import { wayToFeel } from '../lib/feel'
import type { Design, ModuleId, State, Theme } from '../types'
import { CharacterPicker, IconsPicker, LookPicker } from './Looks'
import { Playground } from './Feel'
import { CLASSIC, ThemeStrip } from './Collection'

const setDesign = (patch: Partial<Design>) => update((st) => { st.design = { ...st.design, ...patch } })
const setPrefs = (patch: Partial<State['prefs']>) => update((st) => { st.prefs = { ...st.prefs, ...patch } })

/** What the answer in use does, right under its own question. */
const Note = ({ children }: { children: string }) => <div className="pk-note" role="status" key={children}>{children}</div>

/** One question of the look, every answer drawn: you see what you get before touching it, and read below what it changes. */
function Picks<T extends string>({ label, note, value, options, onChange }: {
  label: string; note: string; value: T; options: { value: T; label: string; pic: ReactNode }[]; onChange: (v: T) => void
}) {
  return (
    <div className="pk-box">
      <div className="pk-h">{label}</div>
      <div className="pk" role="radiogroup" aria-label={label} style={{ '--n': options.length } as CSSProperties}>
        {options.map((o) => (
          <button key={o.value} role="radio" aria-checked={o.value === value} className={'pk-b' + (o.value === value ? ' on' : '')}
            onClick={() => { if (o.value === value) return; onChange(o.value); haptic('select') }}>
            <span className="pk-pic" aria-hidden>{o.pic}</span><strong>{o.label}</strong>
          </button>
        ))}
      </div>
      <Note>{note}</Note>
    </div>
  )
}

/** Which way this very device vibrates, so the words under the question are true for it. */
function buzzNote() {
  const way = wayToFeel(), device = detectDevice()
  if (way === 'telegram' || way === 'finger') return way
  if (way === 'clicks') return 'ios'
  return device === 'android' ? 'android' : device === 'ios' ? 'old' : 'none'
}

/* ---------- the pictures ---------- */
/** A small phone in the colours of the theme that is on. */
function Phone({ dark, half }: { dark: boolean; half?: boolean }) {
  const look = lookOf(activeLook())
  const pal = (dark ? look.dark : look.light)[0] ? (dark ? look.dark : look.light) : CLASSIC[dark ? 'dark' : 'light']
  return <span className={'px-phone' + (half ? ' half' : '')} style={{ '--b': pal[0], '--c': pal[1], '--t': pal[3], '--i': dark ? '#fff' : '#14141c' } as CSSProperties}><i className="t" /><i /><i /><i className="d" /></span>
}
const Bar = ({ tint, labels }: { tint: string; labels: boolean }) => (
  <span className="px-bar" style={{ '--t': tint } as CSSProperties}>{(['cart', 'wallet', 'gift'] as const).map((n) => <span key={n}><Icon name={n} />{labels && <i />}</span>)}</span>
)

type Part = 'look' | 'theme' | 'mood' | 'text' | 'icons' | 'screen' | 'colors'
const PARTS: Part[] = ['look', 'theme', 'mood', 'text', 'screen', 'icons', 'colors']

export default function DesignPage() {
  const s = useApp()
  const t = useT()
  const d = s.design
  const glass = (d.skin ?? 'glass') === 'glass'
  const [colorFor, setColorFor] = useState<Accent | null>(null)
  const parts = useRef<Partial<Record<Part, HTMLElement | null>>>({})
  const accents = ([...ALL_MODULES, 'more', 'settings'] as Accent[]).filter((a) => a !== 'cycle' || s.me === 'j')
  const name = (a: Accent) => (a === 'more' ? t('more') : a === 'settings' ? t('settings') : moduleLabel(s, a as ModuleId).title)
  const go = (p: Part) => {
    const el = parts.current[p], page = el?.closest('.screen')
    if (!el || !page) return
    haptic('tap')
    const bar = page.querySelector('.navbar')?.getBoundingClientRect().height ?? 0
    page.scrollTo({ top: page.scrollTop + el.getBoundingClientRect().top - page.getBoundingClientRect().top - bar - 6, behavior: d.reduceMotion ? 'auto' : 'smooth' })
  }
  const part = (id: Part, wide: boolean, children: ReactNode) => (
    <div className={'dz-g' + (wide ? ' wide' : '')} ref={(el) => { parts.current[id] = el }}>
      <div className="set-sub">{lead(t(`dz.${id}`))}</div>
      {children}
    </div>
  )
  const [g1, g2] = accentColors('groceries', s)
  const reset = async () => { if (await ask(t('dz.resetAsk'), { ok: t('reset2'), danger: true })) update((st) => { st.design = defaultDesign() }) }

  return (
    <Screen title={t('design')} back accent="settings" subtitle={t('designHint')}
      head={<div className="chips">{PARTS.map((p) => <button key={p} className="chip" onClick={() => go(p)}>{t(`dz.${p}`).replace(/^\S+ /, '')}</button>)}</div>}>
      {part('look', true, <LookPicker />)}
      {part('theme', true, <>
        <ThemeStrip />
        <Picks label={t('theme')} note={t(d.skin === 'midnight' ? 'lk.alwaysDark' : `dz.n.theme.${s.theme}`)} value={s.theme} onChange={(theme: Theme) => update((st) => { st.theme = theme })} options={[
          { value: 'auto', label: t('theme.auto'), pic: <><Phone dark={false} /><Phone dark half /></> },
          { value: 'light', label: t('theme.light'), pic: <Phone dark={false} /> },
          { value: 'dark', label: t('theme.dark'), pic: <Phone dark /> },
        ]} />
      </>)}
      {part('mood', true, <>
        <CharacterPicker />
        <div className="dz-note"><Note>{t(`pg.${d.mood ?? 'now'}`)}</Note></div>
        <Playground key={d.mood ?? 'now'} />
        <div className="dz-pair">
        <Picks label={t('dz.motion')} note={t(d.reduceMotion ? 'dz.n.motion.less' : 'dz.n.motion.full')} value={d.reduceMotion ? 'less' : 'full'} onChange={(v) => setDesign({ reduceMotion: v === 'less' })} options={[
          { value: 'full', label: t('dz.motionFull'), pic: <span className="px-move"><i /></span> },
          { value: 'less', label: t('dz.motionLess'), pic: <span className="px-move still"><i /></span> },
        ]} />
        <Picks label={t('haptics')} note={t(`dz.n.buzz.${d.haptics ? buzzNote() : 'off'}`)} value={d.haptics ? 'on' : 'off'} onChange={(v) => setDesign({ haptics: v === 'on' })} options={[
          { value: 'on', label: t('dz.on'), pic: <span className="px-buzz"><i /></span> },
          { value: 'off', label: t('dz.off'), pic: <span className="px-buzz off"><i /></span> },
        ]} />
        </div>
      </>)}
      {part('text', false, <>
        <Picks label={t('textSize')} note={t(`dz.n.text.${d.textSize}`)} value={d.textSize} onChange={(textSize) => setDesign({ textSize })}
          options={(['s', 'm', 'l'] as const).map((x) => ({ value: x, label: t(`text.${x}`), pic: <span className={`px-text ${x}`}><b>Аа</b><i /><i /></span> }))} />
        <Picks label={t('tabTint')} note={t(`dz.n.tint.${d.tabTint}`)} value={d.tabTint} onChange={(tabTint) => setDesign({ tabTint })} options={[
          { value: 'blue', label: t('tint.blue'), pic: <Bar tint="var(--blue)" labels={d.tabLabels} /> },
          { value: 'accent', label: t('tint.accent'), pic: <Bar tint={`color-mix(in srgb, color-mix(in srgb, ${g1} 60%, ${g2}) 60%, var(--label))`} labels={d.tabLabels} /> },
          { value: 'mono', label: t('tint.mono'), pic: <Bar tint="var(--label)" labels={d.tabLabels} /> },
        ]} />
        <Picks label={t('tabLabels')} note={t(d.tabLabels ? 'dz.n.labels.on' : 'dz.n.labels.off')} value={d.tabLabels ? 'on' : 'off'} onChange={(v) => setDesign({ tabLabels: v === 'on' })} options={[
          { value: 'on', label: t('dz.labelsOn'), pic: <Bar tint="var(--blue)" labels /> },
          { value: 'off', label: t('dz.labelsOff'), pic: <Bar tint="var(--blue)" labels={false} /> },
        ]} />
      </>)}
      {part('screen', false, <>
        <Picks label={t('layout')} note={t(`dz.n.layout.${s.prefs.layout}`)} value={s.prefs.layout} onChange={(layout) => setPrefs({ layout })} options={[
          { value: 'auto', label: t('layout.auto'), pic: <><span className="px-lay wide"><i /></span><span className="px-lay over"><i /></span></> },
          { value: 'phone', label: t('layout.phone'), pic: <span className="px-lay"><i /></span> },
          { value: 'wide', label: t('layout.wide'), pic: <span className="px-lay wide"><i /></span> },
        ]} />
        {glass && <>
          <Picks label={t('glass')} note={t(`dz.n.glass.${d.glass}`)} value={d.glass} onChange={(v) => setDesign({ glass: v })}
            options={(['strong', 'normal', 'off'] as const).map((x) => ({ value: x, label: t(`glass.${x}`), pic: <span className={`px-glass ${x}`}><i /></span> }))} />
          <Picks label={t('headerStyle')} note={t(`dz.n.header.${d.header}`)} value={d.header} onChange={(header) => setDesign({ header })}
            options={(['soft', 'gradient', 'mesh', 'solid'] as const).map((x) => ({ value: x, label: t(`header.${x}`), pic: <span className={`px-head ${x}`}><i /></span> }))} />
          <Picks label={t('cardsStyle')} note={t(`dz.n.cards.${d.cards}`)} value={d.cards} onChange={(cards) => setDesign({ cards })}
            options={(['shadow', 'flat'] as const).map((x) => ({ value: x, label: t(`cards.${x}`), pic: <span className={`px-cards ${x}`}><i /><i /></span> }))} />
          <Picks label={t('radius')} note={t(`dz.n.radius.${d.radius}`)} value={d.radius} onChange={(radius) => setDesign({ radius })}
            options={(['compact', 'normal', 'round'] as const).map((x) => ({ value: x, label: t(`radius.${x}`), pic: <span className={`px-round ${x}`} /> }))} />
        </>}
      </>)}
      {part('icons', true, <><IconsPicker /><div className="dz-note"><Note>{t(`dz.n.icons.${d.icons ?? 'line'}`)}</Note></div></>)}
      {part('colors', true, <><div className="dz-colors">
        {accents.map((a) => {
          const [c1, c2] = accentColors(a, s)
          return (
            <button key={a} onClick={() => { haptic('tap'); setColorFor(a) }}>
              <span style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}>{a === 'more' ? <Icon name="grid" /> : a === 'settings' ? <Icon name="gear" /> : <ModIcon id={a as ModuleId} />}</span>
              <small>{name(a)}</small>
            </button>
          )
        })}
      </div><div className="dz-note"><Note>{t('dz.n.colors')}</Note></div></>)}
      <div className="dz-g wide"><Section><button className="row tap destructive" onClick={reset}><G e="↩️" /> {t('reset2')}</button></Section></div>
      {colorFor && <ColorSheet accent={colorFor} name={name(colorFor)} onClose={() => setColorFor(null)} />}
    </Screen>
  )
}

function ColorSheet({ accent, name, onClose }: { accent: Accent; name: string; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const own = s.design.accents[accent]
  // Without a colour of its own a section wears the theme's.
  const [c1, c2] = accentColors(accent, s)
  const pick = (id?: string) => { haptic('select'); update((st) => { st.design = { ...st.design, accents: { ...st.design.accents, [accent]: id } } }) }
  const themed = lookOf(activeLook(s)).family ?? lookOf(activeLook(s)).headers
  return (
    <Sheet title={t('color')} onClose={onClose}>
      <div style={{ margin: '0 14px 16px', height: 110, borderRadius: 'var(--radius)', background: `radial-gradient(80% 60% at 90% -5%, rgba(255,255,255,.32), transparent 60%), linear-gradient(160deg, ${c1}, ${c2})`, color: '#fff', display: 'flex', alignItems: 'flex-end', padding: 16, fontSize: 26, fontWeight: 800 }}>{name}</div>
      <div className="list" style={{ margin: '0 14px' }}>
        <div className="preset-grid">
          {Object.entries(PRESETS).map(([id, [a, b]]) => (
            <button key={id} className={'preset' + ((own ?? (themed ? '' : DEFAULT_ACCENT[accent])) === id ? ' on' : '')} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} onClick={() => pick(!themed && id === DEFAULT_ACCENT[accent] ? undefined : id)} aria-label={id} />
          ))}
        </div>
      </div>
      {own && <Section><button className="row tap accent" onClick={() => pick(undefined)}><G e="🎨" /> {t('dz.asTheme')}</button></Section>}
    </Sheet>
  )
}
