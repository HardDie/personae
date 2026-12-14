import { describe, expect, it } from 'vitest'
import {
  activeEdition,
  addEdition,
  editionFor,
  inheritEdition,
  joinEditions,
  renameEdition,
  sameLabel,
  seriesEditions,
  setActiveEdition,
  tickEdition,
  universesAfterMerge,
  untickEdition,
  withEdition,
} from './editions'
import type { Universe, Work } from './types'
import { createUniverse, createWork } from './work'

const series = (): Universe => ({ ...createUniverse('Saga', 1), id: 'u' })
const book = (id: string, createdAt = 1, extra: Partial<Work> = {}): Work => ({ ...createWork('u', id, 'book', createdAt), id, ...extra })

describe('sameLabel', () => {
  it('ignores case and spaces around', () => {
    expect(sameLabel(' Russian ', 'russian')).toBe(true)
    expect(sameLabel('Russian', 'Russian 2')).toBe(false)
  })
})

describe('addEdition', () => {
  it('adds a new edition to the series, ticks it and makes the first one active', () => {
    let { universe, work } = addEdition(series(), book('b1'), ' English ')
    expect(universe.editions).toHaveLength(1)
    const english = universe.editions[0]
    expect(english.label).toBe('English')
    expect(work).toMatchObject({ editionIds: [english.id], activeEditionId: english.id })
    ;({ universe, work } = addEdition(universe, work, 'Russian'))
    expect(universe.editions.map((e) => e.label)).toEqual(['English', 'Russian'])
    expect(work.activeEditionId).toBe(english.id)
    expect(activeEdition(work, universe)).toEqual(english)
  })

  it('reuses a series edition with the same label, also a hidden one', () => {
    const first = addEdition(series(), book('b1'), 'Russian')
    const second = addEdition(first.universe, book('b2'), ' russian ')
    expect(second.universe).toBe(first.universe)
    expect(second.work.editionIds).toEqual(first.work.editionIds)
  })

  it('ignores a blank label', () => {
    const u = series()
    const w = book('b1')
    expect(addEdition(u, w, '  ')).toEqual({ universe: u, work: w })
  })
})

describe('tick, untick and active', () => {
  it('unticks for this book only; the first remaining one becomes active', () => {
    let w = tickEdition(tickEdition(book('b1'), 'a'), 'b')
    expect(w).toMatchObject({ editionIds: ['a', 'b'], activeEditionId: 'a' })
    expect(tickEdition(w, 'a')).toBe(w)
    w = untickEdition(w, 'a')
    expect(w).toMatchObject({ editionIds: ['b'], activeEditionId: 'b' })
    w = untickEdition(w, 'b')
    expect(w.editionIds).toEqual([])
    expect(w).not.toHaveProperty('activeEditionId')
    expect(untickEdition(w, 'zzz')).toBe(w)
  })

  it('setActiveEdition ticks an unticked edition', () => {
    const w = setActiveEdition(tickEdition(book('b1'), 'a'), 'b')
    expect(w).toMatchObject({ editionIds: ['a', 'b'], activeEditionId: 'b' })
  })

  it('activeEdition needs a ticked edition the series knows', () => {
    const u = { ...series(), editions: [{ id: 'a', label: 'A' }] }
    expect(activeEdition(book('b1', 1, { editionIds: ['a'], activeEditionId: 'a' }), u)?.label).toBe('A')
    expect(activeEdition(book('b1', 1, { editionIds: [], activeEditionId: 'a' }), u)).toBeUndefined()
    expect(activeEdition(book('b1', 1, { editionIds: ['x'], activeEditionId: 'x' }), u)).toBeUndefined()
    expect(activeEdition(book('b1', 1, { editionIds: ['a'], activeEditionId: 'a' }), null)).toBeUndefined()
  })
})

describe('seriesEditions', () => {
  it('lists editions used by a live book, in series order', () => {
    const u = { ...series(), editions: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }] }
    const works = [
      book('b1', 1, { editionIds: ['c', 'a'] }),
      book('b2', 2, { editionIds: ['b'], deletedAt: 5 }),
      { ...book('b3', 3, { editionIds: ['b'] }), universeId: 'other' },
    ]
    expect(seriesEditions(u, works).map((e) => e.id)).toEqual(['a', 'c'])
  })
})

describe('renameEdition', () => {
  it('renames for the whole series; a blank label changes nothing', () => {
    const u = { ...series(), editions: [{ id: 'a', label: 'A' }] }
    expect(renameEdition(u, 'a', ' Bee ').editions).toEqual([{ id: 'a', label: 'Bee' }])
    expect(renameEdition(u, 'a', ' ')).toBe(u)
  })
})

describe('inheritEdition', () => {
  it('takes the active edition of the most recently added live book', () => {
    const siblings = [
      book('b1', 1, { editionIds: ['a'], activeEditionId: 'a' }),
      book('b2', 2, { editionIds: ['b'], activeEditionId: 'b' }),
      book('b3', 3, { editionIds: ['c'], activeEditionId: 'c', deletedAt: 9 }),
      book('b4', 4),
    ]
    const fresh = book('new', 5)
    expect(inheritEdition(fresh, [...siblings, fresh])).toMatchObject({ editionIds: ['b'], activeEditionId: 'b' })
  })

  it('leaves the book alone when no book has an edition', () => {
    const fresh = book('new', 5)
    expect(inheritEdition(fresh, [book('b1')])).toBe(fresh)
  })
})

describe('universesAfterMerge', () => {
  const a = { id: 'a', label: 'A' }
  const b = { id: 'b', label: 'B' }

  it('keeps editions of the losing copy', () => {
    const local = { ...series(), editions: [a], updatedAt: 1 }
    const incoming = { ...series(), editions: [{ ...b }], updatedAt: 2 }
    expect(universesAfterMerge([local], [incoming], [incoming])).toEqual([{ ...incoming, editions: [b, a] }])
  })

  it('adds incoming editions to a newer local copy, keeping its updatedAt', () => {
    const local = { ...series(), editions: [{ ...a, label: 'A2' }], updatedAt: 3 }
    const incoming = { ...series(), editions: [a, b], updatedAt: 2 }
    expect(universesAfterMerge([local], [incoming], [])).toEqual([{ ...local, editions: [{ id: 'a', label: 'A2' }, b] }])
    expect(universesAfterMerge([local], [{ ...incoming, editions: [a] }], [])).toEqual([])
  })

  it('joinEditions keeps the winner labels', () => {
    expect(joinEditions([{ id: 'a', label: 'New' }], [a, b])).toEqual([{ id: 'a', label: 'New' }, b])
  })
})

describe('editionFor / withEdition', () => {
  it('finds by label or makes a new one; blank gives none', () => {
    const u = { ...series(), editions: [{ id: 'a', label: 'Russian' }] }
    expect(editionFor(u, 'RUSSIAN ')).toEqual({ id: 'a', label: 'Russian' })
    const fresh = editionFor(u, ' French ')!
    expect(fresh.label).toBe('French')
    expect(withEdition(u, fresh).editions).toEqual([...u.editions, fresh])
    expect(withEdition(u, u.editions[0])).toBe(u)
    expect(editionFor(u, ' ')).toBeUndefined()
  })
})
