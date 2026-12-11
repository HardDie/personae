import { DEFAULT_CARD_FIELDS } from './cardFields'
import { newId } from './ids'
import type { Edition, Id, ReadingStatus, Universe, Work, WorkType } from './types'

export function createUniverse(name: string, now = Date.now()): Universe {
  return { id: newId(), name: name.trim(), cardFields: [...DEFAULT_CARD_FIELDS], createdAt: now, updatedAt: now }
}

export function createWork(universeId: Id, title: string, type: WorkType, now = Date.now(), status: ReadingStatus = 'new'): Work {
  return { id: newId(), universeId, type, title: title.trim(), editions: [], status, createdAt: now, updatedAt: now }
}

/** Adds an edition; the first one becomes active. */
export function addEdition(work: Work, label: string): Work {
  const edition: Edition = { id: newId(), label: label.trim() }
  return {
    ...work,
    editions: [...work.editions, edition],
    activeEditionId: work.activeEditionId ?? edition.id,
  }
}

export function renameEdition(work: Work, id: Id, label: string): Work {
  return { ...work, editions: work.editions.map((e) => (e.id === id ? { ...e, label: label.trim() } : e)) }
}

/** Removes an edition; if it was active, the first remaining one becomes active. */
export function removeEdition(work: Work, id: Id): Work {
  const editions = work.editions.filter((e) => e.id !== id)
  const activeEditionId = work.activeEditionId === id ? editions[0]?.id : work.activeEditionId
  return { ...work, editions, activeEditionId }
}

export function setActiveEdition(work: Work, id: Id): Work {
  return work.editions.some((e) => e.id === id) ? { ...work, activeEditionId: id } : work
}

export function activeEdition(work: Work): Edition | undefined {
  return work.editions.find((e) => e.id === work.activeEditionId)
}

export const WORK_TYPE_LABEL: Record<WorkType, string> = { book: 'Book', show: 'TV show' }
