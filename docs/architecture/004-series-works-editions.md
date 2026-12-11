# 4. Series, works and editions

* **Status:** Accepted
* **Date:** 2026-12-10
* **Authors:** @HardDie

---

## Context

1. Readers track many books and TV shows.
2. Some share characters (a series, a book and its show).
3. Translations rename characters.
4. A first-time user has one book and must not see this complexity.

## Considered options

1. **Universe = series; editions embedded in a work**
   1. Won. Few tables; a work and its editions change together.
2. **Editions as a separate table**
   1. Lost. More joins and merge cases for no gain.
3. **Characters owned by a single work**
   1. Lost. The same character in two books would be two records.

## Decision

Use option 1.

1. The UI calls a universe a "series".
   1. A series with one work shows only the work title.
   2. With two or more works, the series name and grouping appear.
2. A series is a hard boundary: search and list cover one series.
3. A work: book or TV show, title, `editions`, `activeEditionId`.
   1. The first edition added becomes active.
   2. Removing the active edition activates the first remaining one.
4. A character's `workIds` lists the works it appears in.
   1. New characters link to the work being read now.
   2. Home can filter by work: Filter → Work.
   3. A note per work sits in `workNotes`; see [021](021-notes-per-book.md).
5. Edition names are `main` names with `workId` + `editionId`.
   1. Display: active edition's name, else the global main name.
   2. Search matches every name.
6. "Reading now" is device state: setting `readingNowWorkId`.
   1. Missing or deleted: the oldest live work is used.
7. Deleting the last work of a series deletes the series and its characters.
   1. If no work is left, the library stays empty ([010](010-no-default-book.md)).
8. A work cannot move to another series.
9. A work has a reading `status`; see [013](013-reading-status.md).
   1. It does not follow "reading now".
10. Works of a series are listed by year or in story order.
    1. See [022](022-release-year-and-story-order.md).

## Consequences

### Positive

1. One-book users see no series, editions or filters.
2. Edition names reuse the name list; search needs no change.

### Negative and risks

1. Moving a work between series is not possible.
2. Edition names live only on works the character appears in.

### Neutral

1. Each device keeps its own "reading now".
