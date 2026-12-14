# 24. Notes on a book and the Notes tab

* **Status:** Accepted
* **Date:** 2026-12-14
* **Authors:** @HardDie

---

## Context

1. Quick notes exist only on entries ([005](005-reading-flow-fields.md)).
2. Some facts belong to no one character.
   1. Plot turns, dates, open questions.
3. The reader wants them in the same few taps as a character note.
4. Home tabs list kinds of entries ([011](011-entry-kinds-and-links.md)).
5. Reading mode hid the tabs ([015](015-reading-mode-wake-lock-a11y.md)).
6. Every data change needs a Dexie version and a backup upgrade.

## Considered options

1. **`log: NoteItem[]` on the work record**
   1. Won. Same shape and functions as entry notes.
   2. Backup merge, trash and copies need nothing new.
2. **A notes table**
   1. Lost. One more table to merge, back up and soft-delete.
3. **A hidden "book" entry that holds the notes**
   1. Lost. It would leak into lists, search, graphs and merge.
4. **Notes as a sixth `EntryKind`**
   1. Lost. Notes are not entries; kind code would need special cases.
5. **Notes tab last**
   1. Lost. It would move as kind tabs come and go.
6. **Notes tab right after People**
   1. Won. Its place never moves; reading mode keeps the same two.

## Decision

Use options 1 and 6.

1. Data.
   1. `Work.log`: quick notes, oldest first; the `NoteItem` of 005.
   2. A book note has no `workId`; the work holds it.
   3. Logic: `src/domain/notes.ts`, shared with entries.
   4. Storage: `repo.changeWorkLog` reads, changes and writes in one transaction.
   5. Other fields of the work stay as stored.
2. Database and backup.
   1. Dexie v10: an upgrade fills `log: []`.
   2. Backup `schemaVersion` 9; older files get `[]` on import.
   3. `BACKUP_SCHEMA_OF_DB` maps 10 to 9.
   4. Backup merge is per work by `updatedAt`, as for entries.
3. Home tabs: `src/domain/homeTabs.ts`.
   1. A tab is an `EntryKind` or `notes`; `notes` is not a kind.
   2. Order: People, Notes, then kinds that have entries.
   3. The tab bar always shows: People and Notes at least.
   4. Reading mode shows only People and Notes.
   5. The tab is kept in memory; People after a relaunch.
4. The Notes tab.
   1. Notes of the book read now; newest first.
   2. The find field gives way to the card's "Add note" button and box.
   3. Sort, filter, "Add many", Recent and the list hide.
   4. Edit in place; cleared text removes the note.
5. The last page/chapter is one device value per work.
   1. Card notes and book notes read and write the same value.
6. UI: `NoteComposer.svelte` and `NoteList.svelte`.
   1. The card and the Notes tab use both.
7. Not in scope: search in notes, links to characters, Markdown.

## Consequences

### Positive

1. Facts about the book have a home next to the characters.
2. One composer and one list for both kinds of notes.
3. Reading mode can reach the book's notes.

### Negative and risks

1. Edits to one book on two phones keep only the newer one, notes included.
2. The tab bar now always takes a row on Home.

### Neutral

1. Notes of a deleted book stay with it in Trash and backups.
