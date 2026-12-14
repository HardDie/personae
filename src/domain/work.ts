import { DEFAULT_CARD_FIELDS } from './cardFields'
import { newId } from './ids'
import type { Edition, Id, ReadingStatus, Universe, Work, WorkType } from './types'

export function createUniverse(name: string, now = Date.now()): Universe {
  return { id: newId(), name: name.trim(), cardFields: [...DEFAULT_CARD_FIELDS], workOrder: 'release', createdAt: now, updatedAt: now }
}

export function createWork(universeId: Id, title: string, type: WorkType, now = Date.now(), status: ReadingStatus = 'new'): Work {
  return { id: newId(), universeId, type, title: title.trim(), editions: [], status, log: [], createdAt: now, updatedAt: now }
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


/** Release years the book screen accepts. */
export const YEAR_MIN = 1
export const YEAR_MAX = 2100

/** Story numbers the book screen accepts: 0 or less for prequels, halves for in-between stories. */
export const STORY_ORDER_MIN = -999
export const STORY_ORDER_MAX = 9999

/** A typed number field: empty means none; `ok` is false for text that is not allowed. */
export type ParsedNumber = { ok: true; value?: number } | { ok: false }

function parseNumber(text: string, whole: boolean, min: number, max: number): ParsedNumber {
  const trimmed = text.trim().replace(',', '.')
  if (!trimmed) return { ok: true }
  const pattern = whole ? /^\d+$/ : /^-?\d+(\.\d+)?$/
  if (!pattern.test(trimmed)) return { ok: false }
  const value = Number(trimmed)
  return value >= min && value <= max ? { ok: true, value } : { ok: false }
}

/** A release year: a whole number from 1 to 2100. */
export function parseYear(text: string): ParsedNumber {
  return parseNumber(text, true, YEAR_MIN, YEAR_MAX)
}

/** A story number: may be 0, negative or have a fraction, like 1.5. */
export function parseStoryOrder(text: string): ParsedNumber {
  return parseNumber(text, false, STORY_ORDER_MIN, STORY_ORDER_MAX)
}

/** Sets or clears the release year. */
export function setYear(work: Work, year: number | undefined): Work {
  const { year: _old, ...rest } = work
  return year === undefined ? rest : { ...rest, year }
}

/** Sets or clears the story number. */
export function setStoryOrder(work: Work, storyOrder: number | undefined): Work {
  const { storyOrder: _old, ...rest } = work
  return storyOrder === undefined ? rest : { ...rest, storyOrder }
}
