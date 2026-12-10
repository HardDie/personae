import { describe, expect, it } from 'vitest'
import { createCharacter } from './entry'
import { raceSuggestions, tagSuggestions, uniqueValues } from './suggest'

describe('uniqueValues', () => {
  it('trims, drops blanks and case-insensitive duplicates, sorts', () => {
    expect(uniqueValues([' elf', 'Human', '', 'ELF', 'dragon '])).toEqual(['dragon', 'elf', 'Human'])
  })
})

describe('suggestions', () => {
  const a = { ...createCharacter('u', 'A'), race: 'Elf', tags: ['main', 'villain'] }
  const b = { ...createCharacter('u', 'B'), race: 'human', tags: ['Main'] }
  const gone = { ...createCharacter('u', 'C'), race: 'Orc', tags: ['dead'], deletedAt: 1 }

  it('collects tags of live entries', () => {
    expect(tagSuggestions([a, b, gone])).toEqual(['main', 'villain'])
  })

  it('collects races of live entries', () => {
    expect(raceSuggestions([a, b, gone])).toEqual(['Elf', 'human'])
  })
})
