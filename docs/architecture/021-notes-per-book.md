# 21. Notes per book on appearances

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. A character changes from book to book (ideas 4.5.4).
   1. "Book 1: scared girl", "Book 4: trained assassin".
2. Appearances are a list of work ids on the entry ([004](004-series-works-editions.md)).
3. One notes field per entry mixes all books.
4. A one-book series hides "Appears in"; Notes covers it.
5. Every data change needs a Dexie version and a backup upgrade.
6. A data upgrade takes the copy of [019](019-snapshot-before-upgrade.md) first.

## Considered options

1. **A map `workNotes` next to `workIds`**
   1. Won. Filters, graphs and search keep reading `workIds`.
   2. Old data only needs an empty map.
2. **Replace `workIds` with `appearances: { workId, note }[]`**
   1. Lost. Every reader of `workIds` changes; a larger upgrade.
3. **A note per book in its own table**
   1. Lost. One more table to merge, back up and soft-delete.
4. **A card field to turn the notes on**
   1. Lost. They live inside "Appears in"; nothing to hide.

## Decision

Use option 1.

1. `Entry.workNotes`: work id → note text.
   1. Logic: `src/domain/workNotes.ts`.
   2. Text is stored as typed; blank notes are dropped on save.
2. Card, "Appears in" (series with two or more books).
   1. Each checked book gets a growing note field under it.
   2. Book order stays; the book read now is marked "reading now".
   3. Unchecking a book hides its note; the note is kept.
   4. Checking it again brings the note back.
3. One-book series: no "Appears in" and no notes per book.
   1. A series that drops back to one book hides its notes.
   2. They are kept; a restored or new book shows them again.
   3. Notes of a deleted book stay too, like its id in `workIds`.
4. Merge of duplicates ([012](012-trash-and-merge.md)).
   1. A book only one side has a note for takes that note.
   2. Two different notes of one book are joined by a blank line.
   3. No question is asked.
5. Data.
   1. Dexie v8: an upgrade fills `workNotes: {}`.
   2. Backup `schemaVersion` 7; v1–v6 files get `{}` on import.
   3. `BACKUP_SCHEMA_OF_DB` maps 8 to 7.
   4. Backup merge is per entry by `updatedAt`, as before.
6. Notes per book are not searched and not shown in the list.

## Consequences

### Positive

1. One place per book for what the character is there.
2. Lists, filters and graphs did not change.
3. The first real data upgrade; the copy of 019 runs for users.

### Negative and risks

1. Notes of a deleted book stay in the data and in backups.
2. Edits to one entry on two phones keep only the newer one, notes included.

### Neutral

1. The main bundle grew by 1.4 kB (0.4 kB gzipped).
