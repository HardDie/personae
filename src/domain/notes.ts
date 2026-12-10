import { newId } from './ids'
import type { Id, NoteItem } from './types'

/** Appends a quick note. Blank text adds nothing; a blank place is dropped. */
export function addNote(log: NoteItem[], text: string, place = '', workId?: Id, now = Date.now()): NoteItem[] {
  const trimmed = text.trim()
  if (!trimmed) return log
  const item: NoteItem = { id: newId(), text: trimmed, createdAt: now }
  if (workId) item.workId = workId
  if (place.trim()) item.place = place.trim()
  return [...log, item]
}

/** Changes a note's text; blank text removes the note. */
export function editNote(log: NoteItem[], id: Id, text: string): NoteItem[] {
  const trimmed = text.trim()
  if (!trimmed) return log.filter((n) => n.id !== id)
  return log.map((n) => (n.id === id ? { ...n, text: trimmed } : n))
}

/** Newest first, for display. */
export function newestFirst(log: NoteItem[]): NoteItem[] {
  return [...log].sort((a, b) => b.createdAt - a.createdAt)
}
