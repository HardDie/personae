// A short note per work on an entry: "Book 1: scared girl", "Book 4: trained assassin". ADR 021.
import type { Id } from './types'

export type WorkNotes = Record<Id, string>

/**
 * Notes as stored: string values only, blank ones dropped, text kept as typed.
 * Reads old data and files too: anything that is not a note map gives none.
 */
export function normalizeWorkNotes(value: unknown): WorkNotes {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.fromEntries(Object.entries(value).filter((pair): pair is [string, string] => typeof pair[1] === 'string' && pair[1].trim() !== ''))
}

/** Merge of duplicates: per work, both different notes are kept, joined by a blank line. */
export function joinWorkNotes(keep: WorkNotes, drop: WorkNotes): WorkNotes {
  const out: WorkNotes = { ...drop, ...keep }
  for (const [workId, text] of Object.entries(drop)) {
    const mine = keep[workId]?.trim()
    if (mine && text.trim() && mine !== text.trim()) out[workId] = `${keep[workId]}\n\n${text}`
  }
  return out
}
