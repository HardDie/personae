import Dexie, { type EntityTable } from 'dexie'
import type { Entry, Universe, Work } from '../domain/types'

/** IndexedDB schema. Bump the version and add an upgrade step for every change. */
export class PersonaeDb extends Dexie {
  universes!: EntityTable<Universe, 'id'>
  works!: EntityTable<Work, 'id'>
  entries!: EntityTable<Entry, 'id'>

  constructor(name = 'personae') {
    super(name)
    this.version(1).stores({
      universes: 'id, updatedAt',
      works: 'id, universeId, updatedAt',
      entries: 'id, universeId, updatedAt',
    })
  }
}

export const db = new PersonaeDb()
