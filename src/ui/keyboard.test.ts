import { describe, expect, it } from 'vitest'
import { keyboardInset } from './keyboard'

describe('keyboardInset', () => {
  it('is the hidden part when a keyboard covers the page', () => {
    expect(keyboardInset(800, 450, 0)).toBe(350)
    expect(keyboardInset(800, 450, 100)).toBe(250)
  })

  it('is 0 for small differences, a closed keyboard or pinch zoom', () => {
    expect(keyboardInset(800, 800, 0)).toBe(0)
    expect(keyboardInset(800, 760, 0)).toBe(0)
    expect(keyboardInset(800, 400, 0, 2)).toBe(0)
  })
})
