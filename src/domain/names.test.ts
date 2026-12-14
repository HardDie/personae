import { describe, expect, it } from 'vitest'
import { createCharacter } from './entry'
import { displayName, nameScope, otherNames, scopedName, setScopedName } from './names'
import { createWork } from './work'

function ned() {
  const e = createCharacter('u', 'Eddard Stark')
  e.names.push({ value: 'Ned', kind: 'alias' })
  e.names = setScopedName(e.names, 'ru', 'Эддард Старк')
  return e
}

describe('scopedName / displayName', () => {
  it('uses the edition name when the scope has one', () => {
    const e = ned()
    expect(scopedName(e, 'ru')).toBe('Эддард Старк')
    expect(displayName(e, { editionId: 'ru' })).toBe('Эддард Старк')
  })

  it('shows the same edition name in every book that uses the edition', () => {
    const e = ned()
    const book1 = { ...createWork('u', 'Book 1', 'book'), editionIds: ['ru'], activeEditionId: 'ru' }
    const book2 = { ...createWork('u', 'Book 2', 'book'), editionIds: ['ru'], activeEditionId: 'ru' }
    expect(displayName(e, nameScope(book1))).toBe('Эддард Старк')
    expect(displayName(e, nameScope(book2))).toBe('Эддард Старк')
    expect(nameScope(createWork('u', 'Book 3', 'book'))).toEqual({})
    expect(nameScope(undefined)).toEqual({})
  })

  it('falls back to the global main name', () => {
    const e = ned()
    expect(displayName(e)).toBe('Eddard Stark')
    expect(displayName(e, {})).toBe('Eddard Stark')
    expect(displayName(e, { editionId: 'en' })).toBe('Eddard Stark')
  })
})

describe('otherNames', () => {
  it('lists all other names once', () => {
    expect(otherNames(ned(), 'Эддард Старк')).toEqual(['Eddard Stark', 'Ned'])
    expect(otherNames(ned(), 'eddard stark')).toEqual(['Ned', 'Эддард Старк'])
  })
})

describe('setScopedName', () => {
  it('replaces the name of one edition and clears it when blank', () => {
    let names = ned().names
    names = setScopedName(names, 'ru', ' Нед ')
    expect(names.filter((n) => n.editionId === 'ru')).toEqual([{ value: 'Нед', kind: 'main', editionId: 'ru' }])
    names = setScopedName(names, 'ru', '  ')
    expect(names.some((n) => n.editionId === 'ru')).toBe(false)
    expect(names).toHaveLength(2)
  })
})
