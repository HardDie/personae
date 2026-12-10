// The on-screen keyboard and fixed bottom bars.
// Android Chrome resizes the page for the keyboard (`interactive-widget=
// resizes-content` in index.html), so bars stay above it by themselves.
// iOS Safari only shrinks the visual viewport; this module measures the
// covered part and exposes it as `--keyboard`, which bars use as `bottom`.

/** Below this many pixels the difference is browser chrome, not a keyboard. */
const MIN_KEYBOARD = 80

/** Pixels of the layout viewport hidden under the keyboard; 0 when closed or zoomed. */
export function keyboardInset(innerHeight: number, viewportHeight: number, offsetTop: number, scale = 1): number {
  if (scale > 1.01) return 0
  const inset = Math.round(innerHeight - viewportHeight - offsetTop)
  return inset >= MIN_KEYBOARD ? inset : 0
}

/** Keeps `--keyboard` and `data-keyboard` on <html> up to date. */
export function trackKeyboard(): void {
  const vv = window.visualViewport
  if (!vv) return
  const root = document.documentElement
  const update = () => {
    const inset = keyboardInset(window.innerHeight, vv.height, vv.offsetTop, vv.scale)
    root.style.setProperty('--keyboard', `${inset}px`)
    root.toggleAttribute('data-keyboard', inset > 0)
  }
  vv.addEventListener('resize', update)
  vv.addEventListener('scroll', update)
  update()
}
