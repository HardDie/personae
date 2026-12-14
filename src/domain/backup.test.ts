import { describe, expect, it } from 'vitest'
import { BackupError, backupFileName, countLiveEntries, createBackup, madeBeforeStatus, parseBackup } from './backup'
import { createCharacter } from './entry'
import { createRelation } from './relation'

const data = () => {
  const gone = createCharacter('u', 'Ghost')
  gone.deletedAt = 1
  const arya = createCharacter('u', 'Arya')
  return { universes: [], works: [], entries: [arya, gone], relations: [createRelation('u', arya.id, gone.id, { type: 'friend' })] }
}

describe('createBackup / parseBackup', () => {
  it('round-trips through JSON', () => {
    const backup = createBackup(data(), 42)
    expect(backup).toMatchObject({ app: 'personae', schemaVersion: 10, exportedAt: 42 })
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup)
  })

  it('rejects non-JSON, foreign JSON and newer schema versions', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError)
    expect(() => parseBackup('{"hello":1}')).toThrow('not-backup')
    expect(() => parseBackup(JSON.stringify({ ...createBackup(data()), schemaVersion: 99 }))).toThrow('newer')
  })

  it('rejects damaged record lists', () => {
    const bad = { ...createBackup(data()), entries: [{ name: 'no id' }] }
    expect(() => parseBackup(JSON.stringify(bad))).toThrow('damaged: entries')
    const missing = { ...createBackup(data()), works: undefined }
    expect(() => parseBackup(JSON.stringify(missing))).toThrow('damaged: works')
    const noRelations = { ...createBackup(data()), relations: undefined }
    expect(() => parseBackup(JSON.stringify(noRelations))).toThrow('damaged: relations')
  })
})

describe('backupFileName', () => {
  it('uses the local date', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 59))).toBe('personae-backup-2026-01-05.json')
    expect(backupFileName(new Date(2026, 0, 5), 'txt')).toBe('personae-backup-2026-01-05.txt')
  })
})

describe('countLiveEntries', () => {
  it('skips deleted entries', () => {
    expect(countLiveEntries(data())).toBe(1)
  })
})

describe('v1 backups', () => {
  it('get editions and appearances on import', () => {
    const v1 = {
      app: 'personae',
      schemaVersion: 1,
      exportedAt: 1,
      universes: [{ id: 'u', name: 'U', createdAt: 1, updatedAt: 1 }],
      works: [{ id: 'w', universeId: 'u', type: 'book', title: 'W', createdAt: 1, updatedAt: 1 }],
      entries: [{ id: 'e', universeId: 'u', kind: 'character', names: [], summary: '', appearance: '', notes: '', createdAt: 1, updatedAt: 1 }],
    }
    const parsed = parseBackup(JSON.stringify(v1))
    expect(parsed.works[0].editionIds).toEqual([])
    expect(parsed.entries[0].workIds).toEqual(['w'])
    expect(parsed.relations).toEqual([])
  })
})

describe('v2 backups', () => {
  it('get Phase 3 fields on import, appearances are kept', () => {
    const v2 = {
      app: 'personae',
      schemaVersion: 2,
      exportedAt: 1,
      universes: [{ id: 'u', name: 'U', createdAt: 1, updatedAt: 1 }],
      works: [{ id: 'w', universeId: 'u', type: 'book', title: 'W', editions: [], createdAt: 1, updatedAt: 1 }],
      entries: [
        { id: 'e', universeId: 'u', kind: 'character', names: [], workIds: [], summary: '', appearance: '', notes: 'n', createdAt: 1, updatedAt: 1 },
      ],
    }
    const [entry] = parseBackup(JSON.stringify(v2)).entries
    expect(entry).toMatchObject({ workIds: [], notes: 'n', status: 'unknown', gender: 'unknown', tags: [], log: [], updatedAt: 1 })
  })
})

describe('v3 backups', () => {
  it('import with no relations', () => {
    const v3 = { ...createBackup(data()), schemaVersion: 3, relations: undefined }
    const parsed = parseBackup(JSON.stringify(v3))
    expect(parsed.relations).toEqual([])
    expect(parsed.entries).toHaveLength(2)
  })
})

describe('v4 backups', () => {
  it('give series the default card fields; v5 files keep theirs', () => {
    const universes = [{ id: 'u', name: 'U', createdAt: 1, updatedAt: 1 }]
    const v4 = { ...createBackup(data()), schemaVersion: 4, universes }
    const [old] = parseBackup(JSON.stringify(v4)).universes
    expect(old).toMatchObject({ cardFields: ['aliases', 'summary'], updatedAt: 1 })
    const v5 = createBackup({ ...data(), universes: [{ ...universes[0], cardFields: ['tags'], workOrder: 'release' as const, editions: [] }] })
    expect(parseBackup(JSON.stringify(v5)).universes[0].cardFields).toEqual(['tags'])
  })
})

describe('v5 backups', () => {
  const works = [{ id: 'w', universeId: 'u', type: 'book', title: 'W', editions: [], createdAt: 1, updatedAt: 1 }]

  it('give works the status New and keep updatedAt; v6 files keep theirs', () => {
    const v5 = { ...createBackup(data()), schemaVersion: 5, works }
    const parsed = parseBackup(JSON.stringify(v5))
    expect(parsed.works[0]).toMatchObject({ status: 'new', updatedAt: 1 })
    expect(madeBeforeStatus(parsed)).toBe(true)
    const v6 = createBackup({ ...data(), works: [{ ...works[0], type: 'book' as const, status: 'finished' as const, log: [], editionIds: [] }] })
    const parsed6 = parseBackup(JSON.stringify(v6))
    expect(parsed6.works[0].status).toBe('finished')
    expect(madeBeforeStatus(parsed6)).toBe(false)
  })
})

describe('notes per book', () => {
  it('travel in v7 files', () => {
    const base = data()
    const file = createBackup({ ...base, entries: [{ ...base.entries[0], workNotes: { w1: 'scared girl' } }, base.entries[1]] })
    expect(parseBackup(JSON.stringify(file)).entries[0].workNotes).toEqual({ w1: 'scared girl' })
  })

  it('are empty for entries of v6 files', () => {
    const base = data()
    const old = base.entries.map(({ workNotes: _, ...e }) => e)
    const v6 = { ...createBackup(base), schemaVersion: 6, entries: old }
    expect(parseBackup(JSON.stringify(v6)).entries.map((e) => e.workNotes)).toEqual([{}, {}])
  })
})

describe('entry kinds', () => {
  it('import as they are; an unknown kind becomes term', () => {
    const base = data()
    const [a, b] = base.entries
    const file = createBackup({ ...base, entries: [{ ...a, kind: 'place' }, { ...b, kind: 'vehicle' as never }] })
    expect(parseBackup(JSON.stringify(file)).entries.map((e) => e.kind)).toEqual(['place', 'term'])
  })
})

describe('year, story order and series order', () => {
  const work = { id: 'w', universeId: 'u', type: 'book' as const, title: 'W', editionIds: [], status: 'new' as const, log: [], createdAt: 1, updatedAt: 1 }
  const universe = { id: 'u', name: 'U', cardFields: [], editions: [], createdAt: 1, updatedAt: 1 }

  it('travel in v8 files', () => {
    const file = createBackup({ ...data(), universes: [{ ...universe, workOrder: 'story' }], works: [{ ...work, year: 1996, storyOrder: 0.5 }] })
    const parsed = parseBackup(JSON.stringify(file))
    expect(parsed.universes[0].workOrder).toBe('story')
    expect(parsed.works[0]).toMatchObject({ year: 1996, storyOrder: 0.5 })
  })

  it('are absent in v7 files: release order, no year, no number', () => {
    const v7 = { ...createBackup(data()), schemaVersion: 7, universes: [universe], works: [work] }
    const parsed = parseBackup(JSON.stringify(v7))
    expect(parsed.universes[0]).toMatchObject({ workOrder: 'release', updatedAt: 1 })
    expect(parsed.works[0]).not.toHaveProperty('year')
    expect(parsed.works[0]).not.toHaveProperty('storyOrder')
  })
})

describe('notes on a book', () => {
  const note = { id: 'n', text: 'The map is wrong', place: 'p. 12', createdAt: 5 }
  const work = { id: 'w', universeId: 'u', type: 'book' as const, title: 'W', editionIds: [], status: 'new' as const, log: [note], createdAt: 1, updatedAt: 1 }

  it('travel in v9 files', () => {
    const file = createBackup({ ...data(), works: [work] })
    expect(parseBackup(JSON.stringify(file)).works[0].log).toEqual([note])
  })

  it('are empty for works of v8 files; updatedAt is kept', () => {
    const { log: _, ...old } = work
    const v8 = { ...createBackup(data()), schemaVersion: 8, works: [old] }
    expect(parseBackup(JSON.stringify(v8)).works[0]).toMatchObject({ log: [], updatedAt: 1 })
  })
})

describe('editions', () => {
  const universe = { id: 'u', name: 'U', cardFields: [], workOrder: 'release' as const, createdAt: 1, updatedAt: 1 }
  const book = (id: string, createdAt: number, editions: { id: string; label: string }[]) =>
    ({ id, universeId: 'u', type: 'book' as const, title: id, editions, activeEditionId: editions[0]?.id, status: 'new' as const, log: [], createdAt, updatedAt: 1 })

  it('move to the series in v9 files; same labels merge, names follow', () => {
    const arya = createCharacter('u', 'Arya')
    arya.names.push(
      { value: 'Арья', kind: 'main', workId: 'w1', editionId: 'r1' } as never,
      { value: 'Арья Старк', kind: 'main', workId: 'w2', editionId: 'r2' } as never,
    )
    const v9 = {
      ...createBackup(data()),
      schemaVersion: 9,
      universes: [universe],
      works: [book('w1', 1, [{ id: 'r1', label: 'Russian' }]), book('w2', 2, [{ id: 'r2', label: 'russian' }])],
      entries: [arya],
    }
    const parsed = parseBackup(JSON.stringify(v9))
    expect(parsed.universes[0].editions).toEqual([{ id: 'r1', label: 'Russian' }])
    expect(parsed.works.map((w) => [w.editionIds, w.activeEditionId])).toEqual([[['r1'], 'r1'], [['r1'], 'r1']])
    expect(parsed.entries[0].names).toEqual([
      { value: 'Arya', kind: 'main' },
      { value: 'Арья Старк', kind: 'main', editionId: 'r1' },
      { value: 'Арья', kind: 'alias' },
    ])
  })

  it('travel in v10 files as they are', () => {
    const { editions: _, ...work } = book('w1', 1, [])
    const file = createBackup({
      ...data(),
      universes: [{ ...universe, editions: [{ id: 'r', label: 'Russian' }] }],
      works: [{ ...work, editionIds: ['r'], activeEditionId: 'r' }],
    })
    const parsed = parseBackup(JSON.stringify(file))
    expect(parsed.universes[0].editions).toEqual([{ id: 'r', label: 'Russian' }])
    expect(parsed.works[0]).toMatchObject({ editionIds: ['r'], activeEditionId: 'r' })
  })
})
