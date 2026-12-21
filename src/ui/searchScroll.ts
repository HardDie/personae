import { tick } from 'svelte'

/**
 * Results are listed from the top; the keyboard leaves little room. Typing
 * scrolls the results to the top of the screen, the header above them out
 * of view; clearing the field returns to where the reader was in the list.
 * The results element needs `min-height: 100vh` while searching, or a short
 * list cannot scroll that far.
 */
export function searchScroll(results: () => HTMLElement | undefined): (event: Event) => Promise<void> {
  let before: number | null = null
  return async (event) => {
    const typed = (event.currentTarget as HTMLInputElement).value.trim() !== ''
    if (typed && before === null) before = window.scrollY
    if (!typed) {
      const back = before ?? 0
      before = null
      await tick()
      if (Math.abs(window.scrollY - back) > 1) window.scrollTo(0, back)
      return
    }
    await tick()
    const el = results()
    if (!el) return
    const target = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY))
    // Scroll only when needed: on iOS each scroll under the open keyboard
    // moves the visual viewport, and the bar must follow it (keyboard.ts).
    if (Math.abs(window.scrollY - target) > 1) window.scrollTo(0, target)
  }
}
