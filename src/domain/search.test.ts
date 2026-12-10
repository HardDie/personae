import { describe, expect, it } from 'vitest'
import { createCharacter } from './entry'
import { hasExactMatch, normalize, score, search } from './search'
import type { Entry } from './types'

function character(name: string, aliasList: string[] = []): Entry {
  const e = createCharacter('u', name)
  e.names.push(...aliasList.map((value) => ({ value, kind: 'alias' as const })))
  return e
}

describe('normalize', () => {
  it('lowercases, strips accents, collapses spaces, maps ё to е', () => {
    expect(normalize('  Éowyn   of  Rohan ')).toBe('eowyn of rohan')
    expect(normalize('Пётр')).toBe('петр')
  })
})

describe('score', () => {
  const e = character('Eddard Stark', ['Ned'])

  it('ranks exact > prefix > word prefix > substring > none', () => {
    expect(score(e, 'ned')).toBe(4)
    expect(score(e, 'edd')).toBe(3)
    expect(score(e, 'sta')).toBe(2)
    expect(score(e, 'dard')).toBe(1)
    expect(score(e, 'xyz')).toBe(0)
  })

  it('matches everything for an empty query', () => {
    expect(score(e, '  ')).toBe(1)
  })
})

describe('search', () => {
  const ned = character('Eddard Stark', ['Ned'])
  const arya = character('Arya Stark')
  const gone = character('Ghost')
  gone.deletedAt = 1

  it('returns live entries sorted by name for an empty query', () => {
    expect(search([ned, arya, gone], '')).toEqual([arya, ned])
  })

  it('puts better matches first', () => {
    expect(search([arya, ned], 'ned')).toEqual([ned])
    expect(search([ned, arya], 'ar')).toEqual([arya, ned])
  })

  it('skips deleted entries', () => {
    expect(search([gone], 'ghost')).toEqual([])
  })
})

describe('hasExactMatch', () => {
  it('detects an exact name or alias, ignoring case and deleted entries', () => {
    const gone = character('Ghost')
    gone.deletedAt = 1
    expect(hasExactMatch([character('Eddard', ['Ned'])], 'NED')).toBe(true)
    expect(hasExactMatch([character('Eddard')], 'Ed')).toBe(false)
    expect(hasExactMatch([gone], 'ghost')).toBe(false)
  })
})
