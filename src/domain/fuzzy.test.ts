import { describe, expect, it } from 'vitest'
import { allowedTypos, editDistance, fuzzyMatches } from './fuzzy'

describe('editDistance', () => {
  it('counts inserts, deletes, replaces and swaps as one', () => {
    expect(editDistance('stark', 'stark')).toBe(0)
    expect(editDistance('stark', 'strak')).toBe(1)
    expect(editDistance('stark', 'stak')).toBe(1)
    expect(editDistance('stark', 'starks')).toBe(1)
    expect(editDistance('stark', 'stork')).toBe(1)
    expect(editDistance('', 'abc')).toBe(3)
  })
})

describe('allowedTypos', () => {
  it('is 0 below 4 letters, 1 from 4, 2 from 8', () => {
    expect([3, 4, 7, 8].map(allowedTypos)).toEqual([0, 1, 1, 2])
  })
})

describe('fuzzyMatches', () => {
  it('matches whole words and word beginnings within the limit', () => {
    expect(fuzzyMatches('strak', 'stark')).toBe(true)
    expect(fuzzyMatches('tyrn', 'tyrion')).toBe(true)
    expect(fuzzyMatches('daeneris', 'deieneris')).toBe(true)
    expect(fuzzyMatches('sxxrk', 'stark')).toBe(false)
    expect(fuzzyMatches('ned', 'nex')).toBe(false)
  })
})
