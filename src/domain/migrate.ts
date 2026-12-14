import { DEFAULT_CARD_FIELDS, normalizeCardFields } from './cardFields'
import { normalizeKind } from './kinds'
import { isWorkOrder } from './library'
import { isReadingStatus } from './readingStatus'
import { normalizeWorkNotes } from './workNotes'
import type { Entry, NoteItem, Universe, Work } from './types'

/** Data written before Phase 2 lacks editions; before Phase 6b, reading status; before Phase 18, notes. */
type OldWork = Omit<Work, 'editions' | 'status' | 'year' | 'storyOrder' | 'log'> & {
  editions?: Work['editions']
  status?: unknown
  year?: unknown
  storyOrder?: unknown
  log?: unknown
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

/** Fields added after v1: Phase 2 (workIds), Phase 3 (structured fields, tags, quick notes), Phase 13 (workNotes). */
type AddedEntryFields = 'workIds' | 'workNotes' | 'gender' | 'race' | 'age' | 'occupation' | 'location' | 'status' | 'tags' | 'log'
type OldEntry = Omit<Entry, AddedEntryFields> & Partial<Pick<Entry, Exclude<AddedEntryFields, 'workNotes'>>> & { workNotes?: unknown }

/** Data written before Phase 4b lacks card fields; before Phase 16, the work order. */
type OldUniverse = Omit<Universe, 'cardFields' | 'workOrder'> & { cardFields?: unknown[]; workOrder?: unknown }

/**
 * Fills card fields and the work order. `updatedAt` is kept.
 * Older series get the default card fields and the `release` order.
 */
export function upgradeUniverse(universe: OldUniverse): Universe {
  const fields = Array.isArray(universe.cardFields) ? normalizeCardFields(universe.cardFields) : [...DEFAULT_CARD_FIELDS]
  return { ...universe, cardFields: fields, workOrder: isWorkOrder(universe.workOrder) ? universe.workOrder : 'release' }
}

/**
 * Fills editions, reading status and notes. `updatedAt` is kept.
 * A missing or unknown status becomes `new`; see `readingAfterUpgrade` for the one that reads.
 * Year and story number stay optional; a value that is not a number is dropped.
 * A work without a notes list gets an empty one.
 */
export function upgradeWork(work: OldWork): Work {
  const { year, storyOrder, log, ...rest } = work
  return {
    ...rest,
    editions: work.editions ?? [],
    status: isReadingStatus(work.status) ? work.status : 'new',
    log: Array.isArray(log) ? (log as NoteItem[]) : [],
    ...(finite(year) && { year }),
    ...(finite(storyOrder) && { storyOrder }),
  }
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
    workNotes: normalizeWorkNotes(entry.workNotes),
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
