import type { Entry, Id, LifeStatus } from './types'

/** Home list filter: each part is optional; set parts combine. */
export interface ListFilter {
  tag?: string
  workId?: Id
  status?: LifeStatus
}

/** Number of filter parts set, for the "Filter · N" label. */
export function activeFilterCount(filter: ListFilter): number {
  return [filter.tag, filter.workId, filter.status].filter(Boolean).length
}

/** Entries matching every set part. Tags compare ignoring case. Status filters characters only. */
export function applyFilter(entries: Entry[], filter: ListFilter): Entry[] {
  const tag = filter.tag?.toLowerCase()
  return entries.filter(
    (e) =>
      (!tag || e.tags.some((t) => t.toLowerCase() === tag)) &&
      (!filter.workId || e.workIds.includes(filter.workId)) &&
      (!filter.status || e.kind !== 'character' || e.status === filter.status),
  )
}
