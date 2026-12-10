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

export interface Work extends Meta {
  universeId: Id
  type: WorkType
  title: string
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
  summary: string
  appearance: string
  notes: string
}
