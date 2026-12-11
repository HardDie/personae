import type { CardField, Entry, EntryKind } from './types'

/** Every kind, in tab order. Characters come first and are the default. */
export const KINDS: readonly EntryKind[] = ['character', 'place', 'group', 'item', 'term']

export function isKind(value: unknown): value is EntryKind {
  return KINDS.includes(value as EntryKind)
}

/** A kind this app knows. Unknown kinds (newer app, damaged data) become `term`. */
export function normalizeKind(value: unknown): EntryKind {
  return isKind(value) ? value : 'term'
}

/** Tabs to show: People always, plus every kind that has an entry, in tab order. */
export function kindTabs(entries: readonly Pick<Entry, 'kind'>[]): EntryKind[] {
  const present = new Set(entries.map((e) => e.kind))
  return KINDS.filter((k) => k === 'character' || present.has(k))
}

/** The open tab: the chosen one if it still has entries, else People. */
export function activeKind(chosen: EntryKind, entries: readonly Pick<Entry, 'kind'>[]): EntryKind {
  return kindTabs(entries).includes(chosen) ? chosen : 'character'
}

/** Entries of one kind. */
export function ofKind<T extends Pick<Entry, 'kind'>>(entries: readonly T[], kind: EntryKind): T[] {
  return entries.filter((e) => e.kind === kind)
}

/** Card fields that only make sense for people. */
export const CHARACTER_ONLY_FIELDS: readonly CardField[] = ['status', 'gender', 'race', 'age', 'occupation', 'location']

/** The series' card fields for one kind: other kinds drop the character-only ones. */
export function fieldsForKind(fields: readonly CardField[], kind: EntryKind): CardField[] {
  return kind === 'character' ? [...fields] : fields.filter((f) => !CHARACTER_ONLY_FIELDS.includes(f))
}
