import type { Id } from './types'

/** Recently viewed entries, newest first. Device state. */
export interface Viewed {
  id: Id
  at: number
}

export const RECENT_KEEP = 50

/** Puts the entry first with a fresh time; keeps at most `keep` items. */
export function markViewed(list: Viewed[], id: Id, now = Date.now(), keep = RECENT_KEEP): Viewed[] {
  return [{ id, at: now }, ...list.filter((v) => v.id !== id)].slice(0, keep)
}

/** The first `count` viewed ids that are still among `liveIds`. */
export function recentIds(list: Viewed[], liveIds: Set<Id>, count = 5): Id[] {
  return list.filter((v) => liveIds.has(v.id)).slice(0, count).map((v) => v.id)
}
