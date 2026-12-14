import type { BackupData } from '../domain/backup'
import { combineEntries, foldedEntry, moveRelations, type MergeChoices } from '../domain/combine'
import { normalizeKind } from '../domain/kinds'
import { inSeriesOrder, resolveCurrentWork, sortWorks } from '../domain/library'
import { universesAfterMerge } from '../domain/editions'
import { mergeRecords } from '../domain/merge'
import { launchChoices, readingAfterUpgrade } from '../domain/readingStatus'
import { markViewed, type Viewed } from '../domain/recent'
import { isSortKey, type SortKey } from '../domain/sort'
import { deletedWithUniverse, trashItems, type TrashItem } from '../domain/trash'
import type { Entry, Id, NoteItem, Relation, Universe, Work } from '../domain/types'
import { createSnapshot, type Snapshot } from '../domain/snapshot'
import { READING_NOW, type PersonaeDb } from './db'
import { SnapshotDb, snapshotBeforeUpgrade } from './snapshot'

export interface ImportStats {
  added: number
  updated: number
  unchanged: number
}

/** What the reader is reading now, and the series it belongs to. */
export interface ReadingContext {
  work: Work
  universe: Universe
  /** Live works of the same universe, in the series order. */
  universeWorks: Work[]
}

/** Records as they were before a merge; writing them back undoes it. */
export interface MergeUndo {
  entries: Entry[]
  relations: Relation[]
}

export interface DataStats {
  lastChangeAt?: number
  firstCreatedAt?: number
}

/** An entry as the UI sees it: a kind from a newer app reads as `term`. */
function known(entry: Entry): Entry {
  const kind = normalizeKind(entry.kind)
  return kind === entry.kind ? entry : { ...entry, kind }
}

/** The record without its delete marks. */
function undeleted<T extends { deletedAt?: number; mergedIntoId?: Id }>(record: T): T {
  const { deletedAt: _d, mergedIntoId: _m, ...rest } = record
  return rest as T
}

/** The only module that reads and writes the database. UI goes through it. */
export function createRepo(db: PersonaeDb, snapshots = new SnapshotDb()) {
  const tables = [db.universes, db.works, db.entries, db.relations] as const

  /**
   * After an import of a file made before reading status: if no live work is
   * Reading, the current work becomes Reading. `updatedAt` is kept, as in an upgrade.
   */
  async function settleReading(): Promise<void> {
    const readingNowId = (await db.settings.get(READING_NOW))?.value as Id | undefined
    const work = readingAfterUpgrade(await db.works.toArray(), readingNowId)
    if (work) await db.works.put({ ...work, status: 'reading' })
  }

  /** Everything, including soft-deleted records. */
  function readAll(): Promise<BackupData> {
    return db.transaction('r', tables, async () => ({
      universes: await db.universes.toArray(),
      works: await db.works.toArray(),
      entries: await db.entries.toArray(),
      relations: await db.relations.toArray(),
    }))
  }

  return {
    /**
     * Opens the database. An older one is copied first, then upgraded (ADR 019).
     * Call it before anything else reads the database: Dexie opens on first use.
     */
    async open(appVersion: string, now = Date.now()): Promise<void> {
      if (db.isOpen()) return
      try {
        await snapshotBeforeUpgrade(db.name, db.verno, snapshots, appVersion, now)
      } catch (e) {
        // No copy is no reason to keep the reader out; the upgrade itself is atomic.
        console.warn('Snapshot before upgrade failed', e)
      }
      await db.open()
    },

    /** The copy of the data from before the last database upgrade, if any. */
    async latestSnapshot(): Promise<Snapshot | undefined> {
      return snapshots.snapshots.get('latest')
    },

    async listEntries(universeId: Id): Promise<Entry[]> {
      const all = await db.entries.where('universeId').equals(universeId).toArray()
      return all.filter((e) => !e.deletedAt).map(known)
    },

    /** All live entries of all universes. */
    async listLiveEntries(): Promise<Entry[]> {
      return (await db.entries.toArray()).filter((e) => !e.deletedAt).map(known)
    },

    async listUniverses(): Promise<Universe[]> {
      return (await db.universes.toArray()).filter((u) => !u.deletedAt)
    },

    /** Live works; each series in its own order (release or story). */
    async listWorks(): Promise<Work[]> {
      const works = (await db.works.toArray()).filter((w) => !w.deletedAt)
      return inSeriesOrder(works, await db.universes.toArray())
    },

    async getWork(id: Id): Promise<Work | undefined> {
      return db.works.get(id)
    },

    async saveWork(work: Work, now = Date.now()): Promise<Work> {
      const saved = { ...work, updatedAt: now }
      await db.works.put(saved)
      return saved
    },

    /**
     * Changes a work's quick notes in one step: read, change, write.
     * Other fields stay as stored, so an open book screen loses nothing.
     */
    async changeWorkLog(id: Id, change: (log: NoteItem[]) => NoteItem[], now = Date.now()): Promise<Work | undefined> {
      return db.transaction('rw', db.works, async () => {
        const work = await db.works.get(id)
        if (!work) return undefined
        const log = change(work.log)
        if (log === work.log) return work
        const saved = { ...work, log, updatedAt: now }
        await db.works.put(saved)
        return saved
      })
    },

    async saveUniverse(universe: Universe, now = Date.now()): Promise<Universe> {
      const saved = { ...universe, updatedAt: now }
      await db.universes.put(saved)
      return saved
    },

    /**
     * Soft-deletes a work. The last work of a universe takes the universe and
     * its entries with it. Returns the number of entries deleted.
     */
    async deleteWork(id: Id, now = Date.now()): Promise<number> {
      return db.transaction('rw', tables, async () => {
        const work = await db.works.get(id)
        if (!work) return 0
        await db.works.update(id, { deletedAt: now, updatedAt: now })
        const siblings = (await db.works.where('universeId').equals(work.universeId).toArray()).filter(
          (w) => !w.deletedAt && w.id !== id,
        )
        if (siblings.length > 0) return 0
        await db.universes.update(work.universeId, { deletedAt: now, updatedAt: now })
        const entries = (await db.entries.where('universeId').equals(work.universeId).toArray()).filter((e) => !e.deletedAt)
        await db.entries.bulkPut(entries.map((e) => ({ ...e, deletedAt: now, updatedAt: now })))
        return entries.length
      })
    },

    /**
     * Brings a deleted book back. If its series was deleted too, the series and
     * the entries deleted with it (same `deletedAt`) come back as well.
     * Returns the number of entries restored.
     */
    async restoreWork(id: Id, now = Date.now()): Promise<number> {
      return db.transaction('rw', tables, async () => {
        const work = await db.works.get(id)
        if (!work) return 0
        await db.works.put({ ...undeleted(work), updatedAt: now })
        const universe = await db.universes.get(work.universeId)
        if (!universe?.deletedAt) return 0
        const entries = deletedWithUniverse(universe, await db.entries.where('universeId').equals(universe.id).toArray())
        await db.universes.put({ ...undeleted(universe), updatedAt: now })
        await db.entries.bulkPut(entries.map((e) => ({ ...undeleted(e), updatedAt: now })))
        return entries.length
      })
    },

    /** Trash rows: books and entries deleted in the last 30 days. */
    async listTrash(now = Date.now()): Promise<TrashItem[]> {
      return db.transaction('r', tables, async () => {
        const entries = (await db.entries.toArray()).map(known)
        return trashItems(await db.universes.toArray(), await db.works.toArray(), entries, now)
      })
    },

    /**
     * Folds `dropId` into `keepId` (same series): fields, names, lists, relations.
     * The drop is deleted and marked as merged. Returns what undo needs.
     */
    async mergeEntries(keepId: Id, dropId: Id, choices: MergeChoices = {}, now = Date.now()): Promise<MergeUndo> {
      return db.transaction('rw', tables, async () => {
        const keep = await db.entries.get(keepId)
        const drop = await db.entries.get(dropId)
        if (!keep || !drop || keep.deletedAt || drop.deletedAt || keepId === dropId || keep.universeId !== drop.universeId) {
          throw new Error('These entries cannot be merged.')
        }
        const universe = await db.universes.get(keep.universeId)
        const works = sortWorks(
          (await db.works.where('universeId').equals(keep.universeId).toArray()).filter((w) => !w.deletedAt),
          universe?.workOrder ?? 'release',
        )
        const relations = await db.relations.where('universeId').equals(keep.universeId).toArray()
        const changed = moveRelations(relations, keepId, dropId, now)
        const before = new Map(relations.map((r) => [r.id, r]))
        await db.entries.bulkPut([combineEntries(known(keep), known(drop), works, choices, now), foldedEntry(drop, keepId, now)])
        await db.relations.bulkPut(changed)
        return { entries: [keep, drop], relations: changed.map((r) => before.get(r.id)!) }
      })
    },

    /** Writes the records back as they were before the merge, as a new change. */
    async undoMerge(undo: MergeUndo, now = Date.now()): Promise<void> {
      await db.transaction('rw', tables, async () => {
        await db.entries.bulkPut(undo.entries.map((e) => ({ ...e, updatedAt: now })))
        await db.relations.bulkPut(undo.relations.map((r) => ({ ...r, updatedAt: now })))
      })
    },

    /** Reading works to offer on launch, the current one first. See `launchChoices`. */
    async launchChoices(): Promise<Work[]> {
      const readingNowId = (await db.settings.get(READING_NOW))?.value as Id | undefined
      return launchChoices(await db.works.toArray(), readingNowId)
    },

    async setReadingNow(workId: Id): Promise<void> {
      await db.settings.put({ key: READING_NOW, value: workId })
    },

    /** The work being read and its series. Undefined only when no work exists. */
    async readingContext(): Promise<ReadingContext | undefined> {
      const works = (await db.works.toArray()).filter((w) => !w.deletedAt)
      const readingNowId = (await db.settings.get(READING_NOW))?.value as Id | undefined
      const work = resolveCurrentWork(works, readingNowId)
      if (!work) return undefined
      const universe = await db.universes.get(work.universeId)
      if (!universe) return undefined
      const universeWorks = sortWorks(
        works.filter((w) => w.universeId === universe.id),
        universe.workOrder,
      )
      return { work, universe, universeWorks }
    },

    async getEntry(id: Id): Promise<Entry | undefined> {
      const entry = await db.entries.get(id)
      return entry && known(entry)
    },

    async saveEntry(entry: Entry, now = Date.now()): Promise<Entry> {
      const saved = { ...entry, updatedAt: now }
      await db.entries.put(saved)
      return saved
    },

    /** Saves many new entries at once (bulk add). */
    async addEntries(entries: Entry[]): Promise<void> {
      await db.entries.bulkPut(entries)
    },

    async deleteEntry(id: Id, now = Date.now()): Promise<void> {
      await db.entries.update(id, { deletedAt: now, updatedAt: now })
    },

    async restoreEntry(id: Id, now = Date.now()): Promise<void> {
      const entry = await db.entries.get(id)
      if (!entry) return
      await db.entries.put({ ...undeleted(entry), updatedAt: now })
    },

    /**
     * Live relations of a universe. Relations whose other end is deleted are
     * kept: undoing the delete brings them back. Readers skip them.
     */
    async listRelations(universeId: Id): Promise<Relation[]> {
      return (await db.relations.where('universeId').equals(universeId).toArray()).filter((r) => !r.deletedAt)
    },

    async saveRelation(relation: Relation, now = Date.now()): Promise<Relation> {
      const saved = { ...relation, updatedAt: now }
      await db.relations.put(saved)
      return saved
    },

    async deleteRelation(id: Id, now = Date.now()): Promise<void> {
      await db.relations.update(id, { deletedAt: now, updatedAt: now })
    },

    async restoreRelation(id: Id, now = Date.now()): Promise<void> {
      const relation = await db.relations.get(id)
      if (!relation) return
      const { deletedAt: _, ...rest } = relation
      await db.relations.put({ ...rest, updatedAt: now })
    },

    /** Everything, including soft-deleted records, so deletes travel to other devices. */
    exportData: readAll,

    /**
     * Wipes all records and writes the backup's records.
     * `beforeStatus`: the file predates reading status; see `settleReading`.
     * `copyFirst`: keep the current data as the latest snapshot first (ADR 019).
     * Restoring a snapshot passes none, so the copy being restored is kept.
     */
    async importReplace(data: BackupData, beforeStatus = false, copyFirst?: { appVersion: string; now?: number }): Promise<void> {
      if (copyFirst) {
        // Fails the import when no copy can be made: "Replace all" is never without a way back.
        const current = await readAll()
        await snapshots.snapshots.put(createSnapshot('import', current, db.verno, copyFirst.appVersion, copyFirst.now ?? Date.now()))
      }
      await db.transaction('rw', [...tables, db.settings], async () => {
        await Promise.all(tables.map((t) => t.clear()))
        await db.universes.bulkPut(data.universes)
        await db.works.bulkPut(data.works)
        await db.entries.bulkPut(data.entries)
        await db.relations.bulkPut(data.relations)
        if (beforeStatus) await settleReading()
      })
    },

    /** Merges by id; the newer updatedAt wins. Returns totals over all tables. */
    async importMerge(data: BackupData, beforeStatus = false): Promise<ImportStats> {
      return db.transaction('rw', [...tables, db.settings], async () => {
        const localUniverses = await db.universes.toArray()
        const results = [
          mergeRecords(localUniverses, data.universes),
          mergeRecords(await db.works.toArray(), data.works),
          mergeRecords(await db.entries.toArray(), data.entries),
          mergeRecords(await db.relations.toArray(), data.relations),
        ] as const
        await db.universes.bulkPut(universesAfterMerge(localUniverses, data.universes, results[0].toPut))
        await db.works.bulkPut(results[1].toPut)
        await db.entries.bulkPut(results[2].toPut)
        await db.relations.bulkPut(results[3].toPut)
        if (beforeStatus) await settleReading()
        return results.reduce<ImportStats>(
          (sum, r) => ({ added: sum.added + r.added, updated: sum.updated + r.updated, unchanged: sum.unchanged + r.unchanged }),
          { added: 0, updated: 0, unchanged: 0 },
        )
      })
    },

    /** Newest change and oldest record over entries and relations, for the backup reminder. */
    async dataStats(): Promise<DataStats> {
      const records = [...(await db.entries.toArray()), ...(await db.relations.toArray())]
      if (records.length === 0) return {}
      return {
        lastChangeAt: Math.max(...records.map((r) => r.updatedAt)),
        firstCreatedAt: Math.min(...records.map((r) => r.createdAt)),
      }
    },

    async getSetting<T>(key: string): Promise<T | undefined> {
      return (await db.settings.get(key))?.value as T | undefined
    },

    async setSetting(key: string, value: unknown): Promise<void> {
      await db.settings.put({ key, value })
    },

    /** The last page/chapter typed while reading a work; device state. */
    async getLastPlace(workId: Id): Promise<string> {
      return ((await db.settings.get(lastPlaceKey(workId)))?.value as string | undefined) ?? ''
    },

    async setLastPlace(workId: Id, place: string): Promise<void> {
      await db.settings.put({ key: lastPlaceKey(workId), value: place.trim() })
    },

    /** Recently viewed entries, newest first; device state. */
    async listViewed(): Promise<Viewed[]> {
      return ((await db.settings.get(RECENTLY_VIEWED))?.value as Viewed[] | undefined) ?? []
    },

    async markViewed(id: Id, now = Date.now()): Promise<void> {
      await db.transaction('rw', db.settings, async () => {
        const list = ((await db.settings.get(RECENTLY_VIEWED))?.value as Viewed[] | undefined) ?? []
        await db.settings.put({ key: RECENTLY_VIEWED, value: markViewed(list, id, now) })
      })
    },

    /** The list sort chosen on this device; name by default. */
    async getSort(): Promise<SortKey> {
      const value = (await db.settings.get(LIST_SORT))?.value
      return isSortKey(value) ? value : 'name'
    },

    async setSort(key: SortKey): Promise<void> {
      await db.settings.put({ key: LIST_SORT, value: key })
    },

    /** A device on/off switch, such as keep-awake; off unless set to true. */
    async getFlag(key: DeviceFlag): Promise<boolean> {
      return (await db.settings.get(key))?.value === true
    },

    async setFlag(key: DeviceFlag, on: boolean): Promise<void> {
      await db.settings.put({ key, value: on })
    },
  }
}

export type Repo = ReturnType<typeof createRepo>

export const LAST_BACKUP_AT = 'lastBackupAt'
export { READING_NOW }
export const RECENTLY_VIEWED = 'recentlyViewed'
export const LIST_SORT = 'listSort'
/** Hold a screen wake lock while the app is visible. */
export const KEEP_AWAKE = 'keepAwake'
export type DeviceFlag = typeof KEEP_AWAKE

/** Setting key for the last page/chapter typed while reading a work. */
export const lastPlaceKey = (workId: Id) => `lastPlace:${workId}`
