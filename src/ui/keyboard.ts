// The on-screen keyboard and fixed bottom bars.
// Android Chrome resizes the page for the keyboard (`interactive-widget=
// resizes-content` in index.html), so bars stay above it by themselves.
// iOS Safari only shrinks the visual viewport; this module measures the
// covered part and exposes it as `--keyboard`, which bars use as `bottom`.
//
// iOS does not always fire `visualViewport` events when the page scrolls
// under an open keyboard (a script scroll, a list that shrinks while typing).
// So while a text field has focus, the inset is also re-read every frame.

/** Below this many pixels the difference is browser chrome, not a keyboard. */
const MIN_KEYBOARD = 80

/** Pixels of the layout viewport hidden under the keyboard; 0 when closed or zoomed. */
export function keyboardInset(innerHeight: number, viewportHeight: number, offsetTop: number, scale = 1): number {
  if (scale > 1.01) return 0
  const inset = Math.round(innerHeight - viewportHeight - offsetTop)
  return inset >= MIN_KEYBOARD ? inset : 0
}

/** True for an element that opens the on-screen keyboard. */
function isEditable(el: Element | null): boolean {
  if (!el) return false
  if (el instanceof HTMLTextAreaElement) return true
  if (el instanceof HTMLInputElement) return !['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'file', 'color'].includes(el.type)
  return (el as HTMLElement).isContentEditable === true
}

/** Keeps `--keyboard` and `data-keyboard` on <html> up to date. */
export function trackKeyboard(): void {
  const vv = window.visualViewport
  if (!vv) return
  const root = document.documentElement
  let last = -1
  const update = () => {
    const inset = keyboardInset(window.innerHeight, vv.height, vv.offsetTop, vv.scale)
    if (inset === last) return
    last = inset
    root.style.setProperty('--keyboard', `${inset}px`)
    root.toggleAttribute('data-keyboard', inset > 0)
  }

  let frame = 0
  const poll = () => {
    update()
    frame = isEditable(document.activeElement) ? requestAnimationFrame(poll) : 0
  }
  const startPolling = () => {
    if (!frame) frame = requestAnimationFrame(poll)
  }

  vv.addEventListener('resize', update)
  vv.addEventListener('scroll', update)
  window.addEventListener('scroll', update, { passive: true })
  document.addEventListener('focusin', startPolling)
  // The keyboard closes after the blur; catch the last frames of it.
  document.addEventListener('focusout', () => setTimeout(update, 300))
  update()
}
