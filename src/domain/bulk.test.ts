import { describe, expect, it } from 'vitest'
import { createMany, planBulkAdd } from './bulk'
import { createCharacter, mainName } from './entry'

describe('planBulkAdd', () => {
  const existing = [createCharacter('u', 'Eddard Stark')]
  existing[0].names.push({ value: 'Ned', kind: 'alias' })

  it('splits lines, trims, drops blanks, markers and repeats', () => {
    const text = ' Arya \n\n- Bran\r\n• Sansa\n1. Robb\n2) Rickon\narya\n'
    expect(planBulkAdd(text, [])).toEqual({ toAdd: ['Arya', 'Bran', 'Sansa', 'Robb', 'Rickon'], existing: [] })
  })

  it('skips names that already exist, including aliases', () => {
    expect(planBulkAdd('ned\nJon\nEddard Stark', existing)).toEqual({ toAdd: ['Jon'], existing: ['ned', 'Eddard Stark'] })
  })

  it('returns nothing for blank text', () => {
    expect(planBulkAdd(' \n ', existing)).toEqual({ toAdd: [], existing: [] })
  })
})

describe('createMany', () => {
  it('creates characters in the work being read, first seen at the place', () => {
    const [a, b] = createMany(['Arya', 'Bran'], 'u', 'w', 'p. 3', 7)
    expect([mainName(a), mainName(b)]).toEqual(['Arya', 'Bran'])
    expect(a).toMatchObject({ universeId: 'u', workIds: ['w'], firstSeen: { workId: 'w', place: 'p. 3' }, createdAt: 7 })
    expect(a.id).not.toBe(b.id)
    expect(a.kind).toBe('character')
  })

  it('creates entries of the given kind', () => {
    const [a] = createMany(['Winterfell'], 'u', 'w', '', 7, 'place')
    expect(a.kind).toBe('place')
  })

  it('names the active edition too', () => {
    const [a] = createMany(['Arya'], 'u', 'w', '', 7, 'character', 'ed')
    expect(a.names).toContainEqual({ value: 'Arya', kind: 'main', editionId: 'ed' })
    expect(mainName(a)).toBe('Arya')
  })
})
