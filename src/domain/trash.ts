import type { Entry, Id, Universe, Work } from './types'

/** Deleted things stay listed in Trash this long. Nothing is erased after it. */
export const TRASH_DAYS = 30

const DAY = 24 * 60 * 60 * 1000

/** One row in Trash: a book (with the entries that come back with it) or an entry. */
export type TrashItem =
  | { type: 'work'; work: Work; deletedAt: number; entryCount: number; universe?: Universe }
  | { type: 'entry'; entry: Entry; deletedAt: number; universe?: Universe }

/** Still listed: deleted less than 30 days ago. */
export function inTrash(deletedAt: number | undefined, now: number): deletedAt is number {
  return deletedAt !== undefined && now - deletedAt < TRASH_DAYS * DAY
}

/** Whole days until the row leaves Trash; at least 1 while listed. */
export function daysLeft(deletedAt: number, now: number): number {
  return Math.max(1, Math.ceil((deletedAt + TRASH_DAYS * DAY - now) / DAY))
}

/**
 * Entries deleted in the same cascade as their series: deleting the last book
 * marks the series and its live entries with one `deletedAt`.
 */
export function deletedWithUniverse(universe: Universe | undefined, entries: readonly Entry[]): Entry[] {
  if (!universe?.deletedAt) return []
  return entries.filter((e) => e.universeId === universe.id && e.deletedAt === universe.deletedAt && !e.mergedIntoId)
}

/**
 * Trash rows, newest delete first.
 * Books: every deleted book; the count is what comes back with its series.
 * Entries: deleted on their own in a live series; merged-away entries never show.
 */
export function trashItems(
  universes: readonly Universe[],
  works: readonly Work[],
  entries: readonly Entry[],
  now: number,
): TrashItem[] {
  const byId = new Map(universes.map((u) => [u.id, u]))
  const items: TrashItem[] = []
  for (const work of works) {
    if (!inTrash(work.deletedAt, now)) continue
    const universe = byId.get(work.universeId)
    items.push({ type: 'work', work, deletedAt: work.deletedAt, entryCount: deletedWithUniverse(universe, entries).length, universe })
  }
  for (const entry of entries) {
    if (!inTrash(entry.deletedAt, now) || entry.mergedIntoId) continue
    const universe = byId.get(entry.universeId)
    if (!universe || universe.deletedAt) continue
    items.push({ type: 'entry', entry, deletedAt: entry.deletedAt, universe })
  }
  return items.sort((a, b) => b.deletedAt - a.deletedAt)
}

/** Series named on rows only when more than one series is around. */
export function seriesCount(universes: readonly Universe[], items: readonly TrashItem[]): number {
  const ids = new Set<Id>(universes.filter((u) => !u.deletedAt).map((u) => u.id))
  for (const item of items) if (item.universe) ids.add(item.universe.id)
  return ids.size
}

/**
 * Series name shown on a row, if any. A book alone in its series usually
 * gives the series its own title; repeating it adds nothing.
 */
export function seriesName(item: TrashItem): string | undefined {
  const name = item.universe?.name
  if (!name) return undefined
  if (item.type === 'work' && same(name, item.work.title)) return undefined
  return name
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
