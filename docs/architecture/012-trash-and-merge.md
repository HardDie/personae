# 12. Trash and merge of duplicates

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. Deletes are soft; Undo lives only for 6 seconds in a toast.
2. Readers want deleted things back later (ideas 19.5.2).
3. A stranger often turns out to be a known character (ideas 19.5.1).
4. Backup merge needs deleted records to carry deletes ([003](003-backup-file-and-merge.md)).
5. Deleting the last book deletes its series and entries in one go.

## Considered options

1. **Erase records after 30 days**
   1. Lost. An old backup or another phone would bring them back on merge.
2. **Hide rows after 30 days; keep the records**
   1. Won. Sync-safe; no cleanup job.
3. **A batch id field for the book cascade**
   1. Lost. Needs a new field; old data has none.
4. **The shared `deletedAt` time marks the cascade**
   1. Won. Already written by `deleteWork`; works for old data and backups.
5. **Merge: survivor always wins**
   1. Lost. The author wants to choose per field.
6. **Merge: ask only about real conflicts**
   1. Won. No screen at all when nothing clashes.
7. **Merge undo: restore the drop from Trash**
   1. Lost. It would come back without its names and relations.
8. **Merge undo: write the old records back**
   1. Won. Same Undo toast as delete.

## Decision

Use options 2, 4, 6 and 8.

1. Trash lists records deleted less than 30 days ago.
   1. Logic: `src/domain/trash.ts`.
   2. Screen: `#/trash`, from Settings → "Open Trash (N)".
   3. Rows: newest delete first; "N days left"; Restore.
   4. Series name only when more than one series exists.
   5. Nothing is erased; older rows are only hidden.
   6. A book row skips a series name equal to its title.
2. Books are listed in Trash.
   1. Restore brings the book back.
   2. If its series is deleted, the series comes back too.
   3. So do entries with the series' exact `deletedAt`.
   4. Entries deleted earlier on their own stay in Trash.
   5. The row says "with N entries".
3. Entries are listed only while their series is live.
   1. Entries deleted with their book are not rows of their own.
4. The book delete toast has Undo; it uses the same restore.
5. Merge starts from the duplicate's card: "Merge into…".
   1. Route: `#/entry/<id>/merge`; a search list of the same series.
   2. Any kind may merge into any; the survivor keeps its kind.
   3. Logic: `src/domain/combine.ts`; repo `mergeEntries`.
6. Conflicts: both entries hold different non-empty values.
   1. Fields: who is it, gender, status, race, age, occupation, location.
   2. Also appearance and notes; these two offer "Both, joined".
   3. "unknown" gender or status counts as empty.
   4. The survivor's value is picked by default.
   5. No conflicts: merge at once.
7. Everything else combines.
   1. Empty fields are filled from the duplicate.
   2. Tags, works and quick notes are joined without repeats.
   3. The earlier "first seen" wins: earlier work, then lower page.
   4. Notes per book: two different ones are joined ([021](021-notes-per-book.md)).
8. Names: every name of the duplicate becomes a global alias.
   1. An edition name is copied if the survivor has none there.
   2. Edition names are per series edition ([025](025-series-editions.md)).
9. Relations of the duplicate move to the survivor.
   1. A relation between the two is deleted.
   2. A relation that repeats one of the survivor's is deleted.
10. The duplicate is soft-deleted with `mergedIntoId`.
    1. Optional field, no index: no Dexie or backup version bump.
    2. Trash skips such entries.
11. Undo writes the records as they were, with a new `updatedAt`.

## Consequences

### Positive

1. Deletes stay safe to sync; Trash costs no migration.
2. A deleted book comes back whole.
3. Merges ask nothing when nothing clashes.

### Negative and risks

1. Deleted records are never erased; data only grows.
2. Two cascades in the same millisecond would mix; not possible by hand.
3. Undo of a merge lives only in the toast.
4. Older apps ignore `mergedIntoId` and would list such entries if they had a trash.

### Neutral

1. Single relations are not listed in Trash.
2. "Delete forever" is deferred.
