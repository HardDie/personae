import { describe, expect, it } from 'vitest'
import { createCharacter } from './entry'
import { daysLeft, deletedWithUniverse, inTrash, seriesCount, seriesName, TRASH_DAYS, trashItems } from './trash'
import type { Entry, Universe, Work } from './types'
import { createUniverse, createWork } from './work'

const DAY = 24 * 60 * 60 * 1000
const NOW = 100 * DAY

const universe = (id: string, deletedAt?: number): Universe => ({ ...createUniverse(id, 1), id, ...(deletedAt && { deletedAt }) })
const work = (id: string, universeId: string, deletedAt?: number): Work => ({
  ...createWork(universeId, id, 'book', 1),
  id,
  ...(deletedAt && { deletedAt }),
})
const entry = (name: string, universeId: string, extra: Partial<Entry> = {}): Entry => ({
  ...createCharacter(universeId, name, 1),
  id: name,
  ...extra,
})

describe('inTrash / daysLeft', () => {
  it('lists records deleted less than 30 days ago', () => {
    expect(inTrash(undefined, NOW)).toBe(false)
    expect(inTrash(NOW - DAY, NOW)).toBe(true)
    expect(inTrash(NOW - TRASH_DAYS * DAY + 1, NOW)).toBe(true)
    expect(inTrash(NOW - TRASH_DAYS * DAY, NOW)).toBe(false)
  })

  it('counts whole days left, at least one', () => {
    expect(daysLeft(NOW, NOW)).toBe(30)
    expect(daysLeft(NOW - 1, NOW)).toBe(30)
    expect(daysLeft(NOW - DAY, NOW)).toBe(29)
    expect(daysLeft(NOW - TRASH_DAYS * DAY + 1, NOW)).toBe(1)
  })
})

describe('deletedWithUniverse', () => {
  it('takes entries with the series delete time, not earlier deletes or merges', () => {
    const u = universe('u', NOW - 5)
    const entries = [
      entry('cascade', 'u', { deletedAt: NOW - 5 }),
      entry('earlier', 'u', { deletedAt: NOW - 50 }),
      entry('merged', 'u', { deletedAt: NOW - 5, mergedIntoId: 'x' }),
      entry('other', 'v', { deletedAt: NOW - 5 }),
    ]
    expect(deletedWithUniverse(u, entries).map((e) => e.id)).toEqual(['cascade'])
    expect(deletedWithUniverse(universe('u'), entries)).toEqual([])
  })
})

describe('trashItems', () => {
  it('lists books and own entry deletes, newest first, and skips the rest', () => {
    const universes = [universe('live'), universe('gone', NOW - 10)]
    const works = [work('kept', 'live'), work('old-book', 'live', NOW - 40 * DAY), work('book', 'live', NOW - 30), work('last', 'gone', NOW - 10)]
    const entries = [
      entry('alive', 'live'),
      entry('deleted', 'live', { deletedAt: NOW - 20 }),
      entry('too-old', 'live', { deletedAt: NOW - 31 * DAY }),
      entry('merged', 'live', { deletedAt: NOW - 5, mergedIntoId: 'alive' }),
      entry('with-book', 'gone', { deletedAt: NOW - 10 }),
      entry('before-book', 'gone', { deletedAt: NOW - 15 }),
    ]
    const items = trashItems(universes, works, entries, NOW)
    expect(items.map((i) => (i.type === 'work' ? `book:${i.work.id}:${i.entryCount}` : `entry:${i.entry.id}`))).toEqual([
      'book:last:1',
      'entry:deleted',
      'book:book:0',
    ])
  })

  it('counts series for naming rows', () => {
    const universes = [universe('a'), universe('gone', NOW - 1)]
    const items = trashItems(universes, [work('w', 'gone', NOW - 1)], [], NOW)
    expect(seriesCount(universes, items)).toBe(2)
    expect(seriesCount([universe('a')], [])).toBe(1)
  })

  it('names the series unless it repeats the book title', () => {
    const u = universe('Second story')
    const at = NOW - 1
    expect(seriesName({ type: 'work', work: work('Second story', u.id), deletedAt: at, entryCount: 0, universe: u })).toBeUndefined()
    expect(seriesName({ type: 'work', work: work(' second STORY ', u.id), deletedAt: at, entryCount: 0, universe: u })).toBeUndefined()
    expect(seriesName({ type: 'work', work: work('Book two', u.id), deletedAt: at, entryCount: 0, universe: u })).toBe('Second story')
    expect(seriesName({ type: 'entry', entry: entry('Ann', u.id), deletedAt: at, universe: u })).toBe('Second story')
    expect(seriesName({ type: 'work', work: work('Lost', u.id), deletedAt: at, entryCount: 0 })).toBeUndefined()
  })
})
