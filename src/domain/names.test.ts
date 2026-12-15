import { describe, expect, it } from 'vitest'
import { createCharacter, mainName } from './entry'
import { displayName, nameScope, otherNames, renameShown, scopedName, setScopedName } from './names'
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

describe('renameShown', () => {
  const first = { editionId: 'first' }
  const second = { editionId: 'second' }
  /** Created in book 1 while edition "first" was active. */
  const created = () => createCharacter('u', 'Eddard Stark', 1, [], undefined, 'first')

  it('edits the global name when no edition is in scope', () => {
    const e = created()
    e.names.push({ value: 'Ned', kind: 'alias' })
    e.names = renameShown(e.names, {}, ' Eddard ')
    expect(mainName(e)).toBe('Eddard')
    expect(scopedName(e, 'first')).toBe('Eddard Stark')
    expect(e.names).toContainEqual({ value: 'Ned', kind: 'alias' })
  })

  it('renames in a new edition; the global name and other editions stay', () => {
    const e = created()
    e.names = renameShown(e.names, second, 'Эддард')
    expect(scopedName(e, 'second')).toBe('Эддард')
    expect(scopedName(e, 'first')).toBe('Eddard Stark')
    expect(mainName(e)).toBe('Eddard Stark')
    expect(displayName(e, first)).toBe('Eddard Stark')
  })

  it('takes the global name along when it equals the old edition name', () => {
    const e = created()
    e.names = renameShown(e.names, first, 'Edard Stark')
    expect(scopedName(e, 'first')).toBe('Edard Stark')
    expect(mainName(e)).toBe('Edard Stark')
    // A book with an edition that has no own name sees the fix.
    expect(displayName(e, second)).toBe('Edard Stark')
  })

  it('compares the old name ignoring case and spaces', () => {
    const e = createCharacter('u', 'eddard stark ')
    e.names = setScopedName(e.names, 'first', 'Eddard Stark')
    e.names = renameShown(e.names, first, 'Ned')
    expect(mainName(e)).toBe('Ned')
  })

  it('leaves the global name when it differs from the old edition name', () => {
    const e = created()
    e.names = setScopedName(e.names, 'second', 'Эддард')
    e.names = renameShown(e.names, second, 'Эдард')
    expect(scopedName(e, 'second')).toBe('Эдард')
    expect(mainName(e)).toBe('Eddard Stark')
  })

  it('changes nothing for a blank or unchanged value', () => {
    const e = createCharacter('u', 'Eddard Stark')
    expect(renameShown(e.names, second, '  ')).toBe(e.names)
    // Shown through the global fallback: no edition name gets pinned.
    expect(renameShown(e.names, second, 'Eddard Stark')).toBe(e.names)
    expect(renameShown(e.names, {}, 'Eddard Stark ')).toBe(e.names)
  })

  it('adds a global name when the entry has none', () => {
    expect(renameShown([{ value: 'Ned', kind: 'alias' }], {}, 'Eddard')).toEqual([
      { value: 'Eddard', kind: 'main' },
      { value: 'Ned', kind: 'alias' },
    ])
  })
})
