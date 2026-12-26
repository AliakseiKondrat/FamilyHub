import { SUPABASE_URL } from '../config'
import { compose, gather, type WidgetCfg, type WidgetSize } from '../../supabase/functions/api/widget'
import { thoughtFor } from './thoughts'
import { today } from './date'
import { visible } from '../store'
import type { Base, State } from '../types'

export const API_BASE = `${SUPABASE_URL}/functions/v1/api`

/** The widget as the server will lay it out, from what is on this device: the preview in Settings. */
export function previewWidget(s: State, cfg: WidgetCfg, size: WidgetSize) {
  const day = today()
  const rows = (['groceries', 'tasks', 'events', 'loveNotes', 'trips', 'goals', 'statuses'] as const)
    .flatMap((collection) => visible((s[collection] ?? []) as Base[], s.me).map((data) => ({ collection, data })))
  const data = gather(rows, { me: s.me, today: day, now: Date.now(), users: s.users, currency: s.country === 'ES' ? 'EUR' : 'PLN', statusHours: s.prefs.statusHours, phrase: thoughtFor(day, s.lang) })
  return compose(cfg, data, size, s.lang)
}

/**
 * The Scriptable script: it only draws. What to show, in which order and colours comes from the server (my widgets in
 * Settings), so it is pasted once. The widget's Parameter = the widget's name; empty = the first one.
 */
export function widgetScript(key: string, words: { offline: string; badKey: string }) {
  return `// Family Hub: widgets for the Home and Lock Screen. What they show is set up in the app: Settings, Widgets.
const KEY = ${JSON.stringify(key)}
const API = ${JSON.stringify(API_BASE + '/widget')}
const APP = "https://aliakseikondrat.github.io/FamilyHub/"
const SIZES = { small: "small", medium: "medium", large: "large", extraLarge: "large", accessoryRectangular: "lock", accessoryInline: "inline", accessoryCircular: "circle" }
const size = SIZES[config.widgetFamily] || "medium"
const name = String(args.widgetParameter || "").trim()
const lock = size === "lock" || size === "inline" || size === "circle"

// The last answer is kept, so without a connection the widget shows it instead of an error.
const fm = FileManager.local()
const file = fm.joinPath(fm.cacheDirectory(), "familyhub-" + encodeURIComponent(name).replace(/%/g, "_").slice(0, 120) + "-" + size + ".json")
const say = (text) => ({ bg: null, open: "today", items: [{ k: "gap" }, { k: "text", text, size: 13, lines: 5 }, { k: "gap" }] })
async function load() {
  try {
    const r = new Request(API)
    r.method = "POST"
    r.timeoutInterval = 15
    r.headers = { "Content-Type": "application/json" }
    r.body = JSON.stringify({ key: KEY, name, size })
    const body = await r.loadString()
    if (r.response.statusCode === 401) return say(${JSON.stringify(words.badKey)})
    const m = JSON.parse(body)
    if (!Array.isArray(m.items)) throw new Error("no items")
    fm.writeString(file, body)
    return m
  } catch (e) {
    try { return JSON.parse(fm.readString(file)) } catch (e2) { return say(${JSON.stringify(words.offline)}) }
  }
}

const m = await load()
const w = new ListWidget()
const link = (to) => APP + "?open=" + to
const ink = (a) => lock ? new Color("#ffffff", a) : m.bg ? new Color("#ffffff", a) : Color.dynamic(new Color("#000000", a), new Color("#ffffff", a))
if (lock) w.setPadding(0, 0, 0, 0)
else {
  w.setPadding(14, 14, 14, 14)
  if (m.bg) {
    const g = new LinearGradient()
    g.colors = m.bg.map((c) => new Color(c))
    g.locations = [0, 1]
    g.startPoint = new Point(0, 0)
    g.endPoint = new Point(1, 1)
    w.backgroundGradient = g
  } else w.backgroundColor = Color.dynamic(new Color("#ffffff"), new Color("#1c1c1e"))
}
w.url = link(m.open)
const style = (t, font, a, lines) => { t.font = font; t.textColor = ink(a); t.lineLimit = lines; return t }
const width = size === "small" ? 120 : 290
for (const x of m.items) {
  if (x.k === "gap") w.addSpacer()
  else if (x.k === "title") { style(w.addText(x.text), Font.semiboldSystemFont(13), 0.8, 1); w.addSpacer(6) }
  else if (x.k === "big") style(w.addText(x.text), Font.boldRoundedSystemFont(38), 1, 1).minimumScaleFactor = 0.5
  else if (x.k === "text") {
    const t = style(w.addText(x.text), x.bold ? Font.semiboldSystemFont(x.size) : Font.systemFont(x.size), x.bold ? 1 : 0.85, x.lines)
    t.minimumScaleFactor = 0.7
    if (size === "circle") t.centerAlignText()
  } else if (x.k === "bar") {
    w.addSpacer(6)
    const bar = w.addStack(); bar.size = new Size(width, 6); bar.cornerRadius = 3; bar.backgroundColor = ink(0.22)
    const fill = bar.addStack(); fill.size = new Size(Math.max(6, x.value * width), 6); fill.cornerRadius = 3; fill.backgroundColor = ink(1)
    bar.addSpacer()
  } else if (x.k === "line") {
    const row = w.addStack()
    row.topAlignContent()
    if (x.lines === 1) row.size = new Size(0, 19)
    if (x.open && size !== "small" && !lock) row.url = link(x.open)
    const sign = row.addStack(); sign.size = new Size(lock ? 18 : 22, 17)
    style(sign.addText(x.icon || " "), Font.systemFont(12), 1, 1)
    sign.addSpacer()
    style(row.addText(x.text), Font.systemFont(13), 1, x.lines)
    if (x.detail) { row.addSpacer(6); row.addSpacer(); style(row.addText(x.detail), Font.mediumSystemFont(12), 0.75, 1) }
    else row.addSpacer()
    if (x.lines > 1) w.addSpacer(3)
  }
}
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000)
if (config.runsInWidget) Script.setWidget(w)
else await w.presentMedium()
Script.complete()
`
}
