import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_UNIVERSE_ID, DEFAULT_WORK_ID } from '../domain/defaults'
import { createCharacter } from '../domain/entry'
import { PersonaeDb } from './db'
import { createRepo, type Repo } from './repo'

let db: PersonaeDb
let repo: Repo

beforeEach(() => {
  db = new PersonaeDb(`test-${crypto.randomUUID()}`)
  repo = createRepo(db)
})

describe('ensureDefaultUniverse', () => {
  it('creates one universe with one book, once', async () => {
    const a = await repo.ensureDefaultUniverse()
    const b = await repo.ensureDefaultUniverse()
    expect(b.id).toBe(a.id)
    expect(await db.universes.count()).toBe(1)
    expect(a.id).toBe(DEFAULT_UNIVERSE_ID)
    const works = await db.works.toArray()
    expect(works).toHaveLength(1)
    expect(works[0]).toMatchObject({ id: DEFAULT_WORK_ID, universeId: a.id, type: 'book' })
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
    await repo.ensureDefaultUniverse()
    const a = await repo.saveEntry(createCharacter(DEFAULT_UNIVERSE_ID, 'Arya'))
    await repo.deleteEntry(a.id)
    const data = await repo.exportData()
    expect(data.universes).toHaveLength(1)
    expect(data.works).toHaveLength(1)
    expect(data.entries.map((e) => e.id)).toEqual([a.id])
  })

  it('merges a backup from another device into the same default library', async () => {
    // Device B
    const otherDb = new PersonaeDb(`test-${crypto.randomUUID()}`)
    const other = createRepo(otherDb)
    await other.ensureDefaultUniverse(1)
    await other.saveEntry(createCharacter(DEFAULT_UNIVERSE_ID, 'Bran'))
    const backup = await other.exportData()

    // Device A
    await repo.ensureDefaultUniverse(2)
    await repo.saveEntry(createCharacter(DEFAULT_UNIVERSE_ID, 'Arya'))
    const stats = await repo.importMerge(backup)

    expect(stats).toEqual({ added: 1, updated: 0, unchanged: 2 })
    expect(await db.universes.count()).toBe(1)
    const names = (await repo.listEntries(DEFAULT_UNIVERSE_ID)).map((e) => e.names[0].value).sort()
    expect(names).toEqual(['Arya', 'Bran'])
  })

  it('replaces all data', async () => {
    await repo.ensureDefaultUniverse()
    await repo.saveEntry(createCharacter(DEFAULT_UNIVERSE_ID, 'Arya'))
    const bran = createCharacter(DEFAULT_UNIVERSE_ID, 'Bran')
    await repo.importReplace({ universes: [], works: [], entries: [bran] })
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
  })

  it('stores settings', async () => {
    expect(await repo.getSetting('x')).toBeUndefined()
    await repo.setSetting('x', 5)
    expect(await repo.getSetting<number>('x')).toBe(5)
  })
})
