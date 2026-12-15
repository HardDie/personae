import { createEntry, makeFirstSeen } from './entry'
import { normalize } from './normalize'
import { hasExactMatch } from './search'
import type { Entry, EntryKind, Id } from './types'

export interface BulkPlan {
  /** Names to create, in pasted order. */
  toAdd: string[]
  /** Names that already exist in the series; skipped. */
  existing: string[]
}

/** Leading list markers: "- ", "* ", "• ", "1. ", "2) ". */
const MARKER = /^(?:[-*•]|\d+[.)])\s+/

/** One name per line; blank lines, markers and repeats are dropped. */
export function planBulkAdd(text: string, entries: Entry[]): BulkPlan {
  const plan: BulkPlan = { toAdd: [], existing: [] }
  const seen = new Set<string>()
  for (const line of text.split(/\r?\n/)) {
    const name = line.trim().replace(MARKER, '').trim()
    const key = normalize(name)
    if (!key || seen.has(key)) continue
    seen.add(key)
    if (hasExactMatch(entries, name)) plan.existing.push(name)
    else plan.toAdd.push(name)
  }
  return plan
}

/** New entries for the work being read, first seen at `place`, like a single add; named in `editionId` too. */
export function createMany(
  names: string[],
  universeId: Id,
  workId: Id,
  place = '',
  now = Date.now(),
  kind: EntryKind = 'character',
  editionId?: Id,
): Entry[] {
  return names.map((name) => createEntry(kind, universeId, name, now, [workId], makeFirstSeen(workId, place), editionId))
}
