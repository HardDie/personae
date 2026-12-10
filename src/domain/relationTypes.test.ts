import { describe, expect, it } from 'vitest'
import { genderedHint, RELATION_TYPES, relationType, wordFor } from './relationTypes'

describe('RELATION_TYPES', () => {
  it('has unique ids and consistent inverses in the same group', () => {
    const ids = RELATION_TYPES.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const t of RELATION_TYPES) {
      const inverse = relationType(t.inverse)
      expect(inverse?.inverse, t.id).toBe(t.id)
      expect(inverse?.group, t.id).toBe(t.group)
    }
  })

  it('never uses the custom id', () => {
    expect(relationType('custom')).toBeUndefined()
  })

  it('knows symmetric and directed types', () => {
    expect(relationType('sibling')?.inverse).toBe('sibling')
    expect(relationType('parent')?.inverse).toBe('child')
    expect(relationType('victim')?.inverse).toBe('killer')
  })
})

describe('wordFor', () => {
  it('genders kinship words, falls back to neutral', () => {
    const parent = relationType('parent')!.words
    expect(wordFor(parent, 'female')).toBe('mother')
    expect(wordFor(parent, 'male')).toBe('father')
    expect(wordFor(parent, 'unknown')).toBe('parent')
    expect(wordFor(relationType('friend')!.words, 'female')).toBe('friend')
  })
})

describe('genderedHint', () => {
  it('lists gendered forms unless the neutral word already does', () => {
    expect(genderedHint(relationType('child')!.words)).toBe('daughter / son')
    expect(genderedHint(relationType('parent-sibling')!.words)).toBe('')
    expect(genderedHint(relationType('enemy')!.words)).toBe('')
  })
})
