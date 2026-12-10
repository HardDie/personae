import type { Entry, Work } from './types'

/** Data written before Phase 2 lacks editions and appearances. */
type OldWork = Omit<Work, 'editions'> & { editions?: Work['editions'] }

/** Fields added after v1: Phase 2 (workIds) and Phase 3 (structured fields, tags, quick notes). */
type AddedEntryFields = 'workIds' | 'gender' | 'race' | 'age' | 'occupation' | 'location' | 'status' | 'tags' | 'log'
type OldEntry = Omit<Entry, AddedEntryFields> & Partial<Pick<Entry, AddedEntryFields>>

export function upgradeWork(work: OldWork): Work {
  return { ...work, editions: work.editions ?? [] }
}

/**
 * Fills fields that older data lacks. `updatedAt` is kept.
 * An entry without appearances appears in every live work of its universe (there was only one).
 */
export function upgradeEntry(entry: OldEntry, works: OldWork[]): Entry {
  const workIds =
    entry.workIds ?? works.filter((w) => w.universeId === entry.universeId && !w.deletedAt).map((w) => w.id)
  return {
    ...entry,
    workIds,
    gender: entry.gender ?? 'unknown',
    race: entry.race ?? '',
    age: entry.age ?? '',
    occupation: entry.occupation ?? '',
    location: entry.location ?? '',
    status: entry.status ?? 'unknown',
    tags: entry.tags ?? [],
    log: entry.log ?? [],
  }
}
