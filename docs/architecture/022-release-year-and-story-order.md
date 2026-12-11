# 22. Release year and story order

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. Works of a series were listed in the order they were added.
2. Readers add books out of order; prequels come out late.
3. Some read by release, some in story order (chronological).
4. Works are listed in many places.
   1. Library, "Appears in", "First seen", Home's filter by work.
   2. Relation scope pickers, the merge of duplicates.
5. A year belongs to the work, not to a translation ([004](004-series-works-editions.md)).
6. Every data change needs a Dexie version and a backup upgrade.

## Considered options

1. **Optional `year` and `storyOrder` on the work; a `workOrder` per series**
   1. Won. One choice per series; every list follows it.
2. **Drag to reorder the works by hand**
   1. Lost. Hard on a phone; a year is useful on its own.
3. **The order as a device setting**
   1. Lost. The order belongs to the series; it should travel in backups.
4. **Year per edition**
   1. Lost. The author wants the original release year only.

## Decision

Use option 1.

1. `Work.year`: optional whole number, 1 to 2100.
   1. Edited on the book's screen; empty means none.
   2. Wrong text shows an error when the field is left; it is not saved.
   3. The Library row shows it: "Book · 1996 · Reading".
2. `Work.storyOrder`: optional number.
   1. Zero, negative and fractions allowed: 0 for a prequel, 1.5 between.
   2. A comma works as a decimal point.
   3. Shown on the book's screen only when the series has two or more works.
   4. A series back to one work hides the field; the number is kept.
3. `Universe.workOrder`: `release` (default) or `story`.
   1. Switch "By year / By story" by the series heading in the Library.
   2. Shown only for a series with two or more works.
4. One comparator: `compareWorks()` in `src/domain/library.ts`.
   1. `release`: by year; works without a year after; ties by `createdAt`.
   2. `story`: by number; works without one after; ties by year, then `createdAt`.
   3. No year and no number: the order added, as before.
   4. `sortWorks()` sorts one series; `inSeriesOrder()` many.
5. The repo sorts; the UI keeps the order it gets.
   1. `listWorks()` and `readingContext().universeWorks`.
   2. The merge of duplicates picks the earlier "First seen" in this order.
6. Not changed.
   1. "Reading now" fallback: the oldest work by `createdAt`.
   2. Launch picker order ([013](013-reading-status.md)).
   3. Order of series in the Library: by title.
7. Data.
   1. Dexie v9: universes get `workOrder: 'release'`.
   2. Works need no change; old works have no year and no number.
   3. Backup `schemaVersion` 8; v1–v7 files still import.
   4. `BACKUP_SCHEMA_OF_DB` maps 9 to 8.
   5. A value that is not a number is dropped on import.
   6. Backup merge is per record by `updatedAt`, as before.

## Consequences

### Positive

1. Prequels can be read first without re-adding books.
2. Every list of works agrees with the Library.
3. A one-book series sees one more field only: the year.

### Negative and risks

1. Two phones that pick different orders keep the newer choice.
2. Changing the order also changes which "First seen" wins in a merge.

### Neutral

1. The main bundle grew by 4.2 kB (1.35 kB gzipped).
2. The launch picker does not show the year.
