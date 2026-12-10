import { mainName } from './entry'
import type { Entry, Id, Name } from './types'

/** Where a name is shown: a work and, optionally, its active edition. */
export interface NameScope {
  workId?: Id
  editionId?: Id
}

/** The character's name in one edition of a work, if set. */
export function scopedName(entry: Entry, workId: Id, editionId: Id): string | undefined {
  return entry.names.find((n) => n.kind === 'main' && n.workId === workId && n.editionId === editionId)?.value
}

/** Name in the scope's edition if known, else the global main name. */
export function displayName(entry: Entry, scope: NameScope = {}): string {
  if (scope.workId && scope.editionId) {
    const name = scopedName(entry, scope.workId, scope.editionId)
    if (name) return name
  }
  return mainName(entry)
}

/** Every other name of the entry, without duplicates (case-insensitive). */
export function otherNames(entry: Entry, shown: string): string[] {
  const seen = new Set([shown.toLowerCase()])
  const out: string[] = []
  for (const { value } of entry.names) {
    const key = value.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      out.push(value)
    }
  }
  return out
}

/** Sets (or clears, when blank) the name for one edition of a work. */
export function setScopedName(names: Name[], workId: Id, editionId: Id, value: string): Name[] {
  const rest = names.filter((n) => !(n.kind === 'main' && n.workId === workId && n.editionId === editionId))
  const trimmed = value.trim()
  return trimmed ? [...rest, { value: trimmed, kind: 'main', workId, editionId }] : rest
}
