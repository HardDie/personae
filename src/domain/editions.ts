// Editions belong to a series; each book ticks the ones it has and picks one as active.
import { newId } from './ids'
import type { Edition, Id, Universe, Work } from './types'

/** Labels match when equal after trimming, ignoring case. */
export function sameLabel(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

/**
 * Editions of the series used by at least one live book, in series order.
 * One no book uses is hidden; its names stay in the data.
 */
export function seriesEditions(universe: Universe, works: readonly Work[]): Edition[] {
  const used = new Set(works.filter((w) => w.universeId === universe.id && !w.deletedAt).flatMap((w) => w.editionIds))
  return universe.editions.filter((e) => used.has(e.id))
}

/** The book's active edition, if it has one the series knows. */
export function activeEdition(work: Work, universe: Universe | null | undefined): Edition | undefined {
  if (!work.activeEditionId || !work.editionIds.includes(work.activeEditionId)) return undefined
  return universe?.editions.find((e) => e.id === work.activeEditionId)
}

/** Ticks an edition for a book; the book's first edition becomes active. */
export function tickEdition(work: Work, id: Id): Work {
  if (work.editionIds.includes(id)) return work
  return { ...work, editionIds: [...work.editionIds, id], activeEditionId: work.activeEditionId ?? id }
}

/** Unticks an edition for this book only; if it was active, the first remaining one becomes active. */
export function untickEdition(work: Work, id: Id): Work {
  if (!work.editionIds.includes(id)) return work
  const editionIds = work.editionIds.filter((x) => x !== id)
  const activeEditionId = work.activeEditionId === id ? editionIds[0] : work.activeEditionId
  const { activeEditionId: _, ...rest } = work
  return activeEditionId ? { ...rest, editionIds, activeEditionId } : { ...rest, editionIds }
}

/** Makes an edition active; an unticked one is ticked too. */
export function setActiveEdition(work: Work, id: Id): Work {
  return { ...tickEdition(work, id), activeEditionId: id }
}

/**
 * The series edition for a typed label. One with the same label is reused
 * (a hidden one too, so its names come back); otherwise a new one is made.
 * Undefined for a blank label.
 */
export function editionFor(universe: Universe, label: string): Edition | undefined {
  const trimmed = label.trim()
  if (!trimmed) return undefined
  return universe.editions.find((e) => sameLabel(e.label, trimmed)) ?? { id: newId(), label: trimmed }
}

/** The series with this edition; returned as is when it is already there. */
export function withEdition(universe: Universe, edition: Edition): Universe {
  return universe.editions.some((e) => e.id === edition.id) ? universe : { ...universe, editions: [...universe.editions, edition] }
}

/** Adds an edition by label to a book; see `editionFor`. The universe is returned as is when it does not change. */
export function addEdition(universe: Universe, work: Work, label: string): { universe: Universe; work: Work } {
  const edition = editionFor(universe, label)
  if (!edition) return { universe, work }
  return { universe: withEdition(universe, edition), work: tickEdition(work, edition.id) }
}

/** Renames a series edition; every book that has it shows the new label. */
export function renameEdition(universe: Universe, id: Id, label: string): Universe {
  const trimmed = label.trim()
  if (!trimmed) return universe
  return { ...universe, editions: universe.editions.map((e) => (e.id === id ? { ...e, label: trimmed } : e)) }
}

/**
 * A new book of a series starts with the edition active in the most recently
 * added live book that has one. `siblings` may include the new book itself.
 */
export function inheritEdition(work: Work, siblings: readonly Work[]): Work {
  const source = siblings
    .filter((w) => w.id !== work.id && w.universeId === work.universeId && !w.deletedAt && w.activeEditionId)
    .sort((a, b) => b.createdAt - a.createdAt)[0]
  return source?.activeEditionId ? setActiveEdition(work, source.activeEditionId) : work
}

/**
 * Edition lists of two copies of one series, joined by id: `winner`'s labels
 * win, editions only `other` knows are appended. Used when a backup is merged.
 */
export function joinEditions(winner: readonly Edition[], other: readonly Edition[]): Edition[] {
  const ids = new Set(winner.map((e) => e.id))
  return [...winner, ...other.filter((e) => !ids.has(e.id))]
}

/**
 * Universes to write after a merge import. `toPut` are the incoming winners.
 * Editions are joined both ways, so an edition added on either device is never
 * lost when the other copy of the series wins. A local copy that only gains
 * editions keeps its `updatedAt`.
 */
export function universesAfterMerge(local: readonly Universe[], incoming: readonly Universe[], toPut: readonly Universe[]): Universe[] {
  const localById = new Map(local.map((u) => [u.id, u]))
  const written = new Set(toPut.map((u) => u.id))
  const out = toPut.map((u) => {
    const mine = localById.get(u.id)
    return mine ? { ...u, editions: joinEditions(u.editions, mine.editions) } : u
  })
  for (const u of incoming) {
    const mine = localById.get(u.id)
    if (!mine || written.has(u.id)) continue
    const editions = joinEditions(mine.editions, u.editions)
    if (editions.length !== mine.editions.length) out.push({ ...mine, editions })
  }
  return out
}
