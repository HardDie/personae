import type { Entry, Id } from './types'
import type { Viewed } from './recent'

export type SortKey = 'name' | 'added' | 'viewed' | 'firstSeen'

export const SORT_KEYS: SortKey[] = ['name', 'added', 'viewed', 'firstSeen']

export const SORT_LABEL: Record<SortKey, string> = {
  name: 'Name',
  added: 'Recently added',
  viewed: 'Recently viewed',
  firstSeen: 'First seen',
}

export function isSortKey(value: unknown): value is SortKey {
  return SORT_KEYS.includes(value as SortKey)
}

/** Numbers in a place, in order: "S2E3" → [2, 3], "p. 212" → [212]. */
export function placeNumbers(place = ''): number[] {
  return (place.match(/\d+/g) ?? []).map(Number)
}

function compareNumbers(a: number[], b: number[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]
  return a.length - b.length
}

export interface SortContext {
  /** Name shown in the list. */
  nameOf: (entry: Entry) => string
  viewed: Viewed[]
  /** Work ids of the series, oldest first. */
  workOrder: Id[]
}

/**
 * Sorted copy. Ties and missing values (never viewed, no first seen) go last,
 * by name.
 */
export function sortEntries(entries: Entry[], key: SortKey, ctx: SortContext): Entry[] {
  const byName = (a: Entry, b: Entry) => ctx.nameOf(a).localeCompare(ctx.nameOf(b))
  const viewedAt = new Map(ctx.viewed.map((v) => [v.id, v.at]))
  const workIndex = (e: Entry) => {
    const i = e.firstSeen ? ctx.workOrder.indexOf(e.firstSeen.workId) : -1
    return i < 0 ? Infinity : i
  }
  const compare: Record<SortKey, (a: Entry, b: Entry) => number> = {
    name: byName,
    added: (a, b) => b.createdAt - a.createdAt || byName(a, b),
    viewed: (a, b) => (viewedAt.get(b.id) ?? -1) - (viewedAt.get(a.id) ?? -1) || byName(a, b),
    firstSeen: (a, b) => {
      const wa = workIndex(a)
      const wb = workIndex(b)
      if (wa !== wb) return wa === Infinity ? 1 : wb === Infinity ? -1 : wa - wb
      const pa = placeNumbers(a.firstSeen?.place)
      const pb = placeNumbers(b.firstSeen?.place)
      if (!pa.length !== !pb.length) return pa.length ? -1 : 1
      return compareNumbers(pa, pb) || byName(a, b)
    },
  }
  return [...entries].sort(compare[key])
}
