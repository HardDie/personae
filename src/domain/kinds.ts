import type { CardField, Entry, EntryKind } from './types'

/** Every kind, in tab order. Characters come first and are the default. */
export const KINDS: readonly EntryKind[] = ['character', 'place', 'group', 'item', 'term']

/** Tab labels on the list. */
export const KIND_TAB: Record<EntryKind, string> = {
  character: 'People',
  place: 'Places',
  group: 'Groups',
  item: 'Items',
  term: 'Terms',
}

/** The small marker word in lists and on the card. */
export const KIND_WORD: Record<EntryKind, string> = {
  character: 'character',
  place: 'place',
  group: 'group',
  item: 'item',
  term: 'term',
}

/** Plural words for counts and buttons: "Add 3 places". */
export const KIND_PLURAL: Record<EntryKind, string> = {
  character: 'characters',
  place: 'places',
  group: 'groups',
  item: 'items',
  term: 'terms',
}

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

/** Example in the card's "Who is it" field, one per kind. */
export const SUMMARY_HINT: Record<EntryKind, string> = {
  character: "One line: e.g. the innkeeper's daughter",
  place: 'One line: e.g. the old mill by the river',
  group: 'One line: e.g. a guild of thieves',
  item: "One line: e.g. the hero's sword",
  term: 'One line: e.g. a word for a travelling knight',
}
