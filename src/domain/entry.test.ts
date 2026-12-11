import { describe, expect, it } from 'vitest'
import { aliases, createCharacter, createEntry, mainName, makeFirstSeen, parseAliases, withNames } from './entry'

describe('createCharacter', () => {
  it('creates a character with a trimmed main name', () => {
    const e = createCharacter('u1', '  Arya  ', 10)
    expect(e.kind).toBe('character')
    expect(e.universeId).toBe('u1')
    expect(mainName(e)).toBe('Arya')
    expect(e.createdAt).toBe(10)
    expect(e.updatedAt).toBe(10)
    expect(e.id).toMatch(/[0-9a-f-]{36}/)
  })

  it('starts with empty structured fields and no first seen', () => {
    const e = createCharacter('u1', 'Arya')
    expect(e).toMatchObject({ gender: 'unknown', status: 'unknown', race: '', age: '', tags: [], log: [] })
    expect(e).not.toHaveProperty('firstSeen')
  })

  it('stores first seen when given', () => {
    expect(createCharacter('u1', 'Arya', 1, ['w'], { workId: 'w', place: 'p. 3' }).firstSeen).toEqual({ workId: 'w', place: 'p. 3' })
  })
})

describe('createEntry', () => {
  it('creates any kind with the same fields as a character', () => {
    const e = createEntry('place', 'u1', ' Winterfell ', 3, ['w'])
    const c = createCharacter('u1', 'Winterfell', 3, ['w'])
    expect(e.kind).toBe('place')
    expect(mainName(e)).toBe('Winterfell')
    expect({ ...e, id: '', kind: '' }).toEqual({ ...c, id: '', kind: '' })
  })
})

describe('makeFirstSeen', () => {
  it('needs a work; trims the place and drops it when blank', () => {
    expect(makeFirstSeen(undefined, 'p. 1')).toBeUndefined()
    expect(makeFirstSeen('w', ' ch. 2 ')).toEqual({ workId: 'w', place: 'ch. 2' })
    expect(makeFirstSeen('w', '  ')).toEqual({ workId: 'w' })
  })
})

describe('parseAliases', () => {
  it('splits, trims, drops empties and case-insensitive duplicates', () => {
    expect(parseAliases(' Ned, Lord Stark ,, ned, Eddard ')).toEqual(['Ned', 'Lord Stark', 'Eddard'])
  })

  it('returns an empty list for blank text', () => {
    expect(parseAliases('  ')).toEqual([])
  })
})

describe('withNames', () => {
  it('replaces main and aliases but keeps work-scoped names', () => {
    const e = createCharacter('u1', 'Old')
    e.names.push({ value: 'Scoped', kind: 'alias', workId: 'w1' })
    e.names.push({ value: 'Plain', kind: 'alias' })
    const names = withNames(e, 'New', ['A'])
    expect(names).toEqual([
      { value: 'New', kind: 'main' },
      { value: 'A', kind: 'alias' },
      { value: 'Scoped', kind: 'alias', workId: 'w1' },
    ])
    expect(aliases({ ...e, names })).toEqual(['A'])
  })
})

describe('mainName', () => {
  it('ignores edition-scoped main names', () => {
    const e = createCharacter('u', 'Global')
    e.names.unshift({ value: 'Scoped', kind: 'main', workId: 'w', editionId: 'ed' })
    expect(mainName(e)).toBe('Global')
  })
})
