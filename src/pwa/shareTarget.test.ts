import { describe, expect, it } from 'vitest'
import { isShareRequest, keepSharedFile, takeSharedFile, type ShareCache, type ShareCaches } from './shareTarget'

const scope = 'https://example.org/personae/'

function fakeCaches(): ShareCaches & { keys: () => string[] } {
  const stores = new Map<string, Map<string, Response>>()
  return {
    keys: () => [...stores.values()].flatMap((s) => [...s.keys()]),
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map())
      const store = stores.get(name)!
      const cache: ShareCache = {
        put: async (key, response) => void store.set(key, response),
        match: async (key) => store.get(key),
        delete: async (key) => store.delete(key),
      }
      return cache
    },
  }
}

describe('isShareRequest', () => {
  it('matches a POST to the action URL in the scope', () => {
    expect(isShareRequest('POST', 'https://example.org/personae/share-target', scope)).toBe(true)
    expect(isShareRequest('POST', 'https://example.org/personae/share-target?x=1', scope)).toBe(true)
  })

  it('skips other methods and paths', () => {
    expect(isShareRequest('GET', 'https://example.org/personae/share-target', scope)).toBe(false)
    expect(isShareRequest('POST', 'https://example.org/personae/', scope)).toBe(false)
    expect(isShareRequest('POST', 'https://example.org/other/share-target', scope)).toBe(false)
  })
})

describe('shared file', () => {
  it('is kept with its name and taken out once', async () => {
    const caches = fakeCaches()
    await keepSharedFile(caches, scope, new File(['{"app":"personae"}'], 'personae-backup 2026.txt', { type: 'text/plain' }))
    expect(caches.keys()).toEqual(['https://example.org/personae/shared-backup'])

    const file = await takeSharedFile(caches, scope)
    expect(file?.name).toBe('personae-backup 2026.txt')
    expect(file?.type).toBe('text/plain')
    expect(await file?.text()).toBe('{"app":"personae"}')
    expect(await takeSharedFile(caches, scope)).toBeUndefined()
  })

  it('a newer share replaces an older one', async () => {
    const caches = fakeCaches()
    await keepSharedFile(caches, scope, new File(['old'], 'a.json'))
    await keepSharedFile(caches, scope, new File(['new'], 'b.json'))
    expect(await (await takeSharedFile(caches, scope))?.text()).toBe('new')
  })

  it('a share without a file clears an older one', async () => {
    const caches = fakeCaches()
    await keepSharedFile(caches, scope, new File(['old'], 'a.json'))
    await keepSharedFile(caches, scope, undefined)
    expect(await takeSharedFile(caches, scope)).toBeUndefined()
  })

  it('nothing shared: nothing to take', async () => {
    expect(await takeSharedFile(fakeCaches(), scope)).toBeUndefined()
  })
})
