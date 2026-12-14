import { describe, expect, it } from 'vitest'
import { fullscreenButtonShown } from './fullscreen'

describe('fullscreen button', () => {
  it('shows while reading, supported and not in fullscreen', () => {
    expect(fullscreenButtonShown(true, true, false)).toBe(true)
  })

  it('hides once in fullscreen', () => {
    expect(fullscreenButtonShown(true, true, true)).toBe(false)
  })

  it('hides outside reading mode and before the flag is read', () => {
    expect(fullscreenButtonShown(false, true, false)).toBe(false)
    expect(fullscreenButtonShown(null, true, false)).toBe(false)
  })

  it('hides where the browser has no Fullscreen API', () => {
    expect(fullscreenButtonShown(true, false, false)).toBe(false)
  })
})
