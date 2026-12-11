import { describe, expect, it } from 'vitest'
import { BACKUP_SCHEMA_VERSION, madeBeforeStatus, parseBackup } from './backup'
import {
  BACKUP_SCHEMA_OF_DB,
  backupSchemaOfDb,
  createSnapshot,
  LATEST_DB_VERSION,
  needsSnapshot,
  snapshotFileName,
  snapshotShown,
  snapshotText,
} from './snapshot'

describe('backupSchemaOfDb', () => {
  it('maps the newest database version to the current backup schema', () => {
    expect(BACKUP_SCHEMA_OF_DB[LATEST_DB_VERSION]).toBe(BACKUP_SCHEMA_VERSION)
  })

  it('maps older versions to older schemas', () => {
    expect(backupSchemaOfDb(1)).toBe(1)
    expect(backupSchemaOfDb(2)).toBe(1)
    expect(backupSchemaOfDb(6)).toBe(5)
  })

  it('reads a Dexie in-between version by its whole part', () => {
    expect(backupSchemaOfDb(6.1)).toBe(5)
  })

  it('knows no future version', () => {
    expect(backupSchemaOfDb(LATEST_DB_VERSION + 1)).toBeUndefined()
  })
})

describe('needsSnapshot', () => {
  it('copies an older database before its upgrade', () => {
    expect(needsSnapshot(6, 7)).toBe(true)
    expect(needsSnapshot(1, 7)).toBe(true)
  })

  it('skips a first launch and a normal launch', () => {
    expect(needsSnapshot(undefined, 7)).toBe(false)
    expect(needsSnapshot(0, 7)).toBe(false)
    expect(needsSnapshot(7, 7)).toBe(false)
  })

  it('skips a newer database: the app refuses to open it anyway', () => {
    expect(needsSnapshot(8, 7)).toBe(false)
  })
})

describe('snapshotText', () => {
  const universe = { id: 'u', name: 'S', createdAt: 1, updatedAt: 1 }
  const work = { id: 'w', universeId: 'u', title: 'Dune', type: 'book', editions: [], createdAt: 1, updatedAt: 1 }
  const entry = { id: 'e', universeId: 'u', kind: 'character', names: [{ value: 'Paul', kind: 'main' }], createdAt: 1, updatedAt: 1 }

  it('reads back as a backup of the old schema, upgraded on import', () => {
    const text = snapshotText({ universes: [universe], works: [work], entries: [entry], relations: [] }, 6, 5)
    const file = parseBackup(text)
    expect(file.schemaVersion).toBe(5)
    expect(file.exportedAt).toBe(5)
    expect(file.works[0].status).toBe('new')
    expect(madeBeforeStatus(file)).toBe(true)
    expect(file.entries.map((e) => e.id)).toEqual(['e'])
  })

  it('fills a table the old database did not have', () => {
    const file = parseBackup(snapshotText({ universes: [universe], works: [work], entries: [] }, 4, 5))
    expect(file.relations).toEqual([])
  })
})

describe('createSnapshot', () => {
  it('holds current data as a current backup before "Replace all"', () => {
    const s = createSnapshot('import', { entries: [] }, LATEST_DB_VERSION, '0.16.0', 1)
    expect(parseBackup(s.text).schemaVersion).toBe(BACKUP_SCHEMA_VERSION)
  })

  it('keeps why, when, from which version and by which app', () => {
    const s = createSnapshot('update', {}, 6, '0.16.0', 42)
    expect(s).toMatchObject({ id: 'latest', reason: 'update', takenAt: 42, fromDbVersion: 6, appVersion: '0.16.0' })
    expect(parseBackup(s.text).entries).toEqual([])
  })
})

describe('snapshotFileName', () => {
  it('names the file by the reason and the local date of the copy', () => {
    const takenAt = new Date(2026, 11, 3, 10).getTime()
    expect(snapshotFileName({ reason: 'update', takenAt })).toBe('personae-before-update-2026-12-03.json')
    expect(snapshotFileName({ reason: 'import', takenAt })).toBe('personae-before-import-2026-12-03.json')
  })
})

describe('snapshotShown', () => {
  const DAY = 24 * 60 * 60 * 1000
  const takenAt = Date.UTC(2026, 11, 1)

  it('shows the copy for 30 days', () => {
    expect(snapshotShown({ takenAt }, takenAt)).toBe(true)
    expect(snapshotShown({ takenAt }, takenAt + 30 * DAY - 1)).toBe(true)
  })

  it('hides it from day 30 on', () => {
    expect(snapshotShown({ takenAt }, takenAt + 30 * DAY)).toBe(false)
    expect(snapshotShown({ takenAt }, takenAt + 365 * DAY)).toBe(false)
  })

  it('shows a copy dated in the future (a wrong clock)', () => {
    expect(snapshotShown({ takenAt }, takenAt - DAY)).toBe(true)
  })
})
