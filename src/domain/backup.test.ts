import { describe, expect, it } from 'vitest'
import { BackupError, backupFileName, countLiveEntries, createBackup, parseBackup } from './backup'
import { createCharacter } from './entry'

const data = () => {
  const gone = createCharacter('u', 'Ghost')
  gone.deletedAt = 1
  return { universes: [], works: [], entries: [createCharacter('u', 'Arya'), gone] }
}

describe('createBackup / parseBackup', () => {
  it('round-trips through JSON', () => {
    const backup = createBackup(data(), 42)
    expect(backup).toMatchObject({ app: 'personae', schemaVersion: 1, exportedAt: 42 })
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup)
  })

  it('rejects non-JSON, foreign JSON and newer schema versions', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError)
    expect(() => parseBackup('{"hello":1}')).toThrow('not a Personae backup')
    expect(() => parseBackup(JSON.stringify({ ...createBackup(data()), schemaVersion: 99 }))).toThrow('newer version')
  })

  it('rejects damaged record lists', () => {
    const bad = { ...createBackup(data()), entries: [{ name: 'no id' }] }
    expect(() => parseBackup(JSON.stringify(bad))).toThrow('"entries"')
    const missing = { ...createBackup(data()), works: undefined }
    expect(() => parseBackup(JSON.stringify(missing))).toThrow('"works"')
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
