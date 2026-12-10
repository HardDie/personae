import type { Entry, Work } from './types'

/** Data written before Phase 2 lacks editions and appearances. */
type OldWork = Omit<Work, 'editions'> & { editions?: Work['editions'] }
type OldEntry = Omit<Entry, 'workIds'> & { workIds?: Entry['workIds'] }

export function upgradeWork(work: OldWork): Work {
  return { ...work, editions: work.editions ?? [] }
}

/** An old entry appears in every live work of its universe (there was only one). */
export function upgradeEntry(entry: OldEntry, works: OldWork[]): Entry {
  if (entry.workIds) return entry as Entry
  const workIds = works.filter((w) => w.universeId === entry.universeId && !w.deletedAt).map((w) => w.id)
  return { ...entry, workIds }
}
