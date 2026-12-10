import { describe, expect, it } from 'vitest'
import { createCharacter } from './entry'
import { MATCH, hasExactMatch, normalize, score, search } from './search'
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
    expect(score(e, 'ned')).toBe(MATCH.exact)
    expect(score(e, 'edd')).toBe(MATCH.prefix)
    expect(score(e, 'sta')).toBe(MATCH.word)
    expect(score(e, 'dard')).toBe(MATCH.substring)
    expect(score(e, 'xyz')).toBe(0)
  })

  it('matches everything for an empty query', () => {
    expect(score(e, '  ')).toBeGreaterThan(0)
  })

  it('matches across alphabets below plain matches', () => {
    expect(score(e, 'Эддард')).toBe(MATCH.translit)
    expect(score(e, 'Старк')).toBe(MATCH.translit)
    expect(score(character('Jon Snow'), 'Джон')).toBe(MATCH.translit)
    expect(score(character('Тирион'), 'Tyrion')).toBe(MATCH.translit)
  })

  it('tolerates one typo from 4 letters and two from 8, ranked last', () => {
    expect(score(e, 'Edadrd')).toBe(MATCH.fuzzy)
    expect(score(e, 'Strak')).toBe(MATCH.fuzzy)
    expect(score(e, 'Stbrk')).toBe(MATCH.fuzzy)
    expect(score(e, 'Sbbrk')).toBe(0)
    expect(score(character('Daenerys'), 'Дейенерис')).toBe(MATCH.fuzzy)
    expect(score(e, 'nex')).toBe(0)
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

  it('puts a typo match after a plain match', () => {
    const aria = character('Aria')
    expect(search([arya, aria], 'aria')).toEqual([aria, arya])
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
