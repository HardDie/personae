import { newId } from '../domain/ids'
import type { Entry, Id, Universe } from '../domain/types'
import type { PersonaeDb } from './db'

/** The only module that reads and writes the database. UI goes through it. */
export function createRepo(db: PersonaeDb) {
  return {
    /** Returns the first universe, creating "My library" + "My book" on first run. */
    async ensureDefaultUniverse(now = Date.now()): Promise<Universe> {
      return db.transaction('rw', db.universes, db.works, async () => {
        const existing = (await db.universes.toArray()).find((u) => !u.deletedAt)
        if (existing) return existing
        const universe: Universe = { id: newId(), name: 'My library', createdAt: now, updatedAt: now }
        await db.universes.add(universe)
        await db.works.add({
          id: newId(),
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
  }
}

export type Repo = ReturnType<typeof createRepo>
