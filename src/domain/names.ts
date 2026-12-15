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

/** Same name, ignoring case and outer spaces. */
function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

/** Replaces the global main name, or adds it first when missing. */
function setGlobalName(names: Name[], value: string): Name[] {
  const i = names.findIndex((n) => n.kind === 'main' && !n.editionId)
  if (i < 0) return [{ value, kind: 'main' }, ...names]
  return names.map((n, j) => (j === i ? { ...n, value } : n))
}

/**
 * Applies an edit of the name at the top of the card (ADR 026).
 * 1. No edition in scope: the global main name changes.
 * 2. Else the edition's name changes; other editions stay.
 * 3. The global name follows when it equals the edition's old name.
 * A blank or unchanged value changes nothing.
 */
export function renameShown(names: Name[], scope: NameScope, value: string): Name[] {
  const next = value.trim()
  const global = names.find((n) => n.kind === 'main' && !n.editionId)?.value ?? ''
  const { editionId } = scope
  const old = editionId ? names.find((n) => n.kind === 'main' && n.editionId === editionId)?.value : undefined
  if (!next || next === (old ?? global)) return names
  if (!editionId) return setGlobalName(names, next)
  const out = setScopedName(names, editionId, next)
  return old !== undefined && sameName(old, global) ? setGlobalName(out, next) : out
}
