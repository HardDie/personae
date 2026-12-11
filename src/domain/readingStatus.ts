import { resolveCurrentWork, type LibraryGroup } from './library'
import type { Id, ReadingStatus, Work } from './types'

/** Order of the choice on the book's screen. */
export const READING_STATUSES: readonly ReadingStatus[] = ['reading', 'paused', 'finished', 'new']


export function isReadingStatus(value: unknown): value is ReadingStatus {
  return READING_STATUSES.includes(value as ReadingStatus)
}

/** "I am reading it now" in the add form: checked → reading, unchecked → new. */
export function statusOnAdd(readingNow: boolean): ReadingStatus {
  return readingNow ? 'reading' : 'new'
}

/**
 * Works the launch picker offers: live works marked Reading.
 * The current reading-now work comes first, the rest oldest first.
 */
export function launchChoices(works: Work[], readingNowId?: Id): Work[] {
  const reading = works.filter((w) => !w.deletedAt && w.status === 'reading').sort((a, b) => a.createdAt - b.createdAt)
  const current = resolveCurrentWork(works, readingNowId)
  const first = reading.find((w) => w.id === current?.id)
  return first ? [first, ...reading.filter((w) => w !== first)] : reading
}

/** The picker shows only when there is a real choice: two or more Reading works. */
export function shouldAskOnLaunch(choices: Work[]): boolean {
  return choices.length >= 2
}

/**
 * Data made before reading status: missing statuses become `new` (see
 * migrate.ts), then this picks the work to mark Reading when no live work is
 * Reading. It is the current work on this device. Used by the DB upgrade and
 * by the import of old backups.
 */
export function readingAfterUpgrade(works: Work[], readingNowId?: Id): Work | undefined {
  if (works.some((w) => !w.deletedAt && w.status === 'reading')) return undefined
  return resolveCurrentWork(works, readingNowId)
}

/** The Library chip choice: one status, or every work. */
export type StatusFilter = ReadingStatus | 'all'

export function isStatusFilter(value: unknown): value is StatusFilter {
  return value === 'all' || isReadingStatus(value)
}

/** Live works per status. */
export function countByStatus(works: Work[]): Record<ReadingStatus, number> {
  const counts: Record<ReadingStatus, number> = { reading: 0, paused: 0, finished: 0, new: 0 }
  for (const w of works) if (!w.deletedAt) counts[w.status] += 1
  return counts
}

/**
 * Library chips: none with fewer than two live works. Else "All", then each
 * status that has works, in the book screen's order. The chosen one stays
 * even when empty, so the reader can see it and leave it.
 */
export function statusChips(works: Work[], chosen: StatusFilter): StatusFilter[] {
  if (works.filter((w) => !w.deletedAt).length < 2) return []
  const counts = countByStatus(works)
  return ['all', ...READING_STATUSES.filter((s) => counts[s] > 0 || s === chosen)]
}

/** Library groups holding only works of the status; empty groups drop. A series keeps its heading. */
export function filterGroups(groups: LibraryGroup[], filter: StatusFilter): LibraryGroup[] {
  if (filter === 'all') return groups
  return groups.map((g) => ({ ...g, works: g.works.filter((w) => w.status === filter) })).filter((g) => g.works.length > 0)
}
