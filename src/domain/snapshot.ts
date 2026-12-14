import { BACKUP_APP, BACKUP_SCHEMA_VERSION } from './backup'
import { DAY } from './reminder'

/**
 * Backup `schemaVersion` that holds the data of each database version.
 * Add a row with every new Dexie version; a test checks the last one.
 */
export const BACKUP_SCHEMA_OF_DB: Readonly<Record<number, number>> = { 1: 1, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8, 10: 9, 11: 10 }

/** The newest database version this table knows. */
export const LATEST_DB_VERSION = Math.max(...Object.keys(BACKUP_SCHEMA_OF_DB).map(Number))

/** Backup schema of a database version; undefined for a version this app does not know. */
export function backupSchemaOfDb(dbVersion: number): number | undefined {
  return BACKUP_SCHEMA_OF_DB[Math.floor(dbVersion)]
}

/**
 * A copy is taken only when an older database is about to be upgraded:
 * not on a first launch (nothing installed), not on a normal launch.
 */
export function needsSnapshot(installed: number | undefined, current: number): boolean {
  return installed !== undefined && installed > 0 && installed < current && backupSchemaOfDb(installed) !== undefined
}

/** The tables a copy holds; the same as a backup file. */
export const SNAPSHOT_TABLES = ['universes', 'works', 'entries', 'relations'] as const

export type SnapshotTables = Partial<Record<(typeof SNAPSHOT_TABLES)[number], unknown[]>>

/** Why the copy was made: a database upgrade, or a "Replace all" import. */
export type SnapshotReason = 'update' | 'import'

/** The one copy kept: the data as it was before the last upgrade or "Replace all". */
export interface Snapshot {
  id: 'latest'
  reason: SnapshotReason
  takenAt: number
  /** Database version the copy was read from. */
  fromDbVersion: number
  /** The app that made the copy. */
  appVersion: string
  /** A backup file of the old data; import upgrades it like any old file. */
  text: string
}

export const SNAPSHOT_ID = 'latest'

/** The old records as backup file text, marked with the backup schema of their database version. */
export function snapshotText(tables: SnapshotTables, dbVersion: number, now: number): string {
  const schemaVersion = backupSchemaOfDb(dbVersion) ?? BACKUP_SCHEMA_VERSION
  const file: Record<string, unknown> = { app: BACKUP_APP, schemaVersion, exportedAt: now }
  for (const name of SNAPSHOT_TABLES) file[name] = tables[name] ?? []
  return JSON.stringify(file)
}

export function createSnapshot(
  reason: SnapshotReason,
  tables: SnapshotTables,
  dbVersion: number,
  appVersion: string,
  now: number,
): Snapshot {
  return { id: SNAPSHOT_ID, reason, takenAt: now, fromDbVersion: dbVersion, appVersion, text: snapshotText(tables, dbVersion, now) }
}

/** personae-before-update-2026-12-11.json or personae-before-import-…; local date of the copy. */
export function snapshotFileName(snapshot: Pick<Snapshot, 'reason' | 'takenAt'>): string {
  const date = new Date(snapshot.takenAt)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `personae-before-${snapshot.reason}-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`
}

/** Settings shows the copy this long after it was made. The copy itself is kept. */
export const SNAPSHOT_DAYS = 30

/** True while Settings offers the copy: made less than 30 days ago. */
export function snapshotShown(snapshot: Pick<Snapshot, 'takenAt'>, now: number): boolean {
  return now - snapshot.takenAt < SNAPSHOT_DAYS * DAY
}
