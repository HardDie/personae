import { describe, expect, it } from 'vitest'
import { createCharacter } from './entry'
import { displayName, otherNames, scopedName, setScopedName } from './names'

function ned() {
  const e = createCharacter('u', 'Eddard Stark')
  e.names.push({ value: 'Ned', kind: 'alias' })
  e.names = setScopedName(e.names, 'w', 'ru', 'Эддард Старк')
  return e
}

describe('scopedName / displayName', () => {
  it('uses the edition name when the scope has one', () => {
    const e = ned()
    expect(scopedName(e, 'w', 'ru')).toBe('Эддард Старк')
    expect(displayName(e, { workId: 'w', editionId: 'ru' })).toBe('Эддард Старк')
  })

  it('falls back to the global main name', () => {
    const e = ned()
    expect(displayName(e)).toBe('Eddard Stark')
    expect(displayName(e, { workId: 'w' })).toBe('Eddard Stark')
    expect(displayName(e, { workId: 'w', editionId: 'en' })).toBe('Eddard Stark')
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
    names = setScopedName(names, 'w', 'ru', ' Нед ')
    expect(names.filter((n) => n.editionId === 'ru')).toEqual([{ value: 'Нед', kind: 'main', workId: 'w', editionId: 'ru' }])
    names = setScopedName(names, 'w', 'ru', '  ')
    expect(names.some((n) => n.editionId === 'ru')).toBe(false)
    expect(names).toHaveLength(2)
  })
})
