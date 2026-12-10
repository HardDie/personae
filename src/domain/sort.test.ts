import { describe, expect, it } from 'vitest'
import { createCharacter, mainName } from './entry'
import { isSortKey, placeNumbers, sortEntries, type SortContext } from './sort'

const at = (name: string, createdAt: number, workId?: string, place?: string) =>
  createCharacter('u', name, createdAt, [], workId ? { workId, ...(place && { place }) } : undefined)

const bran = at('Bran', 3, 'w1', 'p. 40')
const arya = at('Arya', 1, 'w2', 'p. 5')
const ned = at('Ned', 2, 'w1', 'p. 12')
const cat = at('Catelyn', 4, 'w1')
const hodor = at('Hodor', 5)
const all = [bran, arya, ned, cat, hodor]

const ctx: SortContext = {
  nameOf: mainName,
  viewed: [
    { id: ned.id, at: 9 },
    { id: arya.id, at: 8 },
  ],
  workOrder: ['w1', 'w2'],
}
const names = (key: Parameters<typeof sortEntries>[1]) => sortEntries(all, key, ctx).map(mainName)

describe('sortEntries', () => {
  it('sorts by name', () => {
    expect(names('name')).toEqual(['Arya', 'Bran', 'Catelyn', 'Hodor', 'Ned'])
  })

  it('sorts by recently added', () => {
    expect(names('added')).toEqual(['Hodor', 'Catelyn', 'Bran', 'Ned', 'Arya'])
  })

  it('sorts by recently viewed; never viewed last, by name', () => {
    expect(names('viewed')).toEqual(['Ned', 'Arya', 'Bran', 'Catelyn', 'Hodor'])
  })

  it('sorts by first seen: work order, then place; missing last', () => {
    expect(names('firstSeen')).toEqual(['Ned', 'Bran', 'Catelyn', 'Arya', 'Hodor'])
  })

  it('does not change the input', () => {
    sortEntries(all, 'name', ctx)
    expect(all[0]).toBe(bran)
  })
})

describe('placeNumbers', () => {
  it('reads all numbers in order', () => {
    expect(placeNumbers('S2E3')).toEqual([2, 3])
    expect(placeNumbers('p. 212')).toEqual([212])
    expect(placeNumbers('prologue')).toEqual([])
    expect(placeNumbers()).toEqual([])
  })
})

describe('isSortKey', () => {
  it('accepts known keys only', () => {
    expect(isSortKey('viewed')).toBe(true)
    expect(isSortKey('nope')).toBe(false)
    expect(isSortKey(undefined)).toBe(false)
  })
})
