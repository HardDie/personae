import { describe, expect, it } from 'vitest'
import { persistState, requestPersistence } from './persist'

function storage(persisted: boolean, grant: boolean) {
  return { persisted: async () => persisted, persist: async () => grant } as unknown as StorageManager
}

describe('requestPersistence', () => {
  it('reports unsupported without the API', async () => {
    expect(await requestPersistence({} as StorageManager)).toBe('unsupported')
  })

  it('keeps an existing grant', async () => {
    expect(await requestPersistence(storage(true, false))).toBe('persisted')
  })

  it('asks and reports the answer', async () => {
    expect(await requestPersistence(storage(false, true))).toBe('persisted')
    expect(await requestPersistence(storage(false, false))).toBe('not-persisted')
  })
})

describe('persistState', () => {
  it('reports without asking', async () => {
    expect(await persistState({} as StorageManager)).toBe('unsupported')
    expect(await persistState(storage(true, false))).toBe('persisted')
    expect(await persistState(storage(false, true))).toBe('not-persisted')
  })
})
