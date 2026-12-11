import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { parseBackup } from '../domain/backup'
import { LATEST_DB_VERSION } from '../domain/snapshot'
import { PersonaeDb } from './db'
import { createRepo } from './repo'
import { SnapshotDb, snapshotBeforeUpgrade } from './snapshot'

const name = () => `test-${crypto.randomUUID()}`

/** Stores of `personae` at Dexie version 6, as an old app left them. */
const V6_STORES: Record<string, string[]> = {
  universes: ['updatedAt'],
  works: ['universeId', 'updatedAt'],
  entries: ['universeId', 'updatedAt'],
  settings: [],
  relations: ['universeId', 'fromId', 'toId', 'updatedAt'],
}

/** Builds an old database by hand: native version = Dexie version × 10. */
function oldDb(dbName: string, records: Record<string, object[]>): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, 60)
    req.onupgradeneeded = () => {
      for (const [store, indexes] of Object.entries(V6_STORES)) {
        const os = req.result.createObjectStore(store, { keyPath: store === 'settings' ? 'key' : 'id' })
        for (const index of indexes) os.createIndex(index, index)
      }
      for (const [store, rows] of Object.entries(records)) for (const row of rows) req.transaction!.objectStore(store).put(row)
    }
    req.onsuccess = () => {
      req.result.close()
      resolve()
    }
    req.onerror = () => reject(req.error)
  })
}

const universe = { id: 'u', name: 'Dune', cardFields: ['aliases', 'summary'], createdAt: 1, updatedAt: 1 }
const work = { id: 'w', universeId: 'u', title: 'Dune', type: 'book', editions: [], createdAt: 1, updatedAt: 1 }
const entry = {
  id: 'e', universeId: 'u', kind: 'character', names: [{ value: 'Paul', kind: 'main' }], workIds: ['w'],
  summary: '', appearance: '', notes: '', gender: 'unknown', race: '', age: '', occupation: '', location: '',
  status: 'unknown', tags: [], log: [], createdAt: 1, updatedAt: 1,
}

describe('the schema table', () => {
  it('knows the version the app declares', () => {
    expect(new PersonaeDb(name()).verno).toBe(LATEST_DB_VERSION)
  })
})

describe('repo.open', () => {
  it('copies an older database, then upgrades it', async () => {
    const dbName = name()
    await oldDb(dbName, { universes: [universe], works: [work], entries: [entry] })
    const db = new PersonaeDb(dbName)
    const repo = createRepo(db, new SnapshotDb(name()))
    await repo.open('0.16.0', 42)

    const snapshot = await repo.latestSnapshot()
    expect(snapshot).toMatchObject({ takenAt: 42, fromDbVersion: 6, appVersion: '0.16.0' })
    const file = parseBackup(snapshot!.text)
    expect(file.schemaVersion).toBe(5)
    expect(file.entries.map((e) => e.id)).toEqual(['e'])
    // The copy holds the old shape; the database got the upgrade.
    expect(JSON.parse(snapshot!.text).works[0].status).toBeUndefined()
    expect((await db.works.get('w'))?.status).toBe('reading')
    db.close()
  })

  it('takes no copy on a first launch', async () => {
    const db = new PersonaeDb(name())
    const repo = createRepo(db, new SnapshotDb(name()))
    await repo.open('0.16.0')
    expect(await repo.latestSnapshot()).toBeUndefined()
    expect(db.verno).toBe(LATEST_DB_VERSION)
    db.close()
  })

  it('takes no copy on a normal launch', async () => {
    const dbName = name()
    const snapshots = new SnapshotDb(name())
    const first = new PersonaeDb(dbName)
    await createRepo(first, snapshots).open('0.15.0')
    first.close()
    const again = createRepo(new PersonaeDb(dbName), snapshots)
    await again.open('0.16.0')
    expect(await again.latestSnapshot()).toBeUndefined()
  })

  it('keeps the copy when the upgrade fails; the old data stays', async () => {
    const dbName = name()
    const snapshots = new SnapshotDb(name())
    const current = new PersonaeDb(dbName)
    await createRepo(current, snapshots).open('0.15.0')
    await current.works.put({ ...work, status: 'paused' } as never)
    current.close()

    class BrokenDb extends PersonaeDb {
      constructor() {
        super(dbName)
        this.version(LATEST_DB_VERSION + 1).stores({}).upgrade(() => {
          throw new Error('bad upgrade')
        })
      }
    }
    const repo = createRepo(new BrokenDb(), snapshots)
    await expect(repo.open('0.17.0')).rejects.toThrow()
    expect((await repo.latestSnapshot())?.fromDbVersion).toBe(LATEST_DB_VERSION)

    // IndexedDB rolled the upgrade back: the old version and data are intact.
    const old = new PersonaeDb(dbName)
    await old.open()
    expect(old.verno).toBe(LATEST_DB_VERSION)
    expect((await old.works.get('w'))?.status).toBe('paused')
    old.close()
  })
})

describe('snapshotBeforeUpgrade', () => {
  it('makes no database when there is none', async () => {
    const dbName = name()
    expect(await snapshotBeforeUpgrade(dbName, LATEST_DB_VERSION, new SnapshotDb(name()), '0.16.0')).toBe(false)
    expect((await indexedDB.databases()).map((d) => d.name)).not.toContain(dbName)
  })

  it('keeps only the latest copy', async () => {
    const snapshots = new SnapshotDb(name())
    const a = name()
    const b = name()
    await oldDb(a, { entries: [entry] })
    await oldDb(b, {})
    await snapshotBeforeUpgrade(a, LATEST_DB_VERSION, snapshots, '0.16.0', 1)
    await snapshotBeforeUpgrade(b, LATEST_DB_VERSION, snapshots, '0.16.0', 2)
    const all = await snapshots.snapshots.toArray()
    expect(all.map((s) => s.takenAt)).toEqual([2])
    expect(parseBackup(all[0].text).entries).toEqual([])
  })
})

describe('importReplace', () => {
  async function seeded() {
    const db = new PersonaeDb(name())
    const repo = createRepo(db, new SnapshotDb(name()))
    await repo.open('0.16.0')
    await db.universes.put(universe as never)
    await db.works.put({ ...work, status: 'reading' } as never)
    await db.entries.put(entry as never)
    return { db, repo }
  }
  const empty = { universes: [], works: [], entries: [], relations: [] }

  it('keeps the current data as the latest copy before "Replace all"', async () => {
    const { db, repo } = await seeded()
    await repo.importReplace(empty, false, { appVersion: '0.16.0', now: 7 })
    expect(await db.entries.count()).toBe(0)
    const snapshot = await repo.latestSnapshot()
    expect(snapshot).toMatchObject({ reason: 'import', takenAt: 7, fromDbVersion: LATEST_DB_VERSION })

    // Restoring the copy takes no new one: the copy stays for another try.
    await repo.importReplace(parseBackup(snapshot!.text))
    expect((await db.entries.toArray()).map((e) => e.id)).toEqual(['e'])
    expect(await repo.latestSnapshot()).toEqual(snapshot)
    db.close()
  })

  it('takes no copy without being asked: merge and restore', async () => {
    const { db, repo } = await seeded()
    await repo.importMerge(empty)
    await repo.importReplace(empty)
    expect(await repo.latestSnapshot()).toBeUndefined()
    db.close()
  })
})
