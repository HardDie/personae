import { describe, expect, it } from 'vitest'
import { en } from './en'
import { genderedHint, roleWord, wordFor } from './words'

const words = en.relationWords

describe('wordFor', () => {
  it('genders kinship words, falls back to neutral', () => {
    expect(wordFor(words.parent, 'female')).toBe('mother')
    expect(wordFor(words.parent, 'male')).toBe('father')
    expect(wordFor(words.parent, 'unknown')).toBe('parent')
    expect(wordFor(words.friend, 'female')).toBe('friend')
  })
})

describe('genderedHint', () => {
  it('lists gendered forms unless the neutral word already does', () => {
    expect(genderedHint(words.child)).toBe('daughter / son')
    expect(genderedHint(words['parent-sibling'])).toBe('')
    expect(genderedHint(words.enemy)).toBe('')
  })
})

describe('roleWord', () => {
  it('genders by the other end; links read from the card side', () => {
    expect(roleWord(words, { type: 'parent' }, 'female', 'related')).toBe('mother')
    expect(roleWord(words, { type: 'has-member' }, 'male', 'related')).toBe('member of')
    expect(roleWord(words, { type: 'custom', label: 'liege' }, 'male', 'related')).toBe('liege')
    expect(roleWord(words, { type: 'custom', label: '' }, 'male', 'related')).toBe('related')
    expect(roleWord(words, { type: 'pen-pal' }, 'male', 'related')).toBe('related')
  })
})
