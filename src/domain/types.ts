// Core data types. Every record has a stable UUID, timestamps and a soft-delete
// marker, so data can later be merged across devices (see docs/ideas.md 4.10–4.11).

export type Id = string

export interface Meta {
  id: Id
  createdAt: number
  updatedAt: number
  deletedAt?: number
}

/** Optional character card fields; each series picks which ones it shows. */
export type CardField =
  | 'aliases'
  | 'summary'
  | 'status'
  | 'gender'
  | 'race'
  | 'age'
  | 'occupation'
  | 'location'
  | 'tags'
  | 'firstSeen'
  | 'appearance'

/** How the works of a series are listed: by release year, or in story order. */
export type WorkOrder = 'release' | 'story'

export interface Universe extends Meta {
  name: string
  /** Optional card fields shown in this series. Hidden fields keep their data. */
  cardFields: CardField[]
  /** The order of the series' works everywhere they are listed. */
  workOrder: WorkOrder
  /**
   * Translations or dubs used in this series. Books pick theirs by id.
   * One no book uses is hidden, not removed: its names come back if it is used again.
   */
  editions: Edition[]
}

export type WorkType = 'book' | 'show'

/** Where the reader is with a work. Set by hand only; never changes on its own. */
export type ReadingStatus = 'reading' | 'paused' | 'finished' | 'new'

/** One translation (book) or dub (show); shared by the books of a series. */
export interface Edition {
  id: Id
  label: string
}

export interface Work extends Meta {
  universeId: Id
  type: WorkType
  title: string
  /** Series editions this work has; ids from `Universe.editions`. */
  editionIds: Id[]
  /** The edition the reader uses; names in it are shown first. One of `editionIds`. */
  activeEditionId?: Id
  status: ReadingStatus
  /** Original release year; one per work, not per edition. */
  year?: number
  /** Place in the story, e.g. 0 for a prequel. Used by the `story` order. */
  storyOrder?: number
  /** Quick notes on the book itself, oldest first. */
  log: NoteItem[]
}

export type EntryKind = 'character' | 'place' | 'group' | 'item' | 'term'

export type NameKind = 'main' | 'alias'

export interface Name {
  value: string
  kind: NameKind
  /** Optional scope: the name is used in this series edition. */
  editionId?: Id
}

export type Gender = 'female' | 'male' | 'unknown'

export type LifeStatus = 'alive' | 'dead' | 'unknown'

/** A short note made while reading, with an optional place like "p. 212". */
export interface NoteItem {
  id: Id
  text: string
  workId?: Id
  place?: string
  createdAt: number
}

/** Where the reader met the entry first. */
export interface FirstSeen {
  workId: Id
  place?: string
}

export interface Entry extends Meta {
  universeId: Id
  kind: EntryKind
  names: Name[]
  /** Works this entry appears in. */
  workIds: Id[]
  /** A short note per work: what the entry is in that book. Kept when the work is unchecked. */
  workNotes: Record<Id, string>
  summary: string
  appearance: string
  /** Long free-form notes. */
  notes: string
  // Structured fields; the UI shows them for characters only.
  gender: Gender
  /** Free text: human, elf, dragon, android. */
  race: string
  /** Free text: "about 40", "teen". */
  age: string
  occupation: string
  location: string
  status: LifeStatus
  tags: string[]
  /** Quick notes, oldest first. */
  log: NoteItem[]
  firstSeen?: FirstSeen
  /** Set when a merge folded this entry into another; such entries stay out of Trash. */
  mergedIntoId?: Id
}

/** Relation groups; the graph views (Phase 9) colour edges by them. `link` ties people to places, groups, items. */
export type RelationGroup = 'family' | 'friendly' | 'hostile' | 'other' | 'link'

/** Type id of a user-defined relation; its words live on the record. */
export const CUSTOM_TYPE = 'custom'

/**
 * A link between two entries of one universe.
 * Reads "from is <type> of to": parent from Catelyn to Arya = Catelyn is Arya's parent.
 * For symmetric types the order does not matter.
 */
export interface Relation extends Meta {
  universeId: Id
  fromId: Id
  toId: Id
  /** Built-in type id (see relationTypes.ts) or `custom`. */
  type: string
  /** Custom types only: what `from` is to `to`, e.g. "sworn sword". */
  label?: string
  /** Custom types only: what `to` is to `from`; empty means the same word both ways. */
  inverseLabel?: string
  note: string
  /** Optional time scope at work level; both empty by default. */
  fromWorkId?: Id
  untilWorkId?: Id
}
