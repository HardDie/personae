import { describe, expect, it } from 'vitest'
import { entryHref, parseHash } from './router'

describe('parseHash', () => {
  it('parses home for empty or unknown hashes', () => {
    expect(parseHash('')).toEqual({ name: 'home' })
    expect(parseHash('#/')).toEqual({ name: 'home' })
    expect(parseHash('#/nope')).toEqual({ name: 'home' })
    expect(parseHash('#/entry')).toEqual({ name: 'home' })
  })

  it('parses settings', () => {
    expect(parseHash('#/settings')).toEqual({ name: 'settings' })
  })

  it('round-trips an entry link', () => {
    expect(parseHash(entryHref('a b/c'))).toEqual({ name: 'entry', id: 'a b/c' })
  })
})
