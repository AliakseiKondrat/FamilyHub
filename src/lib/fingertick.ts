/*
 * Vibration on the iPhone. There is no Vibration API; the only thing a website can get is the system's click of a native
 * <input type=checkbox switch>. Up to iOS 26.4 a script could press that switch (label.click()). Since iOS 26.5 the click
 * counts only when a finger really made it (WebKit bug 309082, commit fc1ef83), so a hidden switch pressed by code is silent.
 *
 * What still works, and what this file does: a transparent <label> of one hidden switch lies over every button. The finger
 * presses the label, the press goes up to the button as always, and then the browser passes it on to the switch, which clicks.
 * A label, not the switch itself: a switch under the finger would keep the page from scrolling.
 *
 * So on such an iPhone there is one click per press of a button. Swipes, long presses and anything later than the press stay silent.
 */

const ID = 'fh-tick'
/** What a finger presses. Links are left alone: a label over a link would swallow the opening. */
const HOST = 'button, [role="button"]:not(a)'
/** Things inside a host with a press of their own: they must not end up under its label. */
const INSIDE = 'button, a, input:not(#fh-tick), select, textarea, label:not(.fh-tick), [role="button"]'

/** Does the system still believe a press made by code? Needs no finger, so the phone can be asked at the start. */
export function scriptedClickCounts(): boolean {
  const label = document.createElement('label'), input = document.createElement('input')
  input.type = 'checkbox'
  input.setAttribute('switch', '')
  label.appendChild(input)
  let trusted = false
  input.addEventListener('click', (e) => { trusted = e.isTrusted })
  label.click()
  return trusted
}

/** Where the label of this host goes: over all of it, or only over the words of a row that has buttons of its own. */
function spotOf(host: Element): Element | null {
  if (!host.querySelector(INSIDE)) return host
  const main = host.matches('.row') ? host.querySelector(':scope > .row-main') : null
  return main && !main.querySelector(INSIDE) ? main : null
}

function tend(host: Element) {
  const spot = spotOf(host)
  const had = host.querySelector(':scope > .fh-tick, :scope > .row-main > .fh-tick')
  if (had && had.parentElement === spot) return
  had?.remove()
  if (!spot) return
  const label = document.createElement('label')
  label.className = 'fh-tick'
  label.htmlFor = ID
  label.setAttribute('aria-hidden', 'true')
  spot.setAttribute('data-tick', '')
  // First, not last: the styles say «the last word of a button» in several places.
  spot.prepend(label)
}

function scan(root: Element) {
  if (root.matches(HOST)) tend(root)
  root.querySelectorAll(HOST).forEach(tend)
}

let sw: HTMLInputElement | null = null
let press: { label: HTMLLabelElement } | null = null

/*
 * For the length of a press the switch moves into the pressed label. Tied by its id alone it would be lost whenever the button
 * leaves the page within the press, and that is what the most important one does: a task just ticked off goes away.
 */
/** Something in this press asked for vibration: let it through to the switch. False when no finger is on a button now. */
export function claimTick(): boolean {
  if (!press || !sw) return false
  press.label.appendChild(sw)
  return true
}

/** `every`: should a press click even when nobody asks for it (not in the calm character, not when vibration is off). */
export function startFingerTicks(every: () => boolean) {
  const input = (sw = document.createElement('input'))
  input.type = 'checkbox'
  input.id = ID
  input.setAttribute('switch', '')
  input.setAttribute('aria-hidden', 'true')
  // Invisible, so it takes neither focus nor the keyboard away. Not display:none and not restyled: it has to stay a real switch.
  input.style.cssText = 'position:fixed;left:-100px;top:0;visibility:hidden;pointer-events:none'
  // The passed-on click is for the switch alone.
  input.addEventListener('click', (e) => e.stopPropagation())
  document.body.appendChild(input)

  const onClick = (e: MouseEvent) => {
    const label = (e.target as Element | null)?.closest?.<HTMLLabelElement>('label.fh-tick')
    if (!label) return
    const mine = (press = { label })
    label.removeAttribute('for')
    if (every()) claimTick()
    setTimeout(() => {
      label.htmlFor = ID
      if (press !== mine) return
      press = null
      document.body.appendChild(input)
    }, 0)
  }
  window.addEventListener('click', onClick, true)

  // React rewrites buttons as it likes; whatever appears or loses its label is looked at again.
  const eye = new MutationObserver((records) => {
    const hosts = new Set<Element>()
    for (const r of records) {
      const host = (r.target as Element).closest?.(HOST)
      if (host) hosts.add(host)
      r.addedNodes.forEach((n) => { if (n instanceof Element && !n.classList.contains('fh-tick') && n.isConnected) scan(n) })
    }
    hosts.forEach((h) => { if (h.isConnected) tend(h) })
  })
  eye.observe(document.body, { childList: true, subtree: true })
  scan(document.body)
  return () => { eye.disconnect(); window.removeEventListener('click', onClick, true); input.remove(); document.querySelectorAll('.fh-tick').forEach((x) => x.remove()); press = null; sw = null }
}
