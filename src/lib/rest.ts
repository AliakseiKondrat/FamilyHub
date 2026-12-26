/*
 * Saves the battery: what nobody sees does not move.
 *  — a thing scrolled out of sight stands still (class `off`);
 *  — screens under the one in front stand still (moods.css, .covered-wrap);
 *  — when the phone lies untouched for a while, the sky, the scenes and the ornaments stand still too (data-rest on <html>)
 *    and go on from the same place with the first touch. The mascot keeps living in its room, only more slowly.
 */
const QUIET = 25_000

let eye: IntersectionObserver | undefined
/** Ref for anything that moves by itself: it moves only while it can be seen. */
export function seen(el: Element | null) {
  if (!el || typeof IntersectionObserver === 'undefined') return
  eye ??= new IntersectionObserver((all) => { for (const e of all) e.target.classList.toggle('off', !e.isIntersecting) }, { rootMargin: '40px' })
  eye.observe(el)
}
export const isResting = () => document.documentElement.dataset.rest === 'on'

/** Once, when the app starts. */
export function startRest() {
  const root = document.documentElement
  let timer: ReturnType<typeof setTimeout> | undefined, at = 0
  const sleep = () => {
    const left = at + QUIET - Date.now()
    if (left > 0) timer = setTimeout(sleep, left)
    else { timer = undefined; root.dataset.rest = 'on' }
  }
  const wake = () => {
    at = Date.now()
    if (timer) return
    delete root.dataset.rest
    timer = setTimeout(sleep, QUIET)
  }
  for (const e of ['pointerdown', 'pointermove', 'scroll', 'keydown', 'focus']) window.addEventListener(e, wake, { passive: true, capture: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() })
  wake()
}
