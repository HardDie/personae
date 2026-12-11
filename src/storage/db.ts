import Dexie, { type EntityTable } from 'dexie'
import { upgradeEntry, upgradeUniverse, upgradeWork } from '../domain/migrate'
import type { Entry, Relation, Universe, Work } from '../domain/types'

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
  relations!: EntityTable<Relation, 'id'>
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
    // v3: works get editions, entries get workIds (appearances).
    this.version(3)
      .stores({})
      .upgrade(async (tx) => {
        const works = await tx.table('works').toArray()
        await tx.table('works').toCollection().modify((w, ref) => {
          ref.value = upgradeWork(w)
        })
        await tx.table('entries').toCollection().modify((e, ref) => {
          ref.value = upgradeEntry(e, works)
        })
      })
    // v4: entries get structured fields, tags and quick notes. No new indexes.
    this.version(4)
      .stores({})
      .upgrade(async (tx) => {
        const works = await tx.table('works').toArray()
        await tx.table('entries').toCollection().modify((e, ref) => {
          ref.value = upgradeEntry(e, works)
        })
      })
    // v5: relations between entries. A new table needs no data upgrade.
    // fromId/toId are indexed for the card, merge of duplicates and graphs.
    this.version(5).stores({
      relations: 'id, universeId, fromId, toId, updatedAt',
    })
    // v6: universes get the card fields they show. No new indexes.
    this.version(6)
      .stores({})
      .upgrade(async (tx) => {
        await tx.table('universes').toCollection().modify((u, ref) => {
          ref.value = upgradeUniverse(u)
        })
      })
  }
}

export const db = new PersonaeDb()
