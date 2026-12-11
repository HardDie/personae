import { describe, expect, it } from 'vitest'
import { groupLibrary, resolveCurrentWork, universeTitle } from './library'
import type { Universe, Work } from './types'

const u = (id: string, name: string, deletedAt?: number): Universe => ({ id, name, cardFields: [], createdAt: 0, updatedAt: 0, deletedAt })
const w = (id: string, universeId: string, title: string, createdAt: number, deletedAt?: number): Work => ({
  id, universeId, title, type: 'book', editions: [], status: 'new', createdAt, updatedAt: createdAt, deletedAt,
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
