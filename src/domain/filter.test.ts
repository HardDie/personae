import { describe, expect, it } from 'vitest'
import { createCharacter, createEntry } from './entry'
import { activeFilterCount, applyFilter } from './filter'

const ned = { ...createCharacter('u', 'Ned', 1, ['w1']), tags: ['Stark', 'main'], status: 'dead' as const }
const arya = { ...createCharacter('u', 'Arya', 1, ['w1', 'w2']), tags: ['stark'], status: 'alive' as const }
const tyrion = { ...createCharacter('u', 'Tyrion', 1, ['w2']), tags: ['Lannister'] }
const all = [ned, arya, tyrion]

describe('applyFilter', () => {
  it('keeps everything without a filter', () => {
    expect(applyFilter(all, {})).toEqual(all)
  })

  it('filters by tag ignoring case, by work and by status', () => {
    expect(applyFilter(all, { tag: 'STARK' })).toEqual([ned, arya])
    expect(applyFilter(all, { workId: 'w2' })).toEqual([arya, tyrion])
    expect(applyFilter(all, { status: 'unknown' })).toEqual([tyrion])
  })

  it('combines parts', () => {
    expect(applyFilter(all, { tag: 'stark', workId: 'w2' })).toEqual([arya])
    expect(applyFilter(all, { tag: 'stark', status: 'dead', workId: 'w2' })).toEqual([])
  })
})

describe('applyFilter and kinds', () => {
  it('a status filter keeps other kinds; tag and work still apply', () => {
    const winterfell = { ...createEntry('place', 'u', 'Winterfell', 1, ['w1']), tags: ['stark'] }
    expect(applyFilter([ned, winterfell], { status: 'dead' })).toEqual([ned, winterfell])
    expect(applyFilter([ned, winterfell], { workId: 'w2' })).toEqual([])
    expect(applyFilter([tyrion, winterfell], { tag: 'stark' })).toEqual([winterfell])
  })
})

describe('activeFilterCount', () => {
  it('counts set parts', () => {
    expect(activeFilterCount({})).toBe(0)
    expect(activeFilterCount({ tag: 'a', status: 'dead' })).toBe(2)
  })
})
