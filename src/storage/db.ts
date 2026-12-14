import Dexie, { type EntityTable } from 'dexie'
import { moveEditionsToSeries, upgradeEntry, upgradeUniverse, upgradeWork } from '../domain/migrate'
import { readingAfterUpgrade } from '../domain/readingStatus'
import type { Entry, Relation, Universe, Work } from '../domain/types'

/** Small key-value store for app state, e.g. the last backup time. */
export interface Setting {
  key: string
  value: unknown
}

/** Setting key: the work being read on this device. */
export const READING_NOW = 'readingNowWorkId'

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
    // v7: works get a reading status. The work read now on this device becomes
    // `reading`, every other one `new`. No new indexes.
    this.version(7)
      .stores({})
      .upgrade(async (tx) => {
        const works = (await tx.table('works').toArray()).map(upgradeWork)
        const readingNowId = (await tx.table('settings').get(READING_NOW))?.value as string | undefined
        const current = readingAfterUpgrade(works, readingNowId)
        await tx.table('works').bulkPut(works.map((w) => (w.id === current?.id ? { ...w, status: 'reading' } : w)))
      })
    // v8: entries get a note per work, empty at first. No new indexes.
    this.version(8)
      .stores({})
      .upgrade(async (tx) => {
        const works = await tx.table('works').toArray()
        await tx.table('entries').toCollection().modify((e, ref) => {
          ref.value = upgradeEntry(e, works)
        })
      })
    // v9: universes get a work order, `release` at first. Works may get a year
    // and a story number later; old works have neither. No new indexes.
    this.version(9)
      .stores({})
      .upgrade(async (tx) => {
        await tx.table('universes').toCollection().modify((u, ref) => {
          ref.value = upgradeUniverse(u)
        })
      })
    // v10: works get quick notes, empty at first. No new indexes.
    this.version(10)
      .stores({})
      .upgrade(async (tx) => {
        await tx.table('works').toCollection().modify((w, ref) => {
          ref.value = upgradeWork(w)
        })
      })
    // v11: editions move from works to their series; edition names drop their
    // work. Same labels in one series merge (see `moveEditionsToSeries`). No new indexes.
    this.version(11)
      .stores({})
      .upgrade(async (tx) => {
        const moved = moveEditionsToSeries({
          universes: (await tx.table('universes').toArray()).map(upgradeUniverse),
          works: (await tx.table('works').toArray()).map(upgradeWork),
          entries: await tx.table('entries').toArray(),
        })
        await tx.table('universes').bulkPut(moved.universes)
        await tx.table('works').bulkPut(moved.works)
        await tx.table('entries').bulkPut(moved.entries)
      })
  }
}

export const db = new PersonaeDb()
