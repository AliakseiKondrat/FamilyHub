import { useState } from 'react'
import { base, uid, update, useApp, visible } from '../store'
import { useT } from '../i18n'
import { DateRow, Empty, GlassButton, Row, Screen, Section, Segmented, SelectRow, Sheet, Swipe, TextRow, haptic, toast } from '../ui'
import { useAdd } from '../nav'
import { useView } from '../lib/views'
import { addDays, diffDays, fmtDate, today } from '../lib/date'
import { PET_EMOJI, PET_INTERVAL } from '../lib/categories'
import type { PetKind, PetRecord, State, Weight } from '../types'

/** «3 years 2 months» from the birthday. */
function ageOf(s: State, t: ReturnType<typeof useT>) {
  if (!s.pet.birthday) return ''
  const months = Math.max(0, Math.floor(diffDays(today(), s.pet.birthday) / 30.44))
  return (months >= 12 ? `${Math.floor(months / 12)} ${t('years')} ${months % 12 ? `${months % 12} ${t('months')}` : ''}` : `${months} ${t('months')}`).trim()
}

const KINDS: PetKind[] = ['vaccine', 'parasite', 'vet', 'groom', 'other']

export default function Pet({ back }: { back?: boolean }) {
  const s = useApp()
  const t = useT()
  const [edit, setEdit] = useState<PetRecord | null>(null)
  const [weight, setWeight] = useState<Weight | null>(null)
  const [profile, setProfile] = useState(false)
  const d = today()
  const recs = visible(s.petRecords, s.me)
  const upcoming = recs.filter((r) => r.nextDue).sort((a, b) => a.nextDue!.localeCompare(b.nextDue!))
  const history = [...recs].sort((a, b) => b.date.localeCompare(a.date))
  const weights = [...s.weights].sort((a, b) => a.date.localeCompare(b.date))
  const lastW = weights[weights.length - 1]

  const age = ageOf(s, t)
  const [view, setView] = useView('pet', ['log', 'card'])
  const blank = (): PetRecord => ({ ...base(s.me), kind: 'vaccine', title: '', date: d, nextDue: addDays(d, 365) })
  useAdd('pet', () => setEdit(blank()))

  // "Done": log today's record and roll the reminder forward.
  const markDone = (r: PetRecord) => update((st) => {
    const old = st.petRecords.find((x) => x.id === r.id)!
    const interval = PET_INTERVAL[r.kind] ?? (r.nextDue && r.date ? diffDays(r.nextDue, r.date) : undefined)
    old.nextDue = undefined
    st.petRecords.push({ ...base(st.me), kind: r.kind, title: r.title, date: today(), nextDue: interval ? addDays(today(), interval) : undefined })
  })

  return (
    <Screen title={s.pet.name || t('pet')} back={back} accent="pet"
      right={<GlassButton icon="plus" label={t('add')} onClick={() => setEdit(blank())} />}
      hero={<div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <span className="circle lg" style={{ width: 76, height: 76, fontSize: 42 }}>{s.pet.emoji}</span>
        <div>
          <div className="hero-num">{lastW ? `${lastW.kg} ${t('kg')}` : '—'}</div>
          <div className="hero-sub" style={{ marginTop: 2 }}>{[s.pet.breed, age].filter(Boolean).join(' · ')}</div>
        </div>
      </div>}
      actions={[
        { icon: '💉', label: t('add'), onClick: () => setEdit(blank()) },
        { icon: '⚖️', label: t('weight'), onClick: () => setWeight({ id: uid(), date: d, kg: 0 }) },
        { icon: '✏️', label: t('edit'), onClick: () => setProfile(true) },
      ]}
      head={<Segmented value={view} onChange={setView} options={[{ value: 'log', label: `📋 ${t('pet.log')}` }, { value: 'card', label: `🩺 ${t('pet.card')}` }]} />}>
      {view === 'card' && <HealthCard onWeight={() => setWeight({ id: uid(), date: d, kg: 0 })} onRecord={setEdit} onAdd={(kind) => setEdit({ ...blank(), kind, title: t(`pk.${kind}`), nextDue: PET_INTERVAL[kind] ? addDays(d, PET_INTERVAL[kind]!) : undefined })} onProfile={() => setProfile(true)} />}
      {view === 'log' && <>

      {upcoming.length > 0 && (
        <Section big header={t('upcoming')}>
          {upcoming.map((r) => {
            const n = diffDays(r.nextDue!, d)
            return (
              <Row key={r.id} icon={PET_EMOJI[r.kind]} title={r.title} onClick={() => setEdit(r)}
                sub={<span className={n < 0 ? 'red' : ''}>{fmtDate(r.nextDue!, s.lang, { day: 'numeric', month: 'long' })} · {n === 0 ? t('today') : n < 0 ? t('daysAgo', { n: -n }) : t('inDays', { n })}</span>}
                right={<button className="chip" style={{ background: 'var(--fill)' }} onClick={(e) => { e.stopPropagation(); markDone(r) }}>✓</button>} />
            )
          })}
        </Section>
      )}

      <Section big header={t('weight')} action={<button onClick={() => setWeight({ id: uid(), date: d, kg: 0 })}>{t('addWeight')}</button>}>
        <div style={{ padding: '12px 16px' }}><Sparkline points={weights.map((w) => w.kg)} /></div>
        {[...weights].reverse().slice(0, 3).map((w) => (
          <Swipe key={w.id} onDelete={() => update((st) => { st.weights = st.weights.filter((x) => x.id !== w.id) })}>
            <Row title={`${w.kg} ${t('kg')}`} detail={fmtDate(w.date, s.lang)} onClick={() => setWeight(w)} />
          </Swipe>
        ))}
      </Section>

      <Section big header={t('history')}>
        {history.map((r) => (
          <Swipe key={r.id} onDelete={() => update((st) => { st.petRecords = st.petRecords.filter((x) => x.id !== r.id) })}>
            <Row icon={PET_EMOJI[r.kind]} title={r.title} sub={r.notes} detail={fmtDate(r.date, s.lang, { day: 'numeric', month: 'short', year: '2-digit' })} onClick={() => setEdit(r)} />
          </Swipe>
        ))}
        {!history.length && <Row title={<span style={{ color: 'var(--label2)' }}>{t('empty')}</span>} />}
      </Section>
      </>}

      {edit && <RecordEditor rec={edit} onClose={() => setEdit(null)} />}
      {weight && <WeightSheet weight={weight} onClose={() => setWeight(null)} />}
      {profile && <ProfileSheet onClose={() => setProfile(false)} />}
    </Screen>
  )
}

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null
  const min = Math.min(...points) - 0.2, max = Math.max(...points) + 0.2
  const xy = points.map((p, i) => [(i / (points.length - 1)) * 300, 60 - ((p - min) / (max - min)) * 52 - 4])
  const path = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  return (
    <svg className="sparkline" viewBox="0 0 300 64" preserveAspectRatio="none">
      <path d={`${path} L300,64 L0,64 Z`} fill="color-mix(in srgb, var(--brown) 18%, transparent)" />
      <path d={path} fill="none" stroke="var(--brown)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}

function RecordEditor({ rec, onClose }: { rec: PetRecord; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [v, setV] = useState(rec)
  const isNew = !s.petRecords.some((r) => r.id === rec.id)
  return (
    <Sheet title={isNew ? t('add') : v.title} onClose={onClose} doneDisabled={!v.title.trim()}
      onDone={() => update((st) => { if (isNew) st.petRecords.push(v); else st.petRecords = st.petRecords.map((r) => (r.id === v.id ? v : r)) })}>
      <Section>
        <SelectRow label={t('type')} value={v.kind} options={KINDS.map((k) => ({ value: k, label: `${PET_EMOJI[k]} ${t(`pk.${k}`)}` }))}
          onChange={(kind) => {
            const iv = PET_INTERVAL[kind]
            setV({ ...v, kind, title: v.title || t(`pk.${kind}`), nextDue: iv ? addDays(v.date, iv) : undefined })
          }} />
        <TextRow value={v.title} onChange={(title) => setV({ ...v, title })} placeholder={t('title')} autoFocus={isNew} />
      </Section>
      <Section>
        <DateRow label={t('date')} value={v.date} clearable={false} onChange={(date) => date && setV({ ...v, date })} />
        <DateRow label={`⏰ ${t('nextDue')}`} value={v.nextDue} onChange={(nextDue) => setV({ ...v, nextDue })} />
      </Section>
      <Section><TextRow value={v.notes ?? ''} onChange={(notes) => setV({ ...v, notes })} placeholder={t('notes')} multiline /></Section>
      {!isNew && (
        <Section>
          <button className="row tap destructive" onClick={() => { update((st) => { st.petRecords = st.petRecords.filter((r) => r.id !== v.id) }); onClose() }}>{t('delete')}</button>
        </Section>
      )}
    </Sheet>
  )
}

function WeightSheet({ weight, onClose }: { weight: Weight; onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const isNew = !s.weights.some((w) => w.id === weight.id)
  const [v, setV] = useState(weight.kg ? String(weight.kg) : '')
  const [date, setDate] = useState(weight.date)
  const kg = parseFloat(v.replace(',', '.'))
  return (
    <Sheet title={isNew ? t('addWeight') : t('weight')} onClose={onClose} doneDisabled={!(kg > 0)}
      onDone={() => update((st) => { const w = { id: weight.id, date, kg }; if (isNew) st.weights.push(w); else st.weights = st.weights.map((x) => (x.id === w.id ? w : x)) })}>
      <input className="amount-input" inputMode="decimal" placeholder="0.0" value={v} data-autofocus={isNew || undefined} onChange={(e) => setV(e.target.value.replace(/[^\d.,]/g, ''))} />
      <div style={{ textAlign: 'center', marginTop: -14, marginBottom: 16, color: 'var(--label2)' }}>{t('kg')}</div>
      <Section><DateRow label={`📅 ${t('date')}`} value={date} clearable={false} onChange={(x) => x && setDate(x)} /></Section>
      {!isNew && <Section><button className="row tap destructive" onClick={() => { update((st) => { st.weights = st.weights.filter((x) => x.id !== weight.id) }); onClose() }}>{t('delete')}</button></Section>}
    </Sheet>
  )
}

/** Everything a vet asks about on one page: who, vaccinations, parasites, weight and visits. */
function HealthCard({ onWeight, onRecord, onAdd, onProfile }: { onWeight: () => void; onRecord: (r: PetRecord) => void; onAdd: (k: PetKind) => void; onProfile: () => void }) {
  const s = useApp()
  const t = useT()
  const [vet, setVet] = useState(false)
  const d = today()
  const recs = visible(s.petRecords, s.me)
  const weights = [...s.weights].sort((a, b) => a.date.localeCompare(b.date))
  const lastW = weights[weights.length - 1]
  // Against roughly three months ago, when there is something to compare with.
  const old = [...weights].reverse().find((w) => lastW && diffDays(lastW.date, w.date) >= 60) ?? weights[0]
  const diff = lastW && old && old !== lastW ? Math.round((lastW.kg - old.kg) * 10) / 10 : null
  const rows = (['vaccine', 'parasite', 'vet'] as const).map((k) => {
    const mine = recs.filter((r) => r.kind === k)
    const last = [...mine].sort((a, b) => b.date.localeCompare(a.date))[0]
    const next = mine.filter((r) => r.nextDue).sort((a, b) => a.nextDue!.localeCompare(b.nextDue!))[0]
    const n = next ? diffDays(next.nextDue!, d) : null
    return { k, last, next, n, state: !last ? 'none' : n == null ? 'ok' : n < 0 ? 'late' : n <= 14 ? 'soon' : 'ok' }
  })
  const long = (x: string) => fmtDate(x, s.lang, { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <>
      <Section>
        <Row icon={s.pet.emoji} title={s.pet.name || t('pet')} sub={[s.pet.breed, ageOf(s, t)].filter(Boolean).join(' · ') || t('pet.fill')} chevron onClick={onProfile} />
      </Section>
      <div className="health-grid">
        {rows.map((r) => (
          <button key={r.k} className={'health ' + r.state} onClick={() => (r.next ?? r.last ? onRecord((r.next ?? r.last)!) : onAdd(r.k))}>
            <span className="h-emoji">{PET_EMOJI[r.k]}</span>
            <b>{t(`pk.${r.k}`)}</b>
            <span>{r.last ? r.last.title !== t(`pk.${r.k}`) ? `${r.last.title}, ${fmtDate(r.last.date, s.lang)}` : fmtDate(r.last.date, s.lang) : t('pet.noRecord')}</span>
            <em>{r.state === 'none' ? t('add') : r.n == null ? t('pet.ok') : r.n < 0 ? t('pet.late', { n: -r.n }) : r.n === 0 ? t('today') : t('inDays', { n: r.n })}</em>
          </button>
        ))}
        <button className="health ok" onClick={onWeight}>
          <span className="h-emoji">⚖️</span><b>{t('weight')}</b>
          <span>{lastW ? `${lastW.kg} ${t('kg')}, ${fmtDate(lastW.date, s.lang)}` : t('pet.noRecord')}</span>
          <em>{diff == null ? t('addWeight') : diff === 0 ? t('pet.stable') : `${diff > 0 ? '+' : '−'}${Math.abs(diff)} ${t('kg')}`}</em>
        </button>
      </div>
      {weights.length > 1 && <Section big header={t('pet.chart')}>
        <div style={{ padding: '12px 16px 4px' }}><Sparkline points={weights.map((w) => w.kg)} /></div>
        <div className="chart-ends"><span>{fmtDate(weights[0].date, s.lang)} · {weights[0].kg}</span><span>{fmtDate(lastW.date, s.lang)} · {lastW.kg} {t('kg')}</span></div>
      </Section>}
      <div className="wide-btn"><button onClick={() => { haptic('tap'); setVet(true) }}>🩺 {t('pet.showVet')}</button></div>
      {vet && (
        <Sheet title={t('pet.forVet')} onClose={() => setVet(false)}>
          <div className="vet-page">
            <h2>{s.pet.emoji} {s.pet.name || t('pet')}</h2>
            <p>{[s.pet.breed, ageOf(s, t), s.pet.birthday && long(s.pet.birthday), lastW && `${lastW.kg} ${t('kg')}`].filter(Boolean).join(' · ')}</p>
            {KINDS.map((k) => {
              const l = recs.filter((r) => r.kind === k).sort((a, b) => b.date.localeCompare(a.date))
              return l.length > 0 && <div key={k}><h3>{PET_EMOJI[k]} {t(`pk.${k}`)}</h3><ul>{l.slice(0, 8).map((r) => <li key={r.id}><b>{long(r.date)}</b> {r.title}{r.nextDue ? ` → ${long(r.nextDue)}` : ''}{r.notes ? <small>{r.notes}</small> : null}</li>)}</ul></div>
            })}
            {weights.length > 0 && <div><h3>⚖️ {t('weight')}</h3><ul>{[...weights].reverse().slice(0, 6).map((w) => <li key={w.id}><b>{long(w.date)}</b> {w.kg} {t('kg')}</li>)}</ul></div>}
            {!recs.length && !weights.length && <Empty emoji="🩺" text={t('pet.vetEmpty')} />}
          </div>
          <Section><button className="row tap accent" onClick={async () => {
            const text = document.querySelector<HTMLElement>('.vet-page')?.innerText ?? ''
            try { if (navigator.share) await navigator.share({ title: s.pet.name || t('pet'), text }); else { await navigator.clipboard.writeText(text); toast(t('copied')) } } catch { /* closed without sharing */ }
          }}>📤 {t('pet.share')}</button></Section>
        </Sheet>
      )}
    </>
  )
}

function ProfileSheet({ onClose }: { onClose: () => void }) {
  const s = useApp()
  const t = useT()
  const [v, setV] = useState(s.pet)
  return (
    <Sheet title={s.pet.name} onClose={onClose} onDone={() => update((st) => { st.pet = v })}>
      <Section>
        <TextRow value={v.name} onChange={(name) => setV({ ...v, name })} placeholder={t('name')} />
        <TextRow value={v.emoji} onChange={(emoji) => setV({ ...v, emoji })} placeholder={t('emoji')} />
        <TextRow value={v.breed ?? ''} onChange={(breed) => setV({ ...v, breed })} placeholder="🐕" />
        <DateRow label={`🎂 ${t('age')}`} value={v.birthday} onChange={(birthday) => setV({ ...v, birthday })} />
      </Section>
    </Sheet>
  )
}
