import { DEFAULT_CARD_FIELDS, normalizeCardFields } from './cardFields'
import { normalizeKind } from './kinds'
import type { Entry, Universe, Work } from './types'

/** Data written before Phase 2 lacks editions and appearances. */
type OldWork = Omit<Work, 'editions'> & { editions?: Work['editions'] }

/** Fields added after v1: Phase 2 (workIds) and Phase 3 (structured fields, tags, quick notes). */
type AddedEntryFields = 'workIds' | 'gender' | 'race' | 'age' | 'occupation' | 'location' | 'status' | 'tags' | 'log'
type OldEntry = Omit<Entry, AddedEntryFields> & Partial<Pick<Entry, AddedEntryFields>>

/** Data written before Phase 4b lacks card fields. */
type OldUniverse = Omit<Universe, 'cardFields'> & { cardFields?: unknown[] }

/** Fills card fields: older series get the default set. `updatedAt` is kept. */
export function upgradeUniverse(universe: OldUniverse): Universe {
  const fields = Array.isArray(universe.cardFields) ? normalizeCardFields(universe.cardFields) : [...DEFAULT_CARD_FIELDS]
  return { ...universe, cardFields: fields }
}

export function upgradeWork(work: OldWork): Work {
  return { ...work, editions: work.editions ?? [] }
}

/**
 * Fills fields that older data lacks. `updatedAt` is kept.
 * An entry without appearances appears in every live work of its universe (there was only one).
 * An unknown kind (newer app) becomes `term`.
 */
export function upgradeEntry(entry: OldEntry, works: OldWork[]): Entry {
  const workIds =
    entry.workIds ?? works.filter((w) => w.universeId === entry.universeId && !w.deletedAt).map((w) => w.id)
  return {
    ...entry,
    kind: normalizeKind(entry.kind),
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
