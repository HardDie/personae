import { describe, expect, it } from 'vitest'
import { groupLibrary } from './library'
import {
  countByStatus,
  filterGroups,
  isReadingStatus,
  isStatusFilter,
  launchChoices,
  READING_STATUSES,
  readingAfterUpgrade,
  shouldAskOnLaunch,
  statusChips,
  statusOnAdd,
} from './readingStatus'
import type { ReadingStatus, Universe, Work } from './types'

const w = (id: string, status: ReadingStatus, createdAt: number, deletedAt?: number): Work => ({
  id, universeId: 'u', title: id, type: 'book', editionIds: [], status, log: [], createdAt, updatedAt: createdAt, deletedAt,
})

describe('statuses', () => {
  it('lists four statuses, Reading first', () => {
    expect(READING_STATUSES).toEqual(['reading', 'paused', 'finished', 'new'])
  })

  it('recognises known statuses only', () => {
    expect(isReadingStatus('paused')).toBe(true)
    expect(isReadingStatus('abandoned')).toBe(false)
    expect(isReadingStatus(undefined)).toBe(false)
  })

  it('maps the add form checkbox', () => {
    expect(statusOnAdd(true)).toBe('reading')
    expect(statusOnAdd(false)).toBe('new')
  })
})

describe('launchChoices', () => {
  const works = [w('c', 'reading', 3), w('a', 'reading', 1), w('p', 'paused', 0), w('gone', 'reading', 0, 9), w('b', 'reading', 2)]

  it('offers live Reading works, the current one first, the rest oldest first', () => {
    expect(launchChoices(works, 'b').map((x) => x.id)).toEqual(['b', 'a', 'c'])
  })

  it('keeps age order when the current work is not Reading', () => {
    expect(launchChoices(works, 'p').map((x) => x.id)).toEqual(['a', 'b', 'c'])
  })

  it('without a choice on this device, the oldest live work counts as current', () => {
    expect(launchChoices(works).map((x) => x.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('shouldAskOnLaunch', () => {
  it('asks only with two or more Reading works', () => {
    expect(shouldAskOnLaunch([])).toBe(false)
    expect(shouldAskOnLaunch([w('a', 'reading', 1)])).toBe(false)
    expect(shouldAskOnLaunch([w('a', 'reading', 1), w('b', 'reading', 2)])).toBe(true)
  })
})

describe('readingAfterUpgrade', () => {
  it('picks the current work when nothing is Reading', () => {
    const works = [w('a', 'new', 1), w('b', 'new', 2)]
    expect(readingAfterUpgrade(works, 'b')?.id).toBe('b')
    expect(readingAfterUpgrade(works)?.id).toBe('a')
  })

  it('picks nothing when a live work is Reading already, or no work is left', () => {
    expect(readingAfterUpgrade([w('a', 'new', 1), w('b', 'reading', 2)], 'a')).toBeUndefined()
    expect(readingAfterUpgrade([w('gone', 'new', 1, 5)])).toBeUndefined()
  })

  it('ignores a deleted Reading work', () => {
    expect(readingAfterUpgrade([w('gone', 'reading', 0, 5), w('a', 'new', 1)])?.id).toBe('a')
  })
})

describe('Library status chips', () => {
  const works = [w('a', 'reading', 1), w('b', 'paused', 2), w('c', 'reading', 3), w('gone', 'finished', 0, 9)]

  it('counts live works per status', () => {
    expect(countByStatus(works)).toEqual({ reading: 2, paused: 1, finished: 0, new: 0 })
  })

  it('offers All and the statuses in use, in the book screen order', () => {
    expect(statusChips(works, 'all')).toEqual(['all', 'reading', 'paused'])
  })

  it('keeps the chosen status even when no work has it', () => {
    expect(statusChips(works, 'new')).toEqual(['all', 'reading', 'paused', 'new'])
  })

  it('shows no chips with fewer than two live works', () => {
    expect(statusChips([w('a', 'reading', 1), w('gone', 'new', 0, 9)], 'all')).toEqual([])
  })

  it('accepts All and the four statuses as a choice', () => {
    expect(isStatusFilter('all')).toBe(true)
    expect(isStatusFilter('finished')).toBe(true)
    expect(isStatusFilter('abandoned')).toBe(false)
  })
})

describe('filterGroups', () => {
  const universes: Universe[] = [
    { id: 'u', name: 'Saga', cardFields: [], workOrder: 'release', editions: [], createdAt: 0, updatedAt: 0 },
    { id: 'v', name: 'Solo', cardFields: [], workOrder: 'release', editions: [], createdAt: 0, updatedAt: 0 },
  ]
  const works = [w('a', 'reading', 1), w('b', 'finished', 2), { ...w('s', 'finished', 3), universeId: 'v' }]
  const groups = groupLibrary(universes, works)

  it('keeps every group for All', () => {
    expect(filterGroups(groups, 'all')).toBe(groups)
  })

  it('keeps only works of the status; a series keeps its heading', () => {
    const reading = filterGroups(groups, 'reading')
    expect(reading.map((g) => [g.title, g.isSeries, g.works.map((x) => x.id)])).toEqual([['Saga', true, ['a']]])
  })

  it('drops groups with no such work', () => {
    expect(filterGroups(groups, 'new')).toEqual([])
    expect(filterGroups(groups, 'finished').map((g) => g.works.map((x) => x.id))).toEqual([['s'], ['b']])
  })
})
