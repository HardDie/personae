import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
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
    const works = await db.works.toArray()
    expect(works).toHaveLength(1)
    expect(works[0]).toMatchObject({ universeId: a.id, type: 'book' })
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
