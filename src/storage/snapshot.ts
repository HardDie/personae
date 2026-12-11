import Dexie, { type EntityTable } from 'dexie'
import { createSnapshot, needsSnapshot, SNAPSHOT_TABLES, type Snapshot, type SnapshotTables } from '../domain/snapshot'

/**
 * Its own database: a copy must survive whatever happens to `personae`.
 * One row, `latest`; each new copy replaces it. See ADR 019.
 */
export class SnapshotDb extends Dexie {
  snapshots!: EntityTable<Snapshot, 'id'>

  constructor(name = 'personae-snapshots') {
    super(name)
    this.version(1).stores({ snapshots: 'id' })
  }
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

/**
 * Opens the database as it is on disk, with no version: no upgrade runs.
 * Undefined when there is no database yet; the open is aborted so none is made.
 */
function openInstalled(name: string): Promise<IDBDatabase | undefined> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name)
    req.onupgradeneeded = () => req.transaction?.abort()
    req.onsuccess = () => resolve(req.result)
    req.onerror = (event) => {
      if (req.error?.name !== 'AbortError') return reject(req.error)
      event.preventDefault()
      resolve(undefined)
    }
  })
}

/** Every record of the backup tables the old database has. */
async function readTables(idb: IDBDatabase): Promise<SnapshotTables> {
  const names = SNAPSHOT_TABLES.filter((n) => idb.objectStoreNames.contains(n))
  if (names.length === 0) return {}
  const tx = idb.transaction(names, 'readonly')
  const lists = await Promise.all(names.map((n) => request(tx.objectStore(n).getAll())))
  return Object.fromEntries(names.map((n, i) => [n, lists[i]]))
}

/**
 * Before Dexie upgrades `dbName` to `currentVersion`, copies its old records
 * into the snapshot database. Does nothing on a first or a normal launch.
 * Returns true when a copy was taken.
 */
export async function snapshotBeforeUpgrade(
  dbName: string,
  currentVersion: number,
  snapshots: SnapshotDb,
  appVersion: string,
  now = Date.now(),
): Promise<boolean> {
  const idb = await openInstalled(dbName)
  if (!idb) return false
  try {
    // Dexie keeps version × 10 in IndexedDB.
    const installed = idb.version / 10
    if (!needsSnapshot(installed, currentVersion)) return false
    const tables = await readTables(idb)
    await snapshots.snapshots.put(createSnapshot('update', tables, installed, appVersion, now))
    return true
  } finally {
    // An open connection would block Dexie's upgrade.
    idb.close()
  }
}
