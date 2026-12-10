import Dexie, { type EntityTable } from 'dexie'
import type { Entry, Universe, Work } from '../domain/types'

/** Small key-value store for app state, e.g. the last backup time. */
export interface Setting {
  key: string
  value: unknown
}

/** IndexedDB schema. Bump the version and add an upgrade step for every change. */
export class PersonaeDb extends Dexie {
  universes!: EntityTable<Universe, 'id'>
  works!: EntityTable<Work, 'id'>
  entries!: EntityTable<Entry, 'id'>
  settings!: EntityTable<Setting, 'key'>

  constructor(name = 'personae') {
    super(name)
    this.version(1).stores({
      universes: 'id, updatedAt',
      works: 'id, universeId, updatedAt',
      entries: 'id, universeId, updatedAt',
    })
    // v2: settings table. A new table needs no data upgrade.
    this.version(2).stores({
      settings: 'key',
    })
  }
}

export const db = new PersonaeDb()
