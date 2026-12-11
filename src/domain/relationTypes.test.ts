import { describe, expect, it } from 'vitest'
import { genderedHint, groupOrderFor, kindForNewEntry, RELATION_TYPES, relationType, roleWords, typeChoices, wordFor } from './relationTypes'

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

describe('links', () => {
  it('are a fifth group of directed pairs', () => {
    expect(relationType('member-of')).toMatchObject({ group: 'link', inverse: 'has-member' })
    expect(relationType('lives-in')?.inverse).toBe('home-of')
    expect(relationType('owns')?.inverse).toBe('owned-by')
    expect(relationType('located-in')?.inverse).toBe('contains')
  })

  it('show the card side: the role "has member" reads "member of"', () => {
    expect(roleWords('has-member')?.neutral).toBe('member of')
    expect(roleWords('member-of')?.neutral).toBe('has member')
    expect(roleWords('parent')?.neutral).toBe('parent')
    expect(roleWords('nope')).toBeUndefined()
  })

  it('picker choices store the reverse role for links only', () => {
    expect(typeChoices('link')[0]).toEqual({ role: 'has-member', words: relationType('member-of')!.words })
    expect(typeChoices('family')[0].role).toBe('parent')
    expect(typeChoices('link').map((c) => roleWords(c.role)?.neutral)).toEqual(typeChoices('link').map((c) => c.words.neutral))
  })

  it('come first on cards that are not characters', () => {
    expect(groupOrderFor('character')).toEqual(['family', 'friendly', 'hostile', 'other', 'link'])
    expect(groupOrderFor('place')).toEqual(['link', 'family', 'friendly', 'hostile', 'other'])
  })

  it('guess the kind of a new entry from the role', () => {
    expect(kindForNewEntry('has-member')).toBe('group')
    expect(kindForNewEntry('home-of')).toBe('place')
    expect(kindForNewEntry('owned-by')).toBe('item')
    expect(kindForNewEntry('contains')).toBe('place')
    expect(kindForNewEntry('member-of')).toBe('character')
    expect(kindForNewEntry('parent')).toBe('character')
    expect(kindForNewEntry('custom')).toBe('character')
  })
})
