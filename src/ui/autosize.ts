/**
 * Grows a textarea to fit its text where CSS `field-sizing: content` is
 * missing (Firefox, Safari before 26.2). Without it a note shows only `rows`
 * lines and the rest is cut. The value is passed in so a change from outside
 * (a reload of the entry) resizes it too.
 */
export function autosize(el: HTMLTextAreaElement, _value?: string) {
  if (typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content')) return
  let width = 0
  const fit = () => {
    width = el.clientWidth
    el.style.height = 'auto'
    const edge = el.offsetHeight - el.clientHeight
    el.style.height = `${el.scrollHeight + edge}px`
  }
  // Text wraps anew when the width changes or the web font arrives.
  const refit = () => {
    if (el.clientWidth !== width) fit()
  }
  fit()
  void document.fonts?.ready.then(fit)
  el.addEventListener('input', fit)
  window.addEventListener('resize', refit)
  return {
    update: fit,
    destroy() {
      el.removeEventListener('input', fit)
      window.removeEventListener('resize', refit)
    },
  }
}
