import { describe, expect, it } from 'vitest'
import { aliases, createCharacter, mainName, parseAliases, withNames } from './entry'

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
