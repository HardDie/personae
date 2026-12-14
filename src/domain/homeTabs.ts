import { kindTabs } from './kinds'
import type { Entry, EntryKind } from './types'

/** The Home tab with the notes of the book read now. Not a kind of entry. */
export const NOTES_TAB = 'notes'

/** A Home tab: a kind of entry, or the book's notes. */
export type HomeTab = EntryKind | typeof NOTES_TAB

/**
 * Tabs to show, in order: People, Notes, then kinds that have entries.
 * Notes sits right after People, so it keeps its place as kind tabs come and go.
 * Reading mode shows only People and Notes.
 */
export function homeTabs(entries: readonly Pick<Entry, 'kind'>[], reading: boolean): HomeTab[] {
  if (reading) return ['character', NOTES_TAB]
  const [people, ...others] = kindTabs(entries)
  return [people, NOTES_TAB, ...others]
}

/** The open tab: the chosen one if it is shown, else People. */
export function activeTab(chosen: HomeTab, entries: readonly Pick<Entry, 'kind'>[], reading: boolean): HomeTab {
  return homeTabs(entries, reading).includes(chosen) ? chosen : 'character'
}

/** The kind a new entry takes on this tab; Notes adds characters, like People. */
export function kindOfTab(tab: HomeTab): EntryKind {
  return tab === NOTES_TAB ? 'character' : tab
}
