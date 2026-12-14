import { moveEditionsToSeries, upgradeEntry, upgradeUniverse, upgradeWork } from './migrate'
import type { Entry, Meta, Relation, Universe, Work } from './types'

export const BACKUP_APP = 'personae'
// v2: works.editions, entries.workIds.
// v3: entries get structured fields, tags, quick notes (log), firstSeen.
// v4: relations.
// v5: universes get cardFields.
// v6: works get a reading status.
// v7: entries get a note per work (workNotes).
// v8: works get an optional year and story number; universes get a work order.
// v9: works get quick notes (log).
// v10: editions move from works to their series; edition names drop their work.
// Older files are upgraded on import.
export const BACKUP_SCHEMA_VERSION = 10

/** The first schema version with a `relations` list. */
const RELATIONS_SINCE = 4

/** The first schema version where works carry a reading status. */
const STATUS_SINCE = 6

export interface BackupData {
  universes: Universe[]
  works: Work[]
  entries: Entry[]
  relations: Relation[]
}

export interface BackupFile extends BackupData {
  app: typeof BACKUP_APP
  schemaVersion: number
  exportedAt: number
}

/** Why a file is not a usable backup; the UI words it. */
export type BackupProblem = 'not-json' | 'not-backup' | 'newer' | 'damaged'

export class BackupError extends Error {
  /** `field`: the damaged list, for `damaged`. */
  constructor(
    readonly problem: BackupProblem,
    readonly field = '',
  ) {
    super(field ? `${problem}: ${field}` : problem)
  }
}

export function createBackup(data: BackupData, now = Date.now()): BackupFile {
  return { app: BACKUP_APP, schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt: now, ...data }
}

/**
 * Saved backups are .json. Shared backups are .txt: Chrome on Android refuses
 * to share .json files ("Permission denied"), but allows plain text.
 * The content is the same JSON in both.
 */
export type BackupFormat = 'json' | 'txt'

export const BACKUP_MIME: Record<BackupFormat, string> = { json: 'application/json', txt: 'text/plain' }

/** personae-backup-2026-12-10.json (local date). */
export function backupFileName(date: Date, format: BackupFormat = 'json'): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `personae-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.${format}`
}

function isMeta(value: unknown): value is Meta {
  const r = value as Meta
  return !!r && typeof r === 'object' && typeof r.id === 'string' && typeof r.updatedAt === 'number'
}

function records<T extends Meta>(value: unknown, field: string): T[] {
  if (!Array.isArray(value) || !value.every(isMeta)) {
    throw new BackupError('damaged', field)
  }
  return value as T[]
}

/** Parses and checks a backup file's text. Throws BackupError with the problem. */
export function parseBackup(text: string): BackupFile {
  let raw: Partial<BackupFile>
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError('not-json')
  }
  if (!raw || raw.app !== BACKUP_APP) {
    throw new BackupError('not-backup')
  }
  if (typeof raw.schemaVersion !== 'number' || raw.schemaVersion > BACKUP_SCHEMA_VERSION) {
    throw new BackupError('newer')
  }
  const upgraded = records<Work>(raw.works, 'works').map(upgradeWork)
  const { universes, works, entries } = moveEditionsToSeries({
    universes: records<Universe>(raw.universes, 'universes').map(upgradeUniverse),
    works: upgraded,
    entries: records<Entry>(raw.entries, 'entries').map((e) => upgradeEntry(e, upgraded)),
  })
  return {
    app: BACKUP_APP,
    schemaVersion: raw.schemaVersion,
    exportedAt: typeof raw.exportedAt === 'number' ? raw.exportedAt : 0,
    universes,
    works,
    entries,
    // Files made before relations existed have none.
    relations: raw.schemaVersion < RELATIONS_SINCE && raw.relations === undefined ? [] : records<Relation>(raw.relations, 'relations'),
  }
}

/**
 * Works in older files had no status; they read as `new`. The import then marks
 * the current work Reading if no live work is Reading (see `readingAfterUpgrade`).
 */
export function madeBeforeStatus(file: BackupFile): boolean {
  return file.schemaVersion < STATUS_SINCE
}

/** Live characters in a backup, for the "N characters" summary. */
export function countLiveEntries(data: BackupData): number {
  return data.entries.filter((e) => !e.deletedAt).length
}
