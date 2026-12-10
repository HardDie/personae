export type PersistState = 'persisted' | 'not-persisted' | 'unsupported'

/** Asks the browser not to evict our data. Safe to call on every launch. */
export async function requestPersistence(storage: StorageManager | undefined = navigator.storage): Promise<PersistState> {
  if (!storage?.persist || !storage.persisted) return 'unsupported'
  if (await storage.persisted()) return 'persisted'
  return (await storage.persist()) ? 'persisted' : 'not-persisted'
}

/** Current state without asking. */
export async function persistState(storage: StorageManager | undefined = navigator.storage): Promise<PersistState> {
  if (!storage?.persisted) return 'unsupported'
  return (await storage.persisted()) ? 'persisted' : 'not-persisted'
}
