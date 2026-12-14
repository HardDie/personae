import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createCharacter } from '../domain/entry'
import { addNote, editNote } from '../domain/notes'
import { createRelation } from '../domain/relation'
import type { Work } from '../domain/types'
import { createUniverse, createWork } from '../domain/work'
import Dexie from 'dexie'
import { PersonaeDb } from './db'
import { createRepo, type Repo } from './repo'

let db: PersonaeDb
let repo: Repo

beforeEach(() => {
  db = new PersonaeDb(`test-${crypto.randomUUID()}`)
  repo = createRepo(db)
})

const UNIVERSE_ID = 'u-lib'
const WORK_ID = 'w-book'

/** One series with one book, as the reader adds it on first launch. */
async function seed(r: Repo, now = 1): Promise<void> {
  await r.saveUniverse({ ...createUniverse('My library', now), id: UNIVERSE_ID }, now)
  await r.saveWork({ ...createWork(UNIVERSE_ID, 'My book', 'book', now), id: WORK_ID }, now)
}

describe('empty library', () => {
  it('has no reading context until a work is added', async () => {
    expect(await repo.readingContext()).toBeUndefined()
    await seed(repo)
    expect((await repo.readingContext())?.work.id).toBe(WORK_ID)
  })

  it('stays empty after the last work is deleted', async () => {
    await seed(repo)
    await repo.deleteWork(WORK_ID, 2)
    expect(await repo.readingContext()).toBeUndefined()
    expect(await repo.listWorks()).toEqual([])
  })
})

describe('entries', () => {
  it('saves with a fresh updatedAt and lists live entries of a universe', async () => {
    const e = createCharacter('u1', 'Arya', 1)
    const saved = await repo.saveEntry(e, 5)
    expect(saved.updatedAt).toBe(5)
    await repo.saveEntry(createCharacter('u2', 'Other'))
    expect((await repo.listEntries('u1')).map((x) => x.id)).toEqual([e.id])
  })

  it('reads an unknown kind (newer app) as term', async () => {
    const e = { ...createCharacter('u1', 'Iron Throne'), kind: 'vehicle' as never }
    await repo.saveEntry(e)
    expect((await repo.getEntry(e.id))?.kind).toBe('term')
    expect((await repo.listEntries('u1'))[0].kind).toBe('term')
    expect((await repo.listLiveEntries())[0].kind).toBe('term')
  })

  it('soft-deletes and restores', async () => {
    const e = await repo.saveEntry(createCharacter('u1', 'Arya'))
    await repo.deleteEntry(e.id, 7)
    expect(await repo.listEntries('u1')).toEqual([])
    expect((await repo.getEntry(e.id))?.deletedAt).toBe(7)

    await repo.restoreEntry(e.id, 8)
    const restored = await repo.getEntry(e.id)
    expect(restored?.deletedAt).toBeUndefined()
    expect(restored?.updatedAt).toBe(8)
  })
})

describe('backup', () => {
  it('exports everything, including deleted entries', async () => {
    await seed(repo)
    const a = await repo.saveEntry(createCharacter(UNIVERSE_ID, 'Arya'))
    await repo.deleteEntry(a.id)
    const data = await repo.exportData()
    expect(data.universes).toHaveLength(1)
    expect(data.works).toHaveLength(1)
    expect(data.entries.map((e) => e.id)).toEqual([a.id])
  })

  it('merges a backup of the same library from another device', async () => {
    // Device B
    const otherDb = new PersonaeDb(`test-${crypto.randomUUID()}`)
    const other = createRepo(otherDb)
    await seed(other, 1)
    await other.saveEntry(createCharacter(UNIVERSE_ID, 'Bran'))
    const backup = await other.exportData()

    // Device A
    await seed(repo, 2)
    await repo.saveEntry(createCharacter(UNIVERSE_ID, 'Arya'))
    const stats = await repo.importMerge(backup)

    expect(stats).toEqual({ added: 1, updated: 0, unchanged: 2 })
    expect(await db.universes.count()).toBe(1)
    const names = (await repo.listEntries(UNIVERSE_ID)).map((e) => e.names[0].value).sort()
    expect(names).toEqual(['Arya', 'Bran'])
  })

  it('replaces all data', async () => {
    await seed(repo)
    await repo.saveEntry(createCharacter(UNIVERSE_ID, 'Arya'))
    const bran = createCharacter(UNIVERSE_ID, 'Bran')
    await repo.importReplace({ universes: [], works: [], entries: [bran], relations: [] })
    expect(await db.universes.count()).toBe(0)
    expect((await db.entries.toArray()).map((e) => e.id)).toEqual([bran.id])
  })
})

describe('dataStats and settings', () => {
  it('reports newest change and oldest record', async () => {
    expect(await repo.dataStats()).toEqual({})
    await repo.saveEntry(createCharacter('u', 'A', 10), 30)
    await repo.saveEntry(createCharacter('u', 'B', 20), 25)
    expect(await repo.dataStats()).toEqual({ lastChangeAt: 30, firstCreatedAt: 10 })
    await repo.saveRelation(createRelation('u', 'a', 'b', { type: 'friend' }, 12), 40)
    expect(await repo.dataStats()).toEqual({ lastChangeAt: 40, firstCreatedAt: 10 })
  })

  it('stores settings', async () => {
    expect(await repo.getSetting('x')).toBeUndefined()
    await repo.setSetting('x', 5)
    expect(await repo.getSetting<number>('x')).toBe(5)
  })
})

describe('library', () => {
  it('resolves the reading-now work and its series', async () => {
    await seed(repo, 1)
    const book2 = await repo.saveWork(createWork(UNIVERSE_ID, 'Book 2', 'book', 2))
    const other = createUniverse('Other', 3)
    await repo.saveUniverse(other)
    const solo = await repo.saveWork(createWork(other.id, 'Solo', 'book', 3))

    // Default: oldest work
    expect((await repo.readingContext())?.work.id).toBe(WORK_ID)

    await repo.setReadingNow(book2.id)
    const ctx = await repo.readingContext()
    expect(ctx?.work.id).toBe(book2.id)
    expect(ctx?.universe.id).toBe(UNIVERSE_ID)
    expect(ctx?.universeWorks.map((w) => w.id)).toEqual([WORK_ID, book2.id])

    await repo.setReadingNow(solo.id)
    expect((await repo.readingContext())?.universeWorks.map((w) => w.id)).toEqual([solo.id])
  })

  it('deleting one work of a series keeps the characters', async () => {
    await seed(repo, 1)
    const book2 = await repo.saveWork(createWork(UNIVERSE_ID, 'Book 2', 'book', 2))
    await repo.saveEntry(createCharacter(UNIVERSE_ID, 'Arya', 1, [WORK_ID]))
    expect(await repo.deleteWork(book2.id)).toBe(0)
    expect(await repo.listLiveEntries()).toHaveLength(1)
    expect((await repo.listWorks()).map((w) => w.id)).toEqual([WORK_ID])
  })

  it('deleting the last work removes its universe and characters', async () => {
    const u = createUniverse('Solo')
    await repo.saveUniverse(u)
    const w = await repo.saveWork(createWork(u.id, 'Solo', 'book'))
    await repo.saveEntry(createCharacter(u.id, 'A', 1, [w.id]))
    await repo.saveEntry(createCharacter(u.id, 'B', 1, [w.id]))
    expect(await repo.deleteWork(w.id)).toBe(2)
    expect(await repo.listUniverses()).toEqual([])
    expect(await repo.listLiveEntries()).toEqual([])
  })
})

describe('database upgrade to v3', () => {
  it('adds editions to works and appearances to entries', async () => {
    const name = `test-${crypto.randomUUID()}`
    const old = new Dexie(name)
    old.version(2).stores({
      universes: 'id, updatedAt',
      works: 'id, universeId, updatedAt',
      entries: 'id, universeId, updatedAt',
      settings: 'key',
    })
    await old.table('universes').put({ id: 'u', name: 'U', createdAt: 1, updatedAt: 1 })
    await old.table('works').put({ id: 'w', universeId: 'u', type: 'book', title: 'W', createdAt: 1, updatedAt: 1 })
    await old.table('entries').put({ id: 'e', universeId: 'u', kind: 'character', names: [], summary: '', appearance: '', notes: '', createdAt: 1, updatedAt: 1 })
    old.close()

    const upgraded = new PersonaeDb(name)
    expect((await upgraded.works.get('w'))?.editionIds).toEqual([])
    expect((await upgraded.entries.get('e'))?.workIds).toEqual(['w'])
    expect((await upgraded.entries.get('e'))?.updatedAt).toBe(1)
    upgraded.close()
  })
})

describe('database upgrade to v4', () => {
  it('adds Phase 3 fields to v3 entries without touching updatedAt', async () => {
    const name = `test-${crypto.randomUUID()}`
    const old = new Dexie(name)
    old.version(3).stores({
      universes: 'id, updatedAt',
      works: 'id, universeId, updatedAt',
      entries: 'id, universeId, updatedAt',
      settings: 'key',
    })
    await old.table('works').put({ id: 'w', universeId: 'u', type: 'book', title: 'W', editions: [], createdAt: 1, updatedAt: 1 })
    await old.table('entries').put({ id: 'e', universeId: 'u', kind: 'character', names: [], workIds: ['w'], summary: '', appearance: '', notes: 'n', createdAt: 1, updatedAt: 1 })
    old.close()

    const upgraded = new PersonaeDb(name)
    const e = await upgraded.entries.get('e')
    expect(e).toMatchObject({ workIds: ['w'], notes: 'n', gender: 'unknown', status: 'unknown', race: '', tags: [], log: [], updatedAt: 1 })
    upgraded.close()
  })
})

describe('last place', () => {
  it('is remembered per work and trimmed', async () => {
    expect(await repo.getLastPlace('w1')).toBe('')
    await repo.setLastPlace('w1', ' p. 212 ')
    await repo.setLastPlace('w2', 'S2E3')
    expect(await repo.getLastPlace('w1')).toBe('p. 212')
    expect(await repo.getLastPlace('w2')).toBe('S2E3')
  })
})

describe('recently viewed', () => {
  it('keeps the newest first, one item per entry', async () => {
    expect(await repo.listViewed()).toEqual([])
    await repo.markViewed('a', 1)
    await repo.markViewed('b', 2)
    await repo.markViewed('a', 3)
    expect(await repo.listViewed()).toEqual([
      { id: 'a', at: 3 },
      { id: 'b', at: 2 },
    ])
  })
})

describe('list sort', () => {
  it('defaults to name and remembers the choice', async () => {
    expect(await repo.getSort()).toBe('name')
    await repo.setSort('firstSeen')
    expect(await repo.getSort()).toBe('firstSeen')
    await repo.setSetting('listSort', 'garbage')
    expect(await repo.getSort()).toBe('name')
  })
})

describe('device flags', () => {
  it('are off by default and remember the choice', async () => {
    expect(await repo.getFlag('keepAwake')).toBe(false)
    await repo.setFlag('keepAwake', true)
    expect(await repo.getFlag('keepAwake')).toBe(true)
    await repo.setFlag('keepAwake', false)
    expect(await repo.getFlag('keepAwake')).toBe(false)
  })

  it('treat anything but true as off', async () => {
    await repo.setSetting('keepAwake', 'yes')
    expect(await repo.getFlag('keepAwake')).toBe(false)
  })

  it('are not in the backup', async () => {
    await repo.setFlag('keepAwake', true)
    expect(JSON.stringify(await repo.exportData())).not.toContain('keepAwake')
  })
})

describe('addEntries', () => {
  it('saves many entries at once', async () => {
    await repo.addEntries([createCharacter('u1', 'A'), createCharacter('u1', 'B')])
    expect((await repo.listEntries('u1')).length).toBe(2)
  })
})

describe('relations', () => {
  it('saves, lists live ones per universe, soft-deletes and restores', async () => {
    const r = await repo.saveRelation(createRelation('u1', 'a', 'b', { type: 'parent' }, 1), 5)
    expect(r.updatedAt).toBe(5)
    await repo.saveRelation(createRelation('u2', 'c', 'd', { type: 'friend' }))
    expect((await repo.listRelations('u1')).map((x) => x.id)).toEqual([r.id])

    await repo.deleteRelation(r.id, 7)
    expect(await repo.listRelations('u1')).toEqual([])
    await repo.restoreRelation(r.id, 8)
    const restored = (await repo.listRelations('u1'))[0]
    expect(restored.deletedAt).toBeUndefined()
    expect(restored.updatedAt).toBe(8)
  })

  it('keeps relations when a character is deleted, so undo brings them back', async () => {
    const a = await repo.saveEntry(createCharacter('u1', 'A'))
    const b = await repo.saveEntry(createCharacter('u1', 'B'))
    await repo.saveRelation(createRelation('u1', a.id, b.id, { type: 'friend' }))
    await repo.deleteEntry(b.id)
    expect(await repo.listRelations('u1')).toHaveLength(1)
  })

  it('travel in backups: export, merge newest-wins, replace', async () => {
    const r = await repo.saveRelation(createRelation('u1', 'a', 'b', { type: 'friend' }, 1), 1)
    const data = await repo.exportData()
    expect(data.relations.map((x) => x.id)).toEqual([r.id])

    const otherDb = new PersonaeDb(`test-${crypto.randomUUID()}`)
    const other = createRepo(otherDb)
    await other.saveRelation({ ...r, note: 'older' }, 0)
    const added = await other.saveRelation(createRelation('u1', 'a', 'c', { type: 'enemy' }), 2)
    const stats = await other.importMerge(data)
    expect(stats).toEqual({ added: 0, updated: 1, unchanged: 0 })
    expect((await other.listRelations('u1')).map((x) => [x.id, x.note]).sort()).toEqual(
      [[r.id, ''], [added.id, '']].sort(),
    )

    await other.importReplace({ ...data, relations: [] })
    expect(await otherDb.relations.count()).toBe(0)
  })
})

describe('database upgrade to v5', () => {
  it('adds an empty relations table and keeps v4 data', async () => {
    const name = `test-${crypto.randomUUID()}`
    const old = new Dexie(name)
    old.version(4).stores({
      universes: 'id, updatedAt',
      works: 'id, universeId, updatedAt',
      entries: 'id, universeId, updatedAt',
      settings: 'key',
    })
    const arya = createCharacter('u', 'Arya', 1)
    await old.table('entries').put(arya)
    old.close()

    const upgraded = new PersonaeDb(name)
    expect(await upgraded.entries.get(arya.id)).toEqual(arya)
    expect(await upgraded.relations.count()).toBe(0)
    await upgraded.relations.put(createRelation('u', arya.id, 'x', { type: 'friend' }))
    expect(await upgraded.relations.where('toId').equals(arya.id).count()).toBe(1)
    upgraded.close()
  })
})

describe('database upgrade to v6', () => {
  it('gives v5 series the default card fields without touching updatedAt', async () => {
    const name = `test-${crypto.randomUUID()}`
    const old = new Dexie(name)
    old.version(5).stores({
      universes: 'id, updatedAt',
      works: 'id, universeId, updatedAt',
      entries: 'id, universeId, updatedAt',
      settings: 'key',
      relations: 'id, universeId, fromId, toId, updatedAt',
    })
    await old.table('universes').put({ id: 'u', name: 'U', createdAt: 1, updatedAt: 1 })
    old.close()

    const upgraded = new PersonaeDb(name)
    expect(await upgraded.universes.get('u')).toEqual({ id: 'u', name: 'U', cardFields: ['aliases', 'summary'], workOrder: 'release', editions: [], createdAt: 1, updatedAt: 1 })
    upgraded.close()
  })
})

describe('database upgrade to v7', () => {
  async function v6(works: object[], readingNow?: string): Promise<string> {
    const name = `test-${crypto.randomUUID()}`
    const old = new Dexie(name)
    old.version(6).stores({
      universes: 'id, updatedAt',
      works: 'id, universeId, updatedAt',
      entries: 'id, universeId, updatedAt',
      settings: 'key',
      relations: 'id, universeId, fromId, toId, updatedAt',
    })
    await old.table('works').bulkPut(works)
    if (readingNow) await old.table('settings').put({ key: 'readingNowWorkId', value: readingNow })
    old.close()
    return name
  }
  const work = (id: string, createdAt: number, deletedAt?: number) =>
    ({ id, universeId: 'u', type: 'book', title: id, editions: [], createdAt, updatedAt: createdAt, deletedAt })

  it('marks the reading-now work Reading, the rest New, without touching updatedAt', async () => {
    const upgraded = new PersonaeDb(await v6([work('a', 1), work('b', 2), work('c', 3)], 'b'))
    const works = await upgraded.works.orderBy('id').toArray()
    expect(works.map((w) => [w.id, w.status, w.updatedAt])).toEqual([['a', 'new', 1], ['b', 'reading', 2], ['c', 'new', 3]])
    upgraded.close()
  })

  it('without a reading-now setting, the oldest live work reads', async () => {
    const upgraded = new PersonaeDb(await v6([work('gone', 0, 5), work('a', 1), work('b', 2)]))
    expect((await upgraded.works.toArray()).filter((w) => w.status === 'reading').map((w) => w.id)).toEqual(['a'])
    upgraded.close()
  })
})

describe('database upgrade to v9', () => {
  it('gives v8 series the release order; works and updatedAt stay as they were', async () => {
    const name = `test-${crypto.randomUUID()}`
    const old = new Dexie(name)
    old.version(8).stores({
      universes: 'id, updatedAt',
      works: 'id, universeId, updatedAt',
      entries: 'id, universeId, updatedAt',
      settings: 'key',
      relations: 'id, universeId, fromId, toId, updatedAt',
    })
    const book = { id: 'w', universeId: 'u', type: 'book', title: 'W', editions: [], status: 'new', createdAt: 1, updatedAt: 1 }
    await old.table('universes').put({ id: 'u', name: 'U', cardFields: ['tags'], createdAt: 1, updatedAt: 1 })
    await old.table('works').put(book)
    old.close()

    const upgraded = new PersonaeDb(name)
    expect(await upgraded.universes.get('u')).toEqual({ id: 'u', name: 'U', cardFields: ['tags'], workOrder: 'release', editions: [], createdAt: 1, updatedAt: 1 })
    const { editions: _, ...rest } = book
    expect(await upgraded.works.get('w')).toEqual({ ...rest, editionIds: [], log: [] })
    upgraded.close()
  })
})

describe('database upgrade to v10', () => {
  it('gives v9 works an empty notes list; other fields and updatedAt stay', async () => {
    const name = `test-${crypto.randomUUID()}`
    const old = new Dexie(name)
    old.version(9).stores({
      universes: 'id, updatedAt',
      works: 'id, universeId, updatedAt',
      entries: 'id, universeId, updatedAt',
      settings: 'key',
      relations: 'id, universeId, fromId, toId, updatedAt',
    })
    const book = { id: 'w', universeId: 'u', type: 'book', title: 'W', editions: [], status: 'reading', year: 1996, createdAt: 1, updatedAt: 1 }
    await old.table('works').put(book)
    old.close()

    const upgraded = new PersonaeDb(name)
    const { editions: _, ...rest } = book
    expect(await upgraded.works.get('w')).toEqual({ ...rest, editionIds: [], log: [] })
    upgraded.close()
  })
})

describe('notes on a book', () => {
  it('adds and edits notes; other fields of the work stay as stored', async () => {
    await seed(repo)
    await repo.saveWork({ ...(await repo.getWork(WORK_ID))!, year: 1965 }, 2)
    const added = await repo.changeWorkLog(WORK_ID, (log) => addNote(log, 'Map is wrong', 'p. 3', undefined, 5), 6)
    expect(added).toMatchObject({ year: 1965, updatedAt: 6 })
    expect(added!.log).toMatchObject([{ text: 'Map is wrong', place: 'p. 3', createdAt: 5 }])

    const id = added!.log[0].id
    await repo.changeWorkLog(WORK_ID, (log) => editNote(log, id, 'Map is right'), 7)
    expect((await repo.getWork(WORK_ID))!.log.map((n) => n.text)).toEqual(['Map is right'])
    await repo.changeWorkLog(WORK_ID, (log) => editNote(log, id, ' '), 8)
    expect((await repo.getWork(WORK_ID))!.log).toEqual([])
  })

  it('leaves the work untouched when nothing changes or it is missing', async () => {
    await seed(repo)
    const same = await repo.changeWorkLog(WORK_ID, (log) => addNote(log, '  '), 9)
    expect(same!.updatedAt).toBe(1)
    expect(await repo.changeWorkLog('nope', (log) => log)).toBeUndefined()
  })
})

describe('series order', () => {
  it('lists works and the reading context in the order the series chose', async () => {
    await seed(repo, 1)
    await repo.saveWork({ ...(await repo.getWork(WORK_ID))!, year: 1999, storyOrder: 2 })
    const prequel = await repo.saveWork({ ...createWork(UNIVERSE_ID, 'Prequel', 'book', 2), year: 2005, storyOrder: 1 })
    const early = await repo.saveWork({ ...createWork(UNIVERSE_ID, 'Early', 'book', 3), year: 1990 })
    const ids = async () => (await repo.listWorks()).map((w) => w.id)
    const context = async () => (await repo.readingContext())?.universeWorks.map((w) => w.id)

    expect(await ids()).toEqual([early.id, WORK_ID, prequel.id])
    expect(await context()).toEqual([early.id, WORK_ID, prequel.id])

    const universe = (await repo.listUniverses())[0]
    await repo.saveUniverse({ ...universe, workOrder: 'story' })
    expect(await ids()).toEqual([prequel.id, WORK_ID, early.id])
    expect(await context()).toEqual([prequel.id, WORK_ID, early.id])
  })
})

describe('reading status', () => {
  const add = (id: string, createdAt: number, status: Work['status']) =>
    repo.saveWork({ ...createWork(UNIVERSE_ID, id, 'book', createdAt, status), id }, createdAt)

  it('offers Reading works on launch, the current one first', async () => {
    await seed(repo)
    await add('r1', 2, 'reading')
    await add('r2', 3, 'reading')
    await add('done', 4, 'finished')
    await repo.setReadingNow('r2')
    expect((await repo.launchChoices()).map((w) => w.id)).toEqual(['r2', 'r1'])
  })

  it('an old backup without status: the current work reads after import', async () => {
    await seed(repo)
    await add('other', 2, 'new')
    await repo.setReadingNow('other')
    const old = { universes: [], works: [{ ...createWork(UNIVERSE_ID, 'Imported', 'book', 3), id: 'imp' }], entries: [], relations: [] }

    // The device has no Reading work: the current one gets it, updatedAt kept.
    await repo.importMerge(old, true)
    expect((await repo.getWork('other'))).toMatchObject({ status: 'reading', updatedAt: 2 })
    expect((await repo.getWork('imp'))?.status).toBe('new')
  })

  it('an old backup changes nothing when a work is Reading already', async () => {
    await seed(repo)
    await add('r', 2, 'reading')
    await repo.importMerge({ universes: [], works: [{ ...createWork(UNIVERSE_ID, 'X', 'book', 3), id: 'x' }], entries: [], relations: [] }, true)
    expect((await repo.listWorks()).filter((w) => w.status === 'reading').map((w) => w.id)).toEqual(['r'])
  })

  it('replace with an old backup marks the oldest work Reading; a new backup may have none', async () => {
    const works = [{ ...createWork(UNIVERSE_ID, 'A', 'book', 1), id: 'a' }, { ...createWork(UNIVERSE_ID, 'B', 'book', 2), id: 'b' }]
    await repo.importReplace({ universes: [], works, entries: [], relations: [] }, true)
    expect((await repo.listWorks()).map((w) => w.status)).toEqual(['reading', 'new'])
    await repo.importReplace({ universes: [], works, entries: [], relations: [] })
    expect((await repo.listWorks()).map((w) => w.status)).toEqual(['new', 'new'])
  })
})

describe('trash', () => {
  it('lists an entry deleted on its own and restores it', async () => {
    await seed(repo)
    const a = await repo.saveEntry(createCharacter(UNIVERSE_ID, 'Arya'))
    await repo.deleteEntry(a.id, 10)
    const items = await repo.listTrash(20)
    expect(items.map((i) => i.type === 'entry' && i.entry.id)).toEqual([a.id])
    await repo.restoreEntry(a.id, 30)
    expect(await repo.listTrash(40)).toEqual([])
    expect((await repo.listEntries(UNIVERSE_ID)).map((e) => e.id)).toEqual([a.id])
  })

  it('brings a last book back with its series and the entries deleted with it', async () => {
    await seed(repo)
    const early = await repo.saveEntry(createCharacter(UNIVERSE_ID, 'Early'))
    const arya = await repo.saveEntry(createCharacter(UNIVERSE_ID, 'Arya'))
    await repo.deleteEntry(early.id, 5)
    expect(await repo.deleteWork(WORK_ID, 10)).toBe(1)

    const items = await repo.listTrash(20)
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ type: 'work', entryCount: 1 })

    expect(await repo.restoreWork(WORK_ID, 30)).toBe(1)
    expect((await repo.readingContext())?.work.id).toBe(WORK_ID)
    expect((await repo.listEntries(UNIVERSE_ID)).map((e) => e.id)).toEqual([arya.id])
    // The entry deleted earlier on its own stays in Trash.
    expect((await repo.listTrash(40)).map((i) => i.type === 'entry' && i.entry.id)).toEqual([early.id])
  })

  it('restores a book that is not the last one alone', async () => {
    await seed(repo)
    await repo.saveWork({ ...createWork(UNIVERSE_ID, 'Book 2', 'book', 2), id: 'w2' })
    const arya = await repo.saveEntry(createCharacter(UNIVERSE_ID, 'Arya'))
    expect(await repo.deleteWork('w2', 10)).toBe(0)
    expect(await repo.restoreWork('w2', 11)).toBe(0)
    expect((await repo.listWorks()).map((w) => w.id)).toEqual([WORK_ID, 'w2'])
    expect((await repo.listEntries(UNIVERSE_ID)).map((e) => e.id)).toEqual([arya.id])
  })
})

describe('merge entries', () => {
  it('folds one entry into another, moves relations and undoes', async () => {
    await seed(repo)
    const jon = await repo.saveEntry({ ...createCharacter(UNIVERSE_ID, 'Jon'), summary: 'a bastard' }, 1)
    const stranger = await repo.saveEntry({ ...createCharacter(UNIVERSE_ID, 'Stranger'), summary: 'a hooded man' }, 1)
    const arya = await repo.saveEntry(createCharacter(UNIVERSE_ID, 'Arya'), 1)
    const r = await repo.saveRelation(createRelation(UNIVERSE_ID, stranger.id, arya.id, { type: 'sibling' }), 1)
    const between = await repo.saveRelation(createRelation(UNIVERSE_ID, stranger.id, jon.id, { type: 'friend' }), 1)

    const undo = await repo.mergeEntries(jon.id, stranger.id, { summary: 'drop' }, 50)
    const merged = await repo.getEntry(jon.id)
    expect(merged?.summary).toBe('a hooded man')
    expect(merged?.names.map((n) => n.value)).toEqual(['Jon', 'Stranger'])
    expect((await repo.listEntries(UNIVERSE_ID)).map((e) => e.id).sort()).toEqual([arya.id, jon.id].sort())
    expect((await repo.getEntry(stranger.id))?.mergedIntoId).toBe(jon.id)
    expect(await repo.listTrash(60)).toEqual([])
    const live = await repo.listRelations(UNIVERSE_ID)
    expect(live.map((x) => x.id)).toEqual([r.id])
    expect(live[0].toId).toBe(jon.id)

    await repo.undoMerge(undo, 70)
    expect((await repo.getEntry(jon.id))?.summary).toBe('a bastard')
    const back = await repo.getEntry(stranger.id)
    expect(back?.deletedAt).toBeUndefined()
    expect(back?.mergedIntoId).toBeUndefined()
    expect(back?.updatedAt).toBe(70)
    const relations = await repo.listRelations(UNIVERSE_ID)
    expect(relations.map((x) => x.id).sort()).toEqual([r.id, between.id].sort())
    expect(relations.find((x) => x.id === r.id)?.toId).toBe(stranger.id)
  })

  it('refuses entries of different series', async () => {
    const a = await repo.saveEntry(createCharacter('u1', 'A'))
    const b = await repo.saveEntry(createCharacter('u2', 'B'))
    await expect(repo.mergeEntries(a.id, b.id)).rejects.toThrow()
  })
})

describe('database upgrade to v11', () => {
  it('moves editions to the series and names to the series edition; updatedAt stays', async () => {
    const name = `test-${crypto.randomUUID()}`
    const old = new Dexie(name)
    old.version(10).stores({
      universes: 'id, updatedAt',
      works: 'id, universeId, updatedAt',
      entries: 'id, universeId, updatedAt',
      settings: 'key',
      relations: 'id, universeId, fromId, toId, updatedAt',
    })
    const book = (id: string, createdAt: number, editions: { id: string; label: string }[]) =>
      ({ id, universeId: 'u', type: 'book', title: id, editions, activeEditionId: editions.at(-1)?.id, status: 'new', log: [], createdAt, updatedAt: 1 })
    await old.table('universes').put({ id: 'u', name: 'U', cardFields: [], workOrder: 'release', createdAt: 1, updatedAt: 1 })
    await old.table('works').bulkPut([
      book('w1', 1, [{ id: 'r1', label: 'Russian' }]),
      book('w2', 2, [{ id: 'e2', label: 'English' }, { id: 'r2', label: 'Russian' }]),
    ])
    await old.table('entries').put({
      ...createCharacter('u', 'Ned', 1),
      id: 'e',
      names: [
        { value: 'Ned', kind: 'main' },
        { value: 'Нед', kind: 'main', workId: 'w1', editionId: 'r1' },
        { value: 'Эддард', kind: 'main', workId: 'w2', editionId: 'r2' },
      ],
      updatedAt: 1,
    })
    old.close()

    const upgraded = new PersonaeDb(name)
    expect((await upgraded.universes.get('u'))?.editions).toEqual([{ id: 'r1', label: 'Russian' }, { id: 'e2', label: 'English' }])
    const w2 = await upgraded.works.get('w2')
    expect(w2).toMatchObject({ editionIds: ['e2', 'r1'], activeEditionId: 'r1', updatedAt: 1 })
    expect(w2).not.toHaveProperty('editions')
    expect(await upgraded.entries.get('e')).toMatchObject({
      updatedAt: 1,
      names: [{ value: 'Ned', kind: 'main' }, { value: 'Эддард', kind: 'main', editionId: 'r1' }, { value: 'Нед', kind: 'alias' }],
    })
    upgraded.close()
  })
})

describe('merge import of series editions', () => {
  it('keeps editions added on either side', async () => {
    await seed(repo)
    const local = (await repo.listUniverses()).find((u) => u.id === UNIVERSE_ID)!
    await repo.saveUniverse({ ...local, editions: [{ id: 'mine', label: 'Mine' }] }, 5)
    const incoming = { ...local, editions: [{ id: 'theirs', label: 'Theirs' }], updatedAt: 9 }
    await repo.importMerge({ universes: [incoming], works: [], entries: [], relations: [] })
    const merged = (await repo.listUniverses()).find((u) => u.id === UNIVERSE_ID)!
    expect(merged).toMatchObject({ updatedAt: 9, editions: [{ id: 'theirs', label: 'Theirs' }, { id: 'mine', label: 'Mine' }] })
  })
})
