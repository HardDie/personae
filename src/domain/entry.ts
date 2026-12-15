import { newId } from './ids'
import type { Entry, EntryKind, FirstSeen, Id, Name } from './types'

export function createCharacter(
  universeId: Id,
  name: string,
  now = Date.now(),
  workIds: Id[] = [],
  firstSeen?: FirstSeen,
  editionId?: Id,
): Entry {
  return createEntry('character', universeId, name, now, workIds, firstSeen, editionId)
}

/**
 * A new entry of any kind; every kind has the same fields.
 * With `editionId` (the active edition of the book read) the name is that edition's name too.
 */
export function createEntry(
  kind: EntryKind,
  universeId: Id,
  name: string,
  now = Date.now(),
  workIds: Id[] = [],
  firstSeen?: FirstSeen,
  editionId?: Id,
): Entry {
  const value = name.trim()
  const names: Name[] = [{ value, kind: 'main' }]
  if (editionId) names.push({ value, kind: 'main', editionId })
  return {
    id: newId(),
    universeId,
    kind,
    names,
    workIds,
    workNotes: {},
    summary: '',
    appearance: '',
    notes: '',
    gender: 'unknown',
    race: '',
    age: '',
    occupation: '',
    location: '',
    status: 'unknown',
    tags: [],
    log: [],
    ...(firstSeen && { firstSeen }),
    createdAt: now,
    updatedAt: now,
  }
}

/** First seen in a work at a place; no work means "not set". A blank place is dropped. */
export function makeFirstSeen(workId: Id | undefined, place = ''): FirstSeen | undefined {
  if (!workId) return undefined
  const trimmed = place.trim()
  return trimmed ? { workId, place: trimmed } : { workId }
}

/** The global main name (not tied to an edition). */
export function mainName(entry: Entry): string {
  return entry.names.find((n) => n.kind === 'main' && !n.editionId)?.value ?? entry.names[0]?.value ?? ''
}

/** Global aliases (not tied to an edition). */
export function aliases(entry: Entry): string[] {
  return entry.names.filter((n) => n.kind === 'alias' && !n.editionId).map((n) => n.value)
}

/** Parses "Ned, Lord Stark ,, Eddard" into clean, unique alias values. */
export function parseAliases(text: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of text.split(',')) {
    const value = raw.trim()
    const key = value.toLowerCase()
    if (value && !seen.has(key)) {
      seen.add(key)
      out.push(value)
    }
  }
  return out
}

/** Returns new names with the main name and the alias list replaced. Edition names are kept. */
export function withNames(entry: Entry, main: string, aliasList: string[]): Name[] {
  const scoped = entry.names.filter((n) => n.editionId)
  return [
    { value: main.trim(), kind: 'main' },
    ...aliasList.map((value): Name => ({ value, kind: 'alias' })),
    ...scoped,
  ]
}
