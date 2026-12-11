import { describe, expect, it } from 'vitest'
import { isReadingStatus, launchChoices, READING_STATUS_LABEL, READING_STATUSES, readingAfterUpgrade, shouldAskOnLaunch, statusOnAdd } from './readingStatus'
import type { ReadingStatus, Work } from './types'

const w = (id: string, status: ReadingStatus, createdAt: number, deletedAt?: number): Work => ({
  id, universeId: 'u', title: id, type: 'book', editions: [], status, createdAt, updatedAt: createdAt, deletedAt,
})

describe('statuses', () => {
  it('lists four statuses with labels, Reading first', () => {
    expect(READING_STATUSES).toEqual(['reading', 'paused', 'finished', 'new'])
    expect(READING_STATUSES.map((s) => READING_STATUS_LABEL[s])).toEqual(['Reading', 'Paused', 'Finished', 'New'])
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
