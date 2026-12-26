import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getState, update } from '../src/store'
import { haptic, iosBeat, PATTERNS, pressed, wayToFeel, type Feel } from '../src/lib/feel'
import { claimTick, scriptedClickCounts, startFingerTicks } from '../src/lib/fingertick'
import { defaultDesign } from '../src/defaults'

const vibrate = vi.fn()
const ua = (s: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(s)
const ANDROID = 'Mozilla/5.0 (Linux; Android 15) Chrome/159', IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) Version/26.6 Safari'
let clock = Date.now()
beforeEach(() => {
  // Each test starts long after the previous vibration has ended.
  vi.useFakeTimers({ now: (clock += 60_000) })
  vibrate.mockClear()
  ua(ANDROID)
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
  update((s) => { s.design = defaultDesign() })
})
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ''; delete (window as { Telegram?: unknown }).Telegram })
const noVibrate = () => { delete (navigator as { vibrate?: unknown }).vibrate }

describe('vibration', () => {
  it('every character has every word, and none buzzes for longer than half a second', () => {
    for (const [mood, words] of Object.entries(PATTERNS)) for (const [k, p] of Object.entries(words)) {
      const buzz = p.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0)
      expect(buzz, `${mood}.${k}`).toBeLessThan(500)
      if (p.length) expect(p.length % 2, `${mood}.${k} ends with a vibration`).toBe(1)
    }
  })
  it('finishing feels different from deleting and from a mistake', () => {
    for (const words of Object.values(PATTERNS)) expect(new Set([words.done, words.error, words.reward].map(String)).size).toBe(3)
  })
  it('stays silent when vibration is off', () => {
    update((s) => { s.design = { ...s.design, haptics: false } })
    for (const k of Object.keys(PATTERNS.now) as Feel[]) haptic(k)
    expect(vibrate).not.toHaveBeenCalled()
  })
  it('the calm character is silent on plain touches but still answers when something is done', () => {
    update((s) => { s.design = { ...s.design, mood: 'calm' } })
    haptic('tap'); haptic('select')
    expect(vibrate).not.toHaveBeenCalled()
    haptic('done')
    expect(vibrate).toHaveBeenCalledWith(PATTERNS.calm.done)
  })
  it('can be felt by a plain motor: nothing is shorter than 30 ms, and what matters is longer than a touch', () => {
    for (const [mood, w] of Object.entries(PATTERNS)) {
      for (const [k, p] of Object.entries(w)) p.forEach((x, i) => { if (i % 2 === 0) expect(x, `${mood}.${k}`).toBeGreaterThanOrEqual(30) })
      expect(Math.max(...w.done), mood).toBeGreaterThan(Math.max(0, ...w.tap))
    }
  })
  it('on an older iPhone important things are a burst of clicks, never more than nine', () => {
    expect(iosBeat(PATTERNS.now.select)).toHaveLength(1)
    expect(iosBeat(PATTERNS.now.tap)).toEqual([0, 28])
    for (const w of Object.values(PATTERNS)) for (const p of Object.values(w)) {
      const b = iosBeat(p)
      expect(b.length).toBeLessThanOrEqual(9)
      for (let i = 1; i < b.length; i++) expect(b[i] - b[i - 1]).toBeGreaterThanOrEqual(28)
    }
    for (const w of Object.values(PATTERNS)) expect(iosBeat(w.done).length).toBeGreaterThan(iosBeat(w.tap).length)
  })
  it('settings saved before looks existed keep the usual character', () => {
    expect(getState().design.skin).toBeUndefined()
    haptic('tap')
    expect(vibrate).toHaveBeenCalledWith(PATTERNS.now.tap)
  })
  it('a touch does not cut off a reward that is still playing, a reward cuts off a touch', () => {
    haptic('tap'); haptic('reward'); haptic('select'); haptic('tap')
    expect(vibrate.mock.calls.map((c) => c[0])).toEqual([PATTERNS.now.tap, PATTERNS.now.reward])
    vi.advanceTimersByTime(2000)
    haptic('tap')
    expect(vibrate).toHaveBeenCalledTimes(3)
  })
})

describe('every press answers', () => {
  const press = (html: string, onclick?: (e: Event) => void) => {
    document.body.innerHTML = html
    const el = document.querySelector<HTMLElement>('#x')!
    if (onclick) el.closest('button, .tap, a')!.addEventListener('click', onclick)
    window.addEventListener('click', pressed, true)
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    window.removeEventListener('click', pressed, true)
    vi.runAllTimers()
    return vibrate.mock.calls.map((c) => c[0])
  }
  it('a row that only opens something gives a plain tap', () => expect(press('<div class="row tap"><b id="x">a</b></div>')).toEqual([PATTERNS.now.tap]))
  it('a button that spoke for itself is not answered twice', () => expect(press('<button><b id="x">a</b></button>', () => haptic('done'))).toEqual([PATTERNS.now.done]))
  it('plain text, a disabled button and a press that was held back stay silent', () => {
    expect(press('<p id="x">a</p>')).toEqual([])
    expect(press('<button disabled><b id="x">a</b></button>')).toEqual([])
    expect(press('<button id="x">a</button>', (e) => e.preventDefault())).toEqual([])
  })
})

describe('which way this device vibrates', () => {
  const telegram = (platform: string, ok = true) => {
    const h = { impactOccurred: vi.fn(), notificationOccurred: vi.fn() }
    Object.assign(window, { Telegram: { WebApp: { initData: 'x', platform, isVersionAtLeast: () => ok, HapticFeedback: h } } })
    return h
  }
  it('Android vibrates by itself, also inside Telegram', () => {
    expect(wayToFeel()).toBe('vibrate')
    const h = telegram('android')
    haptic('done')
    expect(h.notificationOccurred).not.toHaveBeenCalled()
    expect(vibrate).toHaveBeenCalledWith(PATTERNS.now.done)
  })
  it('an iPhone in Telegram uses Telegram', () => {
    ua(IPHONE); noVibrate()
    const h = telegram('ios')
    expect(wayToFeel()).toBe('telegram')
    haptic('tap'); haptic('done')
    expect(h.impactOccurred).toHaveBeenCalledWith('heavy')
    expect(h.notificationOccurred).toHaveBeenCalledWith('success')
  })
  it('a Telegram that cannot vibrate is not taken at its word', () => {
    ua(IPHONE); noVibrate()
    telegram('ios', false); expect(wayToFeel()).not.toBe('telegram')
    telegram('tdesktop'); expect(wayToFeel()).not.toBe('telegram')
  })
  it('an iPad and a computer have nothing to vibrate with', () => {
    noVibrate()
    ua('Mozilla/5.0 (iPad; CPU OS 26_6 like Mac OS X)')
    expect(wayToFeel()).toBe('none')
  })
  it('an iPhone that still counts a press made by code gets clicks, one without the switch gets nothing', () => {
    ua(IPHONE); noVibrate()
    expect(wayToFeel()).toBe('none')
    Object.defineProperty(HTMLInputElement.prototype, 'switch', { value: true, configurable: true })
    // jsdom passes such a press on as a real one, like iOS up to 26.4 did. The newer answer was checked in WebKit itself.
    expect(scriptedClickCounts()).toBe(true)
    expect(wayToFeel()).toBe('clicks')
    delete (HTMLInputElement.prototype as unknown as { switch?: unknown }).switch
  })
})

describe('the finger on an iPhone', () => {
  let stop = () => {}
  let every = true
  const start = (html: string) => { document.body.innerHTML = html; stop = startFingerTicks(() => every); return document.getElementById('fh-tick') as HTMLInputElement }
  const settle = async () => { await Promise.resolve(); await Promise.resolve() }
  beforeEach(() => { every = true })
  afterEach(() => stop())
  const label = (sel: string) => document.querySelector<HTMLLabelElement>(`${sel} > .fh-tick`)

  it('a press goes to the button once and on to the switch once', () => {
    const sw = start('<div id="out"><button id="a">a</button></div>'), a = document.getElementById('a')!, out = vi.fn(), on = vi.fn()
    a.onclick = on; document.getElementById('out')!.onclick = out
    label('#a')!.click()
    expect(on).toHaveBeenCalledTimes(1); expect(out).toHaveBeenCalledTimes(1)
    expect(sw.checked).toBe(true)
  })
  it('a button that leaves the page within its own press still clicks', () => {
    const sw = start('<button id="a">a</button>'), a = document.getElementById('a')!
    a.onclick = () => a.remove()
    label('#a')!.click(); vi.runAllTimers()
    expect(sw.checked).toBe(true)
    expect(sw.parentElement).toBe(document.body)
  })
  it('the switch visiting a label is not taken for a button inside a button', async () => {
    const sw = start('<button id="a">a</button>'), was = label('#a')!
    was.click()
    expect(sw.parentElement).toBe(was)
    await settle()
    expect(label('#a')).toBe(was)
  })
  it('in the calm character only what asks for it clicks', () => {
    every = false
    const sw = start('<button id="a">a</button><button id="b">b</button>')
    document.getElementById('b')!.onclick = () => { expect(claimTick()).toBe(true) }
    label('#a')!.click(); vi.runAllTimers()
    expect(sw.checked).toBe(false)
    label('#b')!.click(); vi.runAllTimers()
    expect(sw.checked).toBe(true)
    expect(claimTick()).toBe(false)
  })
  it('buttons that come later and buttons that lost their label get one', async () => {
    start('<button id="a">a</button>')
    document.body.insertAdjacentHTML('beforeend', '<div><button id="b">b</button></div>')
    document.getElementById('a')!.textContent = 'again'
    await settle()
    expect(label('#a')).toBeTruthy(); expect(label('#b')).toBeTruthy()
    expect(document.querySelectorAll('.fh-tick')).toHaveLength(2)
  })
  it('never covers a button inside a row, and leaves links alone', async () => {
    start('<div id="r" class="row" role="button"><div class="row-main">x</div><button id="in">y</button></div><div id="c" role="button"><button>z</button></div><a id="l" href="#">l</a>')
    expect(label('#r')).toBeNull(); expect(label('#r .row-main')).toBeTruthy(); expect(label('#in')).toBeTruthy()
    expect(label('#c')).toBeNull(); expect(label('#l')).toBeNull()
    document.getElementById('in')!.remove()
    await settle()
    expect(label('#r')).toBeTruthy(); expect(label('#r .row-main')).toBeNull()
  })
})
