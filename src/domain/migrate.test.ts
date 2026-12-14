import { describe, expect, it } from 'vitest'
import { upgradeEntry, upgradeUniverse, upgradeWork } from './migrate'

const work = (id: string, universeId: string, deletedAt?: number) =>
  ({ id, universeId, type: 'book' as const, title: id, createdAt: 0, updatedAt: 0, deletedAt })
const entry = { id: 'e', universeId: 'u', kind: 'character' as const, names: [], summary: '', appearance: '', notes: '', createdAt: 0, updatedAt: 0 }

describe('upgradeWork', () => {
  it('adds an empty edition list, keeps existing ones', () => {
    expect(upgradeWork(work('w', 'u')).editions).toEqual([])
    expect(upgradeWork({ ...work('w', 'u'), editions: [{ id: 'x', label: 'X' }] }).editions).toHaveLength(1)
  })

  it('gives a work without status `new` and keeps updatedAt', () => {
    expect(upgradeWork({ ...work('w', 'u'), updatedAt: 7 })).toMatchObject({ status: 'new', updatedAt: 7 })
  })

  it('gives old works no year and no story number; keeps numbers, drops other values', () => {
    const up = upgradeWork(work('w', 'u'))
    expect(up).not.toHaveProperty('year')
    expect(up).not.toHaveProperty('storyOrder')
    expect(upgradeWork({ ...work('w', 'u'), year: 1996, storyOrder: 0 })).toMatchObject({ year: 1996, storyOrder: 0 })
    const bad = upgradeWork({ ...work('w', 'u'), year: '1996', storyOrder: null })
    expect(bad).not.toHaveProperty('year')
    expect(bad).not.toHaveProperty('storyOrder')
  })

  it('gives old works an empty notes list; keeps a list, drops anything else', () => {
    expect(upgradeWork({ ...work('w', 'u'), updatedAt: 7 })).toMatchObject({ log: [], updatedAt: 7 })
    const note = { id: 'n', text: 'T', createdAt: 1 }
    expect(upgradeWork({ ...work('w', 'u'), log: [note] }).log).toEqual([note])
    expect(upgradeWork({ ...work('w', 'u'), log: 'x' }).log).toEqual([])
  })

  it('keeps a known status; an unknown one becomes new', () => {
    expect(upgradeWork({ ...work('w', 'u'), status: 'finished' }).status).toBe('finished')
    expect(upgradeWork({ ...work('w', 'u'), status: 'abandoned' }).status).toBe('new')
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

  it('fills Phase 3 fields with empty values and keeps updatedAt', () => {
    const up = upgradeEntry({ ...entry, workIds: ['z'], updatedAt: 9 }, [])
    expect(up).toMatchObject({ gender: 'unknown', race: '', age: '', occupation: '', location: '', status: 'unknown', tags: [], log: [], updatedAt: 9 })
    expect(up).not.toHaveProperty('firstSeen')
  })

  it('gives old entries no notes per work and keeps existing ones', () => {
    expect(upgradeEntry({ ...entry, workIds: ['z'] }, []).workNotes).toEqual({})
    expect(upgradeEntry({ ...entry, workIds: ['z'], workNotes: { z: 'scared girl' } }, []).workNotes).toEqual({ z: 'scared girl' })
  })

  it('keeps known kinds; an unknown kind becomes term', () => {
    expect(upgradeEntry({ ...entry, kind: 'place' }, []).kind).toBe('place')
    expect(upgradeEntry({ ...entry, kind: 'vehicle' as never }, []).kind).toBe('term')
  })

  it('keeps Phase 3 fields that are already set', () => {
    const set = { ...entry, workIds: [], gender: 'female' as const, status: 'dead' as const, race: 'Elf', tags: ['main'] }
    expect(upgradeEntry(set, [])).toMatchObject({ gender: 'female', status: 'dead', race: 'Elf', tags: ['main'] })
  })
})

describe('upgradeUniverse', () => {
  const universe = { id: 'u', name: 'U', createdAt: 0, updatedAt: 5 }

  it('gives old series the default card fields and keeps updatedAt', () => {
    expect(upgradeUniverse(universe)).toMatchObject({ cardFields: ['aliases', 'summary'], updatedAt: 5 })
  })

  it('gives old series the release order and keeps a known one', () => {
    expect(upgradeUniverse(universe)).toMatchObject({ workOrder: 'release', updatedAt: 5 })
    expect(upgradeUniverse({ ...universe, workOrder: 'story' }).workOrder).toBe('story')
    expect(upgradeUniverse({ ...universe, workOrder: 'alphabet' }).workOrder).toBe('release')
  })

  it('keeps chosen fields, even none; drops unknown ones', () => {
    expect(upgradeUniverse({ ...universe, cardFields: [] }).cardFields).toEqual([])
    expect(upgradeUniverse({ ...universe, cardFields: ['tags', 'bogus'] }).cardFields).toEqual(['tags'])
  })
})
