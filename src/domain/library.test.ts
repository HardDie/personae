import { describe, expect, it } from 'vitest'
import { compareWorks, groupLibrary, inSeriesOrder, isWorkOrder, resolveCurrentWork, sortWorks, universeTitle } from './library'
import type { Universe, Work } from './types'

const u = (id: string, name: string, deletedAt?: number): Universe => ({ id, name, cardFields: [], workOrder: 'release', editions: [], createdAt: 0, updatedAt: 0, deletedAt })
const w = (id: string, universeId: string, title: string, createdAt: number, deletedAt?: number): Work => ({
  id, universeId, title, type: 'book', editionIds: [], status: 'new', log: [], createdAt, updatedAt: createdAt, deletedAt,
})

describe('universeTitle', () => {
  it('uses the work title for one work, the series name for more', () => {
    expect(universeTitle(u('u', 'Saga'), [w('a', 'u', 'Book A', 1)])).toBe('Book A')
    expect(universeTitle(u('u', 'Saga'), [w('a', 'u', 'A', 1), w('b', 'u', 'B', 2)])).toBe('Saga')
  })
})

describe('groupLibrary', () => {
  it('groups live works by universe, sorted by title, skipping empty and deleted', () => {
    const universes = [u('s', 'Saga'), u('x', 'Solo'), u('e', 'Empty'), u('d', 'Gone', 1)]
    const works = [w('b2', 's', 'Book 2', 2), w('b1', 's', 'Book 1', 1), w('z', 'x', 'Alone', 1), w('old', 's', 'Old', 0, 5), w('g', 'd', 'G', 1)]
    const groups = groupLibrary(universes, works)
    expect(groups.map((g) => [g.title, g.isSeries, g.works.map((x) => x.id)])).toEqual([
      ['Alone', false, ['z']],
      ['Saga', true, ['b1', 'b2']],
    ])
  })

  it('lists the works of each series in its order', () => {
    const universes = [{ ...u('s', 'Saga'), workOrder: 'story' as const }]
    const works = [{ ...w('b1', 's', 'Book 1', 1), storyOrder: 1 }, { ...w('pre', 's', 'Prequel', 2), storyOrder: 0 }]
    expect(groupLibrary(universes, works)[0].works.map((x) => x.id)).toEqual(['pre', 'b1'])
    expect(groupLibrary([u('s', 'Saga')], works)[0].works.map((x) => x.id)).toEqual(['b1', 'pre'])
  })
})

describe('compareWorks / sortWorks', () => {
  const book = (id: string, createdAt: number, extra: Partial<Work> = {}) => ({ ...w(id, 'u', id, createdAt), ...extra })
  const ids = (works: Work[]) => works.map((x) => x.id)

  it('keeps the order added when no book has a year or number', () => {
    const works = [book('b', 2), book('a', 1), book('c', 3)]
    expect(ids(sortWorks(works, 'release'))).toEqual(['a', 'b', 'c'])
    expect(ids(sortWorks(works, 'story'))).toEqual(['a', 'b', 'c'])
  })

  it('release: by year; books without one after; ties by the order added', () => {
    const works = [book('none', 1), book('late', 2, { year: 2000 }), book('early', 3, { year: 1990 }), book('tie', 4, { year: 1990 }), book('none2', 5)]
    expect(ids(sortWorks(works, 'release'))).toEqual(['early', 'tie', 'late', 'none', 'none2'])
  })

  it('release ignores the story number', () => {
    const works = [book('a', 1, { year: 1996, storyOrder: 2 }), book('b', 2, { year: 2005, storyOrder: 1 })]
    expect(ids(sortWorks(works, 'release'))).toEqual(['a', 'b'])
  })

  it('story: by number; books without one after; ties by year, then the order added', () => {
    const works = [
      book('main', 1, { year: 1996, storyOrder: 1 }),
      book('prequel', 2, { year: 2010, storyOrder: 0 }),
      book('side', 3, { year: 2000, storyOrder: 1.5 }),
      book('unnumbered-new', 4, { year: 2020 }),
      book('unnumbered-old', 5, { year: 1999 }),
      book('unnumbered-bare', 6),
      book('tie-late', 7, { year: 2001, storyOrder: 2 }),
      book('tie-early', 8, { year: 1998, storyOrder: 2 }),
    ]
    expect(ids(sortWorks(works, 'story'))).toEqual([
      'prequel', 'main', 'side', 'tie-early', 'tie-late', 'unnumbered-old', 'unnumbered-new', 'unnumbered-bare',
    ])
  })

  it('handles negative numbers and does not change its input', () => {
    const works = [book('a', 1, { storyOrder: 1 }), book('b', 2, { storyOrder: -1 })]
    expect(ids(sortWorks(works, 'story'))).toEqual(['b', 'a'])
    expect(ids(works)).toEqual(['a', 'b'])
    expect(compareWorks('story')(works[0], works[0])).toBe(0)
  })

  it('knows the orders', () => {
    expect(isWorkOrder('release')).toBe(true)
    expect(isWorkOrder('story')).toBe(true)
    expect(isWorkOrder('alphabet')).toBe(false)
    expect(isWorkOrder(undefined)).toBe(false)
  })
})

describe('inSeriesOrder', () => {
  it('sorts each series by its own order; series follow their oldest work', () => {
    const universes = [{ ...u('s', 'Saga'), workOrder: 'story' as const }, u('r', 'Other')]
    const works = [
      { ...w('s1', 's', 'S1', 1), storyOrder: 2 },
      { ...w('r1', 'r', 'R1', 2), year: 2010 },
      { ...w('s0', 's', 'S0', 3), storyOrder: 1 },
      { ...w('r0', 'r', 'R0', 4), year: 2000 },
    ]
    expect(inSeriesOrder(works, universes).map((x) => x.id)).toEqual(['s0', 's1', 'r0', 'r1'])
  })

  it('uses release order for a series it does not know', () => {
    const works = [{ ...w('b', 'x', 'B', 1), year: 2000 }, { ...w('a', 'x', 'A', 2), year: 1990 }]
    expect(inSeriesOrder(works, []).map((x) => x.id)).toEqual(['a', 'b'])
  })
})

describe('resolveCurrentWork', () => {
  const works = [w('b', 'u', 'B', 2), w('a', 'u', 'A', 1), w('gone', 'u', 'G', 0, 1)]

  it('returns the chosen live work', () => {
    expect(resolveCurrentWork(works, 'b')?.id).toBe('b')
  })

  it('falls back to the oldest live work', () => {
    expect(resolveCurrentWork(works)?.id).toBe('a')
    expect(resolveCurrentWork(works, 'gone')?.id).toBe('a')
    expect(resolveCurrentWork([])).toBeUndefined()
  })
})
