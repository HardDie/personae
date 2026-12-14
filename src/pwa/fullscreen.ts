/**
 * Fullscreen in reading mode: hides the phone's own status and navigation bars.
 * The browser lets a page enter fullscreen only inside a tap, so after a relaunch
 * or a system exit Home offers a button instead of entering by itself.
 */

/** The fullscreen button shows while reading, where the API exists, and when not yet fullscreen. */
export function fullscreenButtonShown(readingMode: boolean | null, supported: boolean, active: boolean): boolean {
  return readingMode === true && supported && !active
}

/** True when the browser has the Fullscreen API; false on iPhone Safari. */
export function fullscreenSupported(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.fullscreenEnabled === true &&
    typeof document.documentElement.requestFullscreen === 'function'
  )
}

/** True while the page is in fullscreen. */
export function isFullscreen(): boolean {
  return typeof document !== 'undefined' && !!document.fullscreenElement
}

/** Enters fullscreen; call it inside a tap. A refusal is ignored. */
export function enterFullscreen(): void {
  if (!fullscreenSupported() || isFullscreen()) return
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {
    // Refused (no tap, or the browser says no): the bars stay.
  })
}

/** Leaves fullscreen if the page is in it. */
export function exitFullscreen(): void {
  if (!isFullscreen()) return
  document.exitFullscreen().catch(() => {})
}

/** Calls the listener when fullscreen starts or ends; returns the unsubscribe. */
export function onFullscreenChange(listener: () => void): () => void {
  document.addEventListener('fullscreenchange', listener)
  return () => document.removeEventListener('fullscreenchange', listener)
}
