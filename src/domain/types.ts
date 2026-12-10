// Core data types. Every record has a stable UUID, timestamps and a soft-delete
// marker, so data can later be merged across devices (see docs/ideas.md 4.10–4.11).

export type Id = string

export interface Meta {
  id: Id
  createdAt: number
  updatedAt: number
  deletedAt?: number
}

export interface Universe extends Meta {
  name: string
}

export type WorkType = 'book' | 'show'

/** One translation (book) or dub (show) of a work. */
export interface Edition {
  id: Id
  label: string
}

export interface Work extends Meta {
  universeId: Id
  type: WorkType
  title: string
  editions: Edition[]
  /** The edition the reader uses; names in it are shown first. */
  activeEditionId?: Id
}

export type EntryKind = 'character' | 'place' | 'group' | 'item' | 'term'

export type NameKind = 'main' | 'alias'

export interface Name {
  value: string
  kind: NameKind
  /** Optional scope: the name is used in this work (and edition). */
  workId?: Id
  editionId?: Id
}

export interface Entry extends Meta {
  universeId: Id
  kind: EntryKind
  names: Name[]
  /** Works this entry appears in. */
  workIds: Id[]
  summary: string
  appearance: string
  notes: string
}
