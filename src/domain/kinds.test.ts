import { describe, expect, it } from 'vitest'
import { activeKind, fieldsForKind, isKind, KINDS, kindTabs, normalizeKind, ofKind, SUMMARY_HINT } from './kinds'
import type { EntryKind } from './types'

const of = (...kinds: EntryKind[]) => kinds.map((kind) => ({ kind }))

describe('normalizeKind', () => {
  it('keeps known kinds, turns anything else into term', () => {
    expect(normalizeKind('place')).toBe('place')
    expect(normalizeKind('character')).toBe('character')
    expect(normalizeKind('vehicle')).toBe('term')
    expect(normalizeKind(undefined)).toBe('term')
    expect(isKind('group')).toBe(true)
    expect(isKind('vehicle')).toBe(false)
  })
})

describe('kindTabs', () => {
  it('always has People; other tabs only when they have entries, in tab order', () => {
    expect(kindTabs([])).toEqual(['character'])
    expect(kindTabs(of('character', 'character'))).toEqual(['character'])
    expect(kindTabs(of('item', 'place', 'character', 'place'))).toEqual(['character', 'place', 'item'])
    expect(kindTabs(of('term'))).toEqual(['character', 'term'])
  })
})

describe('activeKind', () => {
  it('keeps the chosen tab while it has entries, else falls back to People', () => {
    expect(activeKind('place', of('character', 'place'))).toBe('place')
    expect(activeKind('place', of('character'))).toBe('character')
    expect(activeKind('character', [])).toBe('character')
  })
})

describe('ofKind', () => {
  it('keeps entries of one kind', () => {
    expect(ofKind(of('character', 'place', 'place'), 'place')).toHaveLength(2)
  })
})

describe('fieldsForKind', () => {
  it('characters get every field; other kinds lose the character-only ones', () => {
    const all = ['aliases', 'summary', 'status', 'gender', 'race', 'age', 'occupation', 'location', 'tags', 'firstSeen', 'appearance'] as const
    expect(fieldsForKind(all, 'character')).toEqual(all)
    expect(fieldsForKind(all, 'place')).toEqual(['aliases', 'summary', 'tags', 'firstSeen', 'appearance'])
    expect(fieldsForKind([], 'group')).toEqual([])
  })
})

describe('SUMMARY_HINT', () => {
  it('has its own example per kind', () => {
    const hints = KINDS.map((k) => SUMMARY_HINT[k])
    expect(new Set(hints).size).toBe(KINDS.length)
    expect(SUMMARY_HINT.character).toBe("One line: e.g. the innkeeper's daughter")
  })
})
