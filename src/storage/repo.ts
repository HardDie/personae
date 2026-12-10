import type { BackupData } from '../domain/backup'
import { DEFAULT_UNIVERSE_ID, DEFAULT_WORK_ID } from '../domain/defaults'
import { mergeRecords } from '../domain/merge'
import type { Entry, Id, Universe } from '../domain/types'
import type { PersonaeDb } from './db'

export interface ImportStats {
  added: number
  updated: number
  unchanged: number
}

export interface DataStats {
  lastChangeAt?: number
  firstCreatedAt?: number
}

/** The only module that reads and writes the database. UI goes through it. */
export function createRepo(db: PersonaeDb) {
  const tables = [db.universes, db.works, db.entries] as const

  return {
    /** Returns the default universe, creating "My library" + "My book" on first run. */
    async ensureDefaultUniverse(now = Date.now()): Promise<Universe> {
      return db.transaction('rw', db.universes, db.works, async () => {
        const live = (await db.universes.toArray()).filter((u) => !u.deletedAt)
        const existing = live.find((u) => u.id === DEFAULT_UNIVERSE_ID) ?? live[0]
        if (existing) return existing
        const universe: Universe = { id: DEFAULT_UNIVERSE_ID, name: 'My library', createdAt: now, updatedAt: now }
        await db.universes.put(universe)
        await db.works.put({
          id: DEFAULT_WORK_ID,
          universeId: universe.id,
          type: 'book',
          title: 'My book',
          createdAt: now,
          updatedAt: now,
        })
        return universe
      })
    },

    async listEntries(universeId: Id): Promise<Entry[]> {
      const all = await db.entries.where('universeId').equals(universeId).toArray()
      return all.filter((e) => !e.deletedAt)
    },

    async getEntry(id: Id): Promise<Entry | undefined> {
      return db.entries.get(id)
    },

    async saveEntry(entry: Entry, now = Date.now()): Promise<Entry> {
      const saved = { ...entry, updatedAt: now }
      await db.entries.put(saved)
      return saved
    },

    async deleteEntry(id: Id, now = Date.now()): Promise<void> {
      await db.entries.update(id, { deletedAt: now, updatedAt: now })
    },

    async restoreEntry(id: Id, now = Date.now()): Promise<void> {
      const entry = await db.entries.get(id)
      if (!entry) return
      const { deletedAt: _, ...rest } = entry
      await db.entries.put({ ...rest, updatedAt: now })
    },

    /** Everything, including soft-deleted records, so deletes travel to other devices. */
    async exportData(): Promise<BackupData> {
      return db.transaction('r', tables, async () => ({
        universes: await db.universes.toArray(),
        works: await db.works.toArray(),
        entries: await db.entries.toArray(),
      }))
    },

    /** Wipes all records and writes the backup's records. */
    async importReplace(data: BackupData): Promise<void> {
      await db.transaction('rw', tables, async () => {
        await Promise.all(tables.map((t) => t.clear()))
        await db.universes.bulkPut(data.universes)
        await db.works.bulkPut(data.works)
        await db.entries.bulkPut(data.entries)
      })
    },

    /** Merges by id; the newer updatedAt wins. Returns totals over all tables. */
    async importMerge(data: BackupData): Promise<ImportStats> {
      return db.transaction('rw', tables, async () => {
        const results = [
          mergeRecords(await db.universes.toArray(), data.universes),
          mergeRecords(await db.works.toArray(), data.works),
          mergeRecords(await db.entries.toArray(), data.entries),
        ] as const
        await db.universes.bulkPut(results[0].toPut)
        await db.works.bulkPut(results[1].toPut)
        await db.entries.bulkPut(results[2].toPut)
        return results.reduce<ImportStats>(
          (sum, r) => ({ added: sum.added + r.added, updated: sum.updated + r.updated, unchanged: sum.unchanged + r.unchanged }),
          { added: 0, updated: 0, unchanged: 0 },
        )
      })
    },

    /** Newest change and oldest record over all entries, for the backup reminder. */
    async dataStats(): Promise<DataStats> {
      const entries = await db.entries.toArray()
      if (entries.length === 0) return {}
      return {
        lastChangeAt: Math.max(...entries.map((e) => e.updatedAt)),
        firstCreatedAt: Math.min(...entries.map((e) => e.createdAt)),
      }
    },

    async getSetting<T>(key: string): Promise<T | undefined> {
      return (await db.settings.get(key))?.value as T | undefined
    },

    async setSetting(key: string, value: unknown): Promise<void> {
      await db.settings.put({ key, value })
    },
  }
}

export type Repo = ReturnType<typeof createRepo>

export const LAST_BACKUP_AT = 'lastBackupAt'
