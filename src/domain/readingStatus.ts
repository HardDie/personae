import { resolveCurrentWork } from './library'
import type { Id, ReadingStatus, Work } from './types'

/** Order of the choice on the book's screen. */
export const READING_STATUSES: readonly ReadingStatus[] = ['reading', 'paused', 'finished', 'new']

export const READING_STATUS_LABEL: Record<ReadingStatus, string> = {
  reading: 'Reading',
  paused: 'Paused',
  finished: 'Finished',
  new: 'New',
}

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
