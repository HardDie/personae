// Merging duplicates: one entry (the "drop") is folded into another (the "keep").
import { otherEnd, roleOf, sameRole } from './relation'
import type { Entry, FirstSeen, Id, Name, NoteItem, Relation, Work } from './types'

/** Single-value fields where both entries may hold different values. */
export type MergeField =
  | 'summary'
  | 'appearance'
  | 'notes'
  | 'gender'
  | 'status'
  | 'race'
  | 'age'
  | 'occupation'
  | 'location'

export const MERGE_FIELDS: readonly MergeField[] = [
  'summary',
  'gender',
  'status',
  'race',
  'age',
  'occupation',
  'location',
  'appearance',
  'notes',
]

/** Long text fields can also keep both values, joined. */
export const JOINABLE_FIELDS: readonly MergeField[] = ['appearance', 'notes']

export const MERGE_FIELD_LABEL: Record<MergeField, string> = {
  summary: 'Who is it',
  appearance: 'Appearance',
  notes: 'Notes',
  gender: 'Gender',
  status: 'Status',
  race: 'Race',
  age: 'Age',
  occupation: 'Occupation',
  location: 'Location',
}

/** Which value a conflicting field keeps. */
export type MergeChoice = 'keep' | 'drop' | 'both'

export type MergeChoices = Partial<Record<MergeField, MergeChoice>>

/** "unknown" gender or status counts as empty. */
function valueOf(entry: Entry, field: MergeField): string {
  const value = String(entry[field] ?? '').trim()
  return value === 'unknown' && (field === 'gender' || field === 'status') ? '' : value
}

/** Fields where both entries hold different non-empty values; the user picks one. */
export function mergeConflicts(keep: Entry, drop: Entry): MergeField[] {
  return MERGE_FIELDS.filter((f) => {
    const a = valueOf(keep, f)
    const b = valueOf(drop, f)
    return a !== '' && b !== '' && a !== b
  })
}

/** The first number in "p. 212, ch. 5", for comparing places in one work. */
function firstNumber(place = ''): number | undefined {
  const match = place.match(/\d+/)
  return match ? Number(match[0]) : undefined
}

/**
 * The earlier of two "first seen" markers: the earlier work in the series,
 * then the lower page number. A tie keeps `a`.
 */
export function earlierFirstSeen(a: FirstSeen | undefined, b: FirstSeen | undefined, works: readonly Work[]): FirstSeen | undefined {
  if (!a || !b) return a ?? b
  if (a.workId !== b.workId) {
    const order = (id: Id) => {
      const i = works.findIndex((w) => w.id === id)
      return i < 0 ? Infinity : i
    }
    return order(b.workId) < order(a.workId) ? b : a
  }
  const pa = firstNumber(a.place)
  const pb = firstNumber(b.place)
  if (pa === undefined) return pb === undefined ? a : b
  return pb !== undefined && pb < pa ? b : a
}

/**
 * Names: the keep's names stay; every name of the drop becomes a global alias,
 * except edition names for editions the keep has no name in (those are copied).
 * Duplicates (ignoring case) are skipped.
 */
export function mergeNames(keep: Entry, drop: Entry): Name[] {
  const out = [...keep.names]
  const has = (value: string) => out.some((n) => !n.workId && n.value.toLowerCase() === value.toLowerCase())
  for (const name of drop.names) {
    if (name.kind === 'main' && name.workId && name.editionId) {
      const taken = out.some((n) => n.kind === 'main' && n.workId === name.workId && n.editionId === name.editionId)
      if (!taken) {
        out.push(name)
        continue
      }
    }
    if (!has(name.value)) out.push({ value: name.value, kind: 'alias' })
  }
  return out
}

function union<T>(a: readonly T[], b: readonly T[], key: (x: T) => string = String): T[] {
  const seen = new Set(a.map(key))
  return [...a, ...b.filter((x) => !seen.has(key(x)) && seen.add(key(x)))]
}

function pick(keep: Entry, drop: Entry, field: MergeField, choice: MergeChoice = 'keep'): string {
  const a = valueOf(keep, field)
  const b = valueOf(drop, field)
  if (!a) return b
  if (!b || a === b) return a
  if (choice === 'drop') return b
  if (choice === 'both' && JOINABLE_FIELDS.includes(field)) return `${a}\n\n${b}`
  return a
}

/**
 * The keep entry with the drop folded in. The keep keeps its id, kind and series.
 * Empty fields are filled; lists are combined; `choices` settle conflicts (keep by default).
 */
export function combineEntries(
  keep: Entry,
  drop: Entry,
  works: readonly Work[],
  choices: MergeChoices = {},
  now = Date.now(),
): Entry {
  const { firstSeen: _, ...rest } = keep
  const firstSeen = earlierFirstSeen(keep.firstSeen, drop.firstSeen, works)
  const text = (f: MergeField) => pick(keep, drop, f, choices[f])
  return {
    ...rest,
    names: mergeNames(keep, drop),
    workIds: union(keep.workIds, drop.workIds),
    summary: text('summary'),
    appearance: text('appearance'),
    notes: text('notes'),
    gender: (text('gender') || 'unknown') as Entry['gender'],
    status: (text('status') || 'unknown') as Entry['status'],
    race: text('race'),
    age: text('age'),
    occupation: text('occupation'),
    location: text('location'),
    tags: union(keep.tags, drop.tags, (t) => t.toLowerCase()),
    log: union<NoteItem>(keep.log, drop.log, (n) => n.id).sort((a, b) => a.createdAt - b.createdAt),
    ...(firstSeen && { firstSeen }),
    updatedAt: now,
  }
}

/**
 * Relation changes for a merge, as records to write.
 * Live relations of the drop move to the keep. A relation between the two,
 * or one that repeats a relation the keep already has, is deleted.
 */
export function moveRelations(relations: readonly Relation[], keepId: Id, dropId: Id, now = Date.now()): Relation[] {
  const live = relations.filter((r) => !r.deletedAt)
  const kept = live.filter((r) => (r.fromId === keepId || r.toId === keepId) && otherEnd(r, keepId) !== dropId)
  const out: Relation[] = []
  for (const r of live) {
    if (r.fromId !== dropId && r.toId !== dropId) continue
    const other = otherEnd(r, dropId)
    if (other === keepId || other === dropId) {
      out.push({ ...r, deletedAt: now, updatedAt: now })
      continue
    }
    const moved: Relation = {
      ...r,
      fromId: r.fromId === dropId ? keepId : r.fromId,
      toId: r.toId === dropId ? keepId : r.toId,
      updatedAt: now,
    }
    const role = roleOf(moved, keepId)
    const repeats = kept.some((k) => otherEnd(k, keepId) === other && sameRole(roleOf(k, keepId), role))
    if (repeats) out.push({ ...r, deletedAt: now, updatedAt: now })
    else {
      out.push(moved)
      kept.push(moved)
    }
  }
  return out
}

/** The drop after a merge: deleted and marked, so Trash skips it. */
export function foldedEntry(drop: Entry, keepId: Id, now = Date.now()): Entry {
  return { ...drop, deletedAt: now, updatedAt: now, mergedIntoId: keepId }
}
