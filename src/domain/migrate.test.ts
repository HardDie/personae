import { describe, expect, it } from 'vitest'
import { moveEditionsToSeries, upgradeEntry, upgradeUniverse, upgradeWork } from './migrate'
import type { Entry, Name } from './types'

const work = (id: string, universeId: string, deletedAt?: number) =>
  ({ id, universeId, type: 'book' as const, title: id, createdAt: 0, updatedAt: 0, deletedAt })
const entry = { id: 'e', universeId: 'u', kind: 'character' as const, names: [], summary: '', appearance: '', notes: '', createdAt: 0, updatedAt: 0 }

describe('upgradeWork', () => {
  it('adds an empty edition id list, keeps existing ones and an old edition list', () => {
    expect(upgradeWork(work('w', 'u')).editionIds).toEqual([])
    expect(upgradeWork({ ...work('w', 'u'), editionIds: ['x'] }).editionIds).toEqual(['x'])
    expect(upgradeWork({ ...work('w', 'u'), editions: [{ id: 'x', label: 'X' }] })).toHaveProperty('editions')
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

  it('gives old series no editions and keeps a list', () => {
    expect(upgradeUniverse(universe).editions).toEqual([])
    expect(upgradeUniverse({ ...universe, editions: [{ id: 'a', label: 'A' }] }).editions).toEqual([{ id: 'a', label: 'A' }])
  })

  it('keeps chosen fields, even none; drops unknown ones', () => {
    expect(upgradeUniverse({ ...universe, cardFields: [] }).cardFields).toEqual([])
    expect(upgradeUniverse({ ...universe, cardFields: ['tags', 'bogus'] }).cardFields).toEqual(['tags'])
  })
})

describe('moveEditionsToSeries', () => {
  const series = (id: string) => upgradeUniverse({ id, name: id, createdAt: 0, updatedAt: 3 })
  const book = (id: string, universeId: string, createdAt: number, editions: { id: string; label: string }[], activeEditionId?: string) => ({
    ...upgradeWork({ ...work(id, universeId), createdAt, updatedAt: 7 }),
    editions,
    ...(activeEditionId && { activeEditionId }),
  })
  const person = (names: (Name & { workId?: string })[]): Entry =>
    ({ ...upgradeEntry({ ...entry, workIds: [] }, []), names, updatedAt: 9 }) as Entry

  it('merges same labels in a series; other labels and series stay apart', () => {
    const moved = moveEditionsToSeries({
      universes: [series('u'), series('v')],
      works: [
        book('w2', 'u', 2, [{ id: 'r2', label: ' russian ' }, { id: 'f2', label: 'French' }], 'f2'),
        book('w1', 'u', 1, [{ id: 'r1', label: 'Russian' }], 'r1'),
        book('x1', 'v', 1, [{ id: 'rx', label: 'Russian' }], 'rx'),
      ],
      entries: [],
    })
    expect(moved.universes).toEqual([
      { ...series('u'), editions: [{ id: 'r1', label: 'Russian' }, { id: 'f2', label: 'French' }] },
      { ...series('v'), editions: [{ id: 'rx', label: 'Russian' }] },
    ])
    const [w2, w1] = moved.works
    expect(w2).toMatchObject({ editionIds: ['r1', 'f2'], activeEditionId: 'f2', updatedAt: 7 })
    expect(w2).not.toHaveProperty('editions')
    expect(w1).toMatchObject({ editionIds: ['r1'], activeEditionId: 'r1' })
  })

  it('maps the active edition of a merged label and drops a dangling one', () => {
    const moved = moveEditionsToSeries({
      universes: [series('u')],
      works: [book('w1', 'u', 1, [{ id: 'r1', label: 'Russian' }]), book('w2', 'u', 2, [{ id: 'r2', label: 'RUSSIAN' }], 'r2'), book('w3', 'u', 3, [], 'gone')],
      entries: [],
    })
    expect(moved.works[1]).toMatchObject({ editionIds: ['r1'], activeEditionId: 'r1' })
    expect(moved.works[2]).not.toHaveProperty('activeEditionId')
  })

  it('moves names to the series edition; the newest book wins, others become aliases', () => {
    const moved = moveEditionsToSeries({
      universes: [series('u')],
      works: [book('w1', 'u', 1, [{ id: 'r1', label: 'Russian' }]), book('w2', 'u', 2, [{ id: 'r2', label: 'Russian' }]), book('w3', 'u', 3, [{ id: 'r3', label: 'Russian' }])],
      entries: [
        person([
          { value: 'Eddard', kind: 'main' },
          { value: 'Ned', kind: 'alias' },
          { value: 'Нед', kind: 'main', workId: 'w3', editionId: 'r3' },
          { value: 'Эддард', kind: 'main', workId: 'w1', editionId: 'r1' },
          { value: 'Эддард Старк', kind: 'main', workId: 'w2', editionId: 'r2' },
          { value: 'нед', kind: 'main', workId: 'w2', editionId: 'r2' },
        ]),
      ],
    })
    expect(moved.entries[0]).toMatchObject({ updatedAt: 9 })
    expect(moved.entries[0].names).toEqual([
      { value: 'Eddard', kind: 'main' },
      { value: 'Ned', kind: 'alias' },
      { value: 'Нед', kind: 'main', editionId: 'r1' },
      { value: 'Эддард', kind: 'alias' },
      { value: 'Эддард Старк', kind: 'alias' },
    ])
  })

  it('collapses identical names and keeps names of different editions', () => {
    const moved = moveEditionsToSeries({
      universes: [series('u')],
      works: [book('w1', 'u', 1, [{ id: 'r1', label: 'Russian' }, { id: 'f1', label: 'French' }]), book('w2', 'u', 2, [{ id: 'r2', label: 'Russian' }])],
      entries: [
        person([
          { value: 'Eddard', kind: 'main' },
          { value: 'Эддард', kind: 'main', workId: 'w1', editionId: 'r1' },
          { value: 'Эддард', kind: 'main', workId: 'w2', editionId: 'r2' },
          { value: 'Eddard le Grand', kind: 'main', workId: 'w1', editionId: 'f1' },
        ]),
      ],
    })
    expect(moved.entries[0].names).toEqual([
      { value: 'Eddard', kind: 'main' },
      { value: 'Эддард', kind: 'main', editionId: 'r1' },
      { value: 'Eddard le Grand', kind: 'main', editionId: 'f1' },
    ])
  })

  it('changes nothing on data that is already moved', () => {
    const once = moveEditionsToSeries({
      universes: [series('u')],
      works: [book('w1', 'u', 1, [{ id: 'r1', label: 'Russian' }], 'r1')],
      entries: [person([{ value: 'A', kind: 'main' }, { value: 'Б', kind: 'main', workId: 'w1', editionId: 'r1' }])],
    })
    const twice = moveEditionsToSeries(once)
    expect(twice).toEqual(once)
    expect(twice.entries[0]).toBe(once.entries[0])
  })
})
