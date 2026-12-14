import { mainName } from './entry'
import type { Entry, Id, Name, Work } from './types'

/** Where a name is shown: the active edition of the book being read, if any. */
export interface NameScope {
  editionId?: Id
}

/** The scope of a work: its active edition. No work means the global names. */
export function nameScope(work: Work | null | undefined): NameScope {
  return work?.activeEditionId ? { editionId: work.activeEditionId } : {}
}

/** True for a name tied to an edition. */
export function isEditionName(name: Name): boolean {
  return name.editionId !== undefined
}

/** The character's name in one series edition, if set. */
export function scopedName(entry: Entry, editionId: Id): string | undefined {
  return entry.names.find((n) => n.kind === 'main' && n.editionId === editionId)?.value
}

/** Name in the scope's edition if known, else the global main name. */
export function displayName(entry: Entry, scope: NameScope = {}): string {
  if (scope.editionId) {
    const name = scopedName(entry, scope.editionId)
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

/** Sets (or clears, when blank) the name for one series edition. */
export function setScopedName(names: Name[], editionId: Id, value: string): Name[] {
  const rest = names.filter((n) => !(n.kind === 'main' && n.editionId === editionId))
  const trimmed = value.trim()
  return trimmed ? [...rest, { value: trimmed, kind: 'main', editionId }] : rest
}
