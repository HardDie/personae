import { describe, expect, it } from 'vitest'
import { upgradeEntry, upgradeWork } from './migrate'

const work = (id: string, universeId: string, deletedAt?: number) =>
  ({ id, universeId, type: 'book' as const, title: id, createdAt: 0, updatedAt: 0, deletedAt })
const entry = { id: 'e', universeId: 'u', kind: 'character' as const, names: [], summary: '', appearance: '', notes: '', createdAt: 0, updatedAt: 0 }

describe('upgradeWork', () => {
  it('adds an empty edition list, keeps existing ones', () => {
    expect(upgradeWork(work('w', 'u')).editions).toEqual([])
    expect(upgradeWork({ ...work('w', 'u'), editions: [{ id: 'x', label: 'X' }] }).editions).toHaveLength(1)
  })
})

describe('upgradeEntry', () => {
  it('links old entries to the live works of their universe', () => {
    const works = [work('a', 'u'), work('b', 'other'), work('c', 'u', 1)]
    expect(upgradeEntry(entry, works).workIds).toEqual(['a'])
  })

  it('keeps entries that already have appearances', () => {
    expect(upgradeEntry({ ...entry, workIds: ['z'] }, []).workIds).toEqual(['z'])
  })
})
